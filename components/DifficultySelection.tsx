import React from 'react';
import { Difficulty } from '../types';

interface DifficultySelectionProps {
  onSelect: (difficulty: Difficulty) => void;
}

export const DifficultySelection: React.FC<DifficultySelectionProps> = ({ onSelect }) => {
  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Choose Your Level</h2>
        <p className="text-slate-500">Select a difficulty to start your pronunciation practice.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(Object.values(Difficulty) as Difficulty[]).map((diff) => (
          <button
            key={diff}
            onClick={() => onSelect(diff)}
            className="group relative p-6 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md hover:border-indigo-300 transition-all text-left"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-800 text-lg">{diff}</span>
              <span className="w-6 h-6 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center group-hover:bg-indigo-50 group-hover:border-indigo-200 transition-colors">
                <svg className="w-3 h-3 text-slate-400 group-hover:text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </span>
            </div>
            <p className="text-sm text-slate-500">
              {diff === Difficulty.BEGINNER && "Simple sentences with common words."}
              {diff === Difficulty.INTERMEDIATE && "Longer phrasing and complex vocabulary."}
              {diff === Difficulty.ADVANCED && "Academic language and nuanced articulation."}
              {diff === Difficulty.TONGUE_TWISTER && "Challenging phonetic exercises."}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};