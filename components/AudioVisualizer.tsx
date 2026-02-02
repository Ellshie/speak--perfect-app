import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  isActive: boolean;
  isSpeaking: boolean; // Is the user speaking? (simulated or passed if we had VAD)
  isAgentSpeaking: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isActive, isAgentSpeaking }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    
    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.clearRect(0, 0, width, height);

      if (!isActive) {
        // Idle line
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.strokeStyle = '#cbd5e1'; // slate-300
        ctx.lineWidth = 2;
        ctx.stroke();
        return;
      }

      // Animated Wave
      ctx.beginPath();
      const centerY = height / 2;
      ctx.moveTo(0, centerY);

      // Determine amplitude based on state
      // Note: In a real app we'd attach an analyser node to the audio context
      // Here we simulate for visual feedback based on state
      const baseAmplitude = isAgentSpeaking ? 25 : 10;
      const speed = isAgentSpeaking ? 0.2 : 0.05;
      
      // Color
      ctx.strokeStyle = isAgentSpeaking ? '#4f46e5' : '#10b981'; // Indigo for agent, Emerald for user (listening)
      ctx.lineWidth = 3;

      for (let x = 0; x < width; x++) {
        const y = centerY + Math.sin(x * 0.05 + time) * Math.sin(x * 0.01 + time * 0.5) * baseAmplitude;
        ctx.lineTo(x, y);
      }
      
      ctx.stroke();
      time += speed;
      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [isActive, isAgentSpeaking]);

  return (
    <canvas 
      ref={canvasRef} 
      width={600} 
      height={100} 
      className="w-full h-24 rounded-lg bg-slate-100/50 backdrop-blur-sm"
    />
  );
};