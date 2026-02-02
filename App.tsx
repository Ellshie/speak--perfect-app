import React, { useState } from 'react';
import { TutorSession } from './components/TutorSession';
import { DifficultySelection } from './components/DifficultySelection';
import { SENTENCES } from './constants';
import { Difficulty } from './types';

const App: React.FC = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.BEGINNER);

  const handleStart = (selectedDifficulty: Difficulty) => {
    setDifficulty(selectedDifficulty);
    setHasStarted(true);
  };

  const handleEndSession = () => {
    setHasStarted(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-slate-50 text-slate-900">
      <header className="w-full max-w-4xl flex justify-between items-center mb-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
            S
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">SpeakPerfect</h1>
        </div>
        {hasStarted && (
           <button 
             onClick={handleEndSession}
             className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-red-600 transition-colors"
           >
             End Session
           </button>
        )}
      </header>

      <main className="w-full max-w-4xl flex-1 flex flex-col">
        {!hasStarted ? (
          <DifficultySelection onSelect={handleStart} />
        ) : (
          <TutorSession 
            difficulty={difficulty} 
            initialSentence={SENTENCES[difficulty][0]} 
          />
        )}
      </main>

      <footer className="mt-12 text-center text-slate-400 text-sm pb-4">
        <p>Powered by Gemini 2.5 Live API</p>
      </footer>
    </div>
  );
};

export default App;