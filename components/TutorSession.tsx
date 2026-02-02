import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SENTENCES, SYSTEM_INSTRUCTION } from '../constants';
import { ConnectionState, Difficulty, TranscriptionItem } from '../types';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { AudioVisualizer } from './AudioVisualizer';

interface TutorSessionProps {
  difficulty: Difficulty;
  initialSentence: string;
}

export const TutorSession: React.FC<TutorSessionProps> = ({ difficulty, initialSentence }) => {
  const [status, setStatus] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [transcripts, setTranscripts] = useState<TranscriptionItem[]>([]);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  
  // Refs for audio handling to avoid re-renders
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputNodeRef = useRef<GainNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  
  // Transcription accumulation
  const currentInputTransRef = useRef('');
  const currentOutputTransRef = useRef('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Initialize
  useEffect(() => {
    connectToGemini();
    
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll transcripts
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [transcripts]);

  const cleanup = useCallback(() => {
    // Close session if possible (method exists on session object but we hold the promise)
    sessionPromiseRef.current?.then(session => {
       try { session.close(); } catch(e) { console.error("Error closing session", e); }
    });

    // Stop tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }

    // Disconnect audio nodes
    scriptProcessorRef.current?.disconnect();
    inputNodeRef.current?.disconnect();
    sourcesRef.current.forEach(source => source.stop());
    sourcesRef.current.clear();
    
    // Close contexts
    inputAudioContextRef.current?.close();
    outputAudioContextRef.current?.close();

    setStatus(ConnectionState.DISCONNECTED);
  }, []);

  const connectToGemini = async () => {
    setStatus(ConnectionState.CONNECTING);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Setup Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      inputAudioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      
      inputNodeRef.current = inputAudioContextRef.current.createGain();
      outputNodeRef.current = outputAudioContextRef.current.createGain();
      outputNodeRef.current.connect(outputAudioContextRef.current.destination);

      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setStatus(ConnectionState.CONNECTED);
            setupAudioInput();
          },
          onmessage: async (message: LiveServerMessage) => {
             handleServerMessage(message);
          },
          onclose: () => {
            console.log('Session closed');
            setStatus(ConnectionState.DISCONNECTED);
          },
          onerror: (err) => {
            console.error('Session error', err);
            setStatus(ConnectionState.ERROR);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        }
      });
      
      sessionPromiseRef.current = sessionPromise;

    } catch (error) {
      console.error("Connection failed:", error);
      setStatus(ConnectionState.ERROR);
    }
  };

  const setupAudioInput = () => {
    if (!inputAudioContextRef.current || !streamRef.current || !sessionPromiseRef.current) return;

    const source = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
    const processor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
    scriptProcessorRef.current = processor;

    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = createBlob(inputData);
      sessionPromiseRef.current?.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };

    source.connect(processor);
    processor.connect(inputAudioContextRef.current.destination);
  };

  const handleServerMessage = async (message: LiveServerMessage) => {
    const outputCtx = outputAudioContextRef.current;
    if (!outputCtx || !outputNodeRef.current) return;

    // Handle Transcriptions
    if (message.serverContent?.outputTranscription) {
      currentOutputTransRef.current += message.serverContent.outputTranscription.text;
    } else if (message.serverContent?.inputTranscription) {
      currentInputTransRef.current += message.serverContent.inputTranscription.text;
    }

    if (message.serverContent?.turnComplete) {
      // Commit pending transcripts
      if (currentInputTransRef.current.trim()) {
        setTranscripts(prev => [...prev, {
          text: currentInputTransRef.current,
          isUser: true,
          timestamp: Date.now()
        }]);
        currentInputTransRef.current = '';
      }
      if (currentOutputTransRef.current.trim()) {
        setTranscripts(prev => [...prev, {
          text: currentOutputTransRef.current,
          isUser: false,
          timestamp: Date.now()
        }]);
        currentOutputTransRef.current = '';
      }
      setIsAgentSpeaking(false);
    }

    // Handle Audio Output
    const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      setIsAgentSpeaking(true);
      try {
        // Track time
        nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);

        const audioBuffer = await decodeAudioData(
          decode(base64Audio),
          outputCtx,
          24000,
          1
        );

        const source = outputCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(outputNodeRef.current);
        
        source.addEventListener('ended', () => {
          sourcesRef.current.delete(source);
          if (sourcesRef.current.size === 0) {
              // Grace period to ensure visualizer doesn't flicker too aggressively
              setTimeout(() => {
                  if (sourcesRef.current.size === 0) setIsAgentSpeaking(false);
              }, 200);
          }
        });

        source.start(nextStartTimeRef.current);
        nextStartTimeRef.current += audioBuffer.duration;
        sourcesRef.current.add(source);
      } catch (e) {
        console.error("Audio decoding error", e);
      }
    }

    // Handle Interruption
    if (message.serverContent?.interrupted) {
      sourcesRef.current.forEach(source => source.stop());
      sourcesRef.current.clear();
      nextStartTimeRef.current = 0;
      setIsAgentSpeaking(false);
      // Also clear pending partial transcripts if interrupted? 
      // Often better to keep them to show what was cut off, but clear buffers for next turn
      currentOutputTransRef.current = '';
    }
  };

  const handleNextSentence = () => {
    const nextIndex = (currentSentenceIndex + 1) % SENTENCES[difficulty].length;
    setCurrentSentenceIndex(nextIndex);
    
    // Inform the model via text (invisible to user mainly, or system message)
    sessionPromiseRef.current?.then(session => {
       session.sendRealtimeInput({
         content: [{ text: `I am now reading the next sentence: "${SENTENCES[difficulty][nextIndex]}"` }]
       });
    });
  };

  const currentSentence = SENTENCES[difficulty][currentSentenceIndex];

  return (
    <div className="flex flex-col gap-6 h-[600px]">
      {/* Target Card */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center text-center justify-center min-h-[200px] relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-indigo-100">
           {status === ConnectionState.CONNECTED && (
             <div className="h-full bg-indigo-500 animate-pulse w-full"></div>
           )}
        </div>
        
        <h2 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4">Read Aloud</h2>
        <p className="text-2xl md:text-3xl font-medium text-slate-800 leading-relaxed">
          {currentSentence}
        </p>

        {status === ConnectionState.CONNECTING && (
          <div className="mt-4 text-indigo-600 flex items-center gap-2">
            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"></span>
            Connecting to AI Tutor...
          </div>
        )}
        
        {status === ConnectionState.ERROR && (
           <div className="mt-4 text-red-500 bg-red-50 px-4 py-2 rounded-lg">
             Connection Error. Please refresh and check your microphone permissions.
           </div>
        )}
      </div>

      {/* Controls & Visualizer */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
         <AudioVisualizer 
           isActive={status === ConnectionState.CONNECTED} 
           isSpeaking={true} // We assume user is "active" if connected, simplistic viz
           isAgentSpeaking={isAgentSpeaking}
         />
         
         <div className="mt-4 flex justify-between items-center">
             <div className="flex items-center gap-2">
               <div className={`w-3 h-3 rounded-full ${status === ConnectionState.CONNECTED ? 'bg-green-500' : 'bg-slate-300'}`}></div>
               <span className="text-sm text-slate-500">
                 {status === ConnectionState.CONNECTED ? 'Listening...' : 'Offline'}
               </span>
             </div>

             <button 
               onClick={handleNextSentence}
               disabled={status !== ConnectionState.CONNECTED}
               className="px-6 py-2 bg-slate-900 text-white rounded-full font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
             >
               Next Sentence
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
               </svg>
             </button>
         </div>
      </div>

      {/* Transcript / Feedback Area */}
      <div className="flex-1 bg-slate-100 rounded-2xl p-4 overflow-hidden flex flex-col">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Live Feedback</h3>
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
          {transcripts.length === 0 && (
             <div className="text-center text-slate-400 mt-10 italic">
               Start reading the sentence above. The AI will correct you if needed.
             </div>
          )}
          {transcripts.map((item, idx) => (
            <div key={idx} className={`flex ${item.isUser ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed ${
                  item.isUser 
                    ? 'bg-white text-slate-700 rounded-br-none border border-slate-200' 
                    : 'bg-indigo-600 text-white rounded-bl-none shadow-md'
                }`}
              >
                <p className="font-semibold text-xs opacity-70 mb-1">{item.isUser ? 'You' : 'Tutor'}</p>
                {item.text}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};