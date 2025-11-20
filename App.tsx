import React, { useState } from 'react';
import { GameScene } from './components/Scene';
import { UIOverlay } from './components/UIOverlay';
import { useGameLogic } from './hooks/useGameLogic';
import { DEFAULT_THEME } from './constants';
import { Theme } from './types';

const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [viewMode, setViewMode] = useState<'top' | 'angled'>('top');
  const { gameState, resetGame } = useGameLogic(theme.blockColors);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* 3D Layer */}
      <div className="absolute inset-0 z-0">
        <GameScene gameState={gameState} theme={theme} viewMode={viewMode} />
      </div>
      
      {/* UI Layer */}
      <div className="absolute inset-0 z-10">
        <UIOverlay 
          gameState={gameState} 
          theme={theme} 
          setTheme={setTheme}
          onReset={resetGame}
          viewMode={viewMode}
          onToggleView={() => setViewMode(prev => prev === 'top' ? 'angled' : 'top')}
        />
      </div>
    </div>
  );
};

export default App;