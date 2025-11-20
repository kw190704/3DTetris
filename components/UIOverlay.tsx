import React, { useState } from 'react';
import { GameState, Theme } from '../types';
import { generateTheme } from '../services/geminiService';
import { Loader2, RefreshCw, Wand2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Video, Check, Eye } from 'lucide-react';

interface UIOverlayProps {
  gameState: GameState;
  theme: Theme;
  setTheme: (t: Theme) => void;
  onReset: () => void;
  viewMode: 'top' | 'angled';
  onToggleView: () => void;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({ gameState, theme, setTheme, onReset, viewMode, onToggleView }) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(true);

  const handleGenerateTheme = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError('');
    try {
      const newTheme = await generateTheme(prompt);
      setTheme(newTheme);
      // Temporarily unfocus to return control to game
      (document.activeElement as HTMLElement)?.blur();
    } catch (e) {
      setError('Failed to generate theme. Try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      {/* Header / Score */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10 text-white shadow-lg">
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
            HYPERCUBE
          </h1>
          <div className="mt-2 space-y-1 text-sm font-mono">
            <div className="flex justify-between gap-8"><span>SCORE</span> <span className="text-yellow-400">{gameState.score}</span></div>
            <div className="flex justify-between gap-8"><span>LEVEL</span> <span className="text-cyan-400">{gameState.level}</span></div>
            <div className="flex justify-between gap-8"><span>LINES</span> <span className="text-green-400">{gameState.lines}</span></div>
          </div>
        </div>

        {/* Right Side Controls */}
        <div className="flex flex-col gap-4 items-end">
           {/* Theme Generator */}
          <div className="bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10 w-80 shadow-lg transition-all duration-300">
             <div className="flex items-center justify-between mb-3">
               <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                 <Wand2 size={16} /> AI Theme Engine
               </h2>
               <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-xs text-gray-400 hover:text-white">
                  {isMenuOpen ? 'Hide' : 'Show'}
               </button>
             </div>
             
             {isMenuOpen && (
               <div className="space-y-3">
                  <p className="text-xs text-gray-400">Current: <span className="text-white">{theme.name}</span></p>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      onKeyDown={(e) => { 
                          if(e.key === 'Enter' && !isGenerating) handleGenerateTheme(); 
                          e.stopPropagation(); // Prevent game input
                      }}
                      placeholder="e.g. 'Cyberpunk', 'Candy Land'"
                      className="bg-black/40 border border-white/20 rounded px-3 py-2 text-sm text-white w-full focus:outline-none focus:border-purple-500 pointer-events-auto"
                    />
                    <button 
                      onClick={handleGenerateTheme}
                      disabled={isGenerating}
                      className="bg-purple-600 hover:bg-purple-500 text-white p-2 rounded transition-colors disabled:opacity-50 pointer-events-auto"
                    >
                      {isGenerating ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                    </button>
                  </div>
                  {error && <p className="text-xs text-red-400">{error}</p>}
                  <p className="text-xs text-gray-500 italic">{theme.description}</p>
               </div>
             )}
          </div>

          {/* View Toggle */}
          <button 
            onClick={(e) => { e.currentTarget.blur(); onToggleView(); }}
            className="bg-black/60 backdrop-blur-md p-3 rounded-xl border border-white/10 text-white shadow-lg hover:bg-white/10 transition-all flex items-center gap-2 pointer-events-auto"
            title="Toggle Camera View"
          >
            {viewMode === 'top' ? <Eye size={20} /> : <Video size={20} />}
            <span className="text-sm font-bold">{viewMode === 'top' ? 'TOP VIEW' : 'ANGLED VIEW'}</span>
          </button>
        </div>
      </div>

      {/* Game Over Screen */}
      {gameState.isGameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-50 pointer-events-auto">
          <div className="bg-gray-900 p-8 rounded-2xl border-2 border-red-500 shadow-2xl text-center max-w-md">
            <h2 className="text-4xl font-black text-white mb-2">GAME OVER</h2>
            <p className="text-gray-400 mb-6">Final Score: {gameState.score}</p>
            <button 
              onClick={onReset}
              className="flex items-center justify-center gap-2 w-full bg-red-600 hover:bg-red-500 text-white py-3 rounded-lg font-bold transition-transform hover:scale-105"
            >
              <RefreshCw size={20} /> PLAY AGAIN
            </button>
          </div>
        </div>
      )}

      {/* Controls Help */}
      {!gameState.isGameOver && (
         <div className="self-end bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10 text-white text-xs font-mono space-y-2 shadow-lg">
           <div className="flex items-center gap-3">
              <div className="flex gap-1"><div className="border p-1 rounded border-gray-600"><ArrowUp size={12}/></div><div className="border p-1 rounded border-gray-600"><ArrowDown size={12}/></div><div className="border p-1 rounded border-gray-600"><ArrowLeft size={12}/></div><div className="border p-1 rounded border-gray-600"><ArrowRight size={12}/></div></div>
              <span className="text-gray-400">Move Piece</span>
           </div>
           <div className="flex items-center gap-3">
              <div className="flex gap-1 text-center"><div className="border px-2 py-1 rounded border-gray-600 w-6">Z</div><div className="border px-2 py-1 rounded border-gray-600 w-6">X</div><div className="border px-2 py-1 rounded border-gray-600 w-6">C</div></div>
              <span className="text-gray-400">Rotate (Y / X / Z)</span>
           </div>
           <div className="flex items-center gap-3">
              <div className="border px-2 py-1 rounded border-gray-600 w-16 text-center">SPACE</div>
              <span className="text-gray-400">Hard Drop</span>
           </div>
         </div>
      )}
    </div>
  );
};