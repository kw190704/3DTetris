import { useState, useEffect, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Block, GameState, Vector3, TetrominoConfig } from '../types';
import { BOARD_SIZE, TETROMINOES, TICK_RATE_MS, FAST_DROP_RATE_MS } from '../constants';

// Helper to check collision
export const isValidMove = (
  pos: Vector3, 
  shape: Vector3[], 
  grid: Block[]
): boolean => {
  for (const cell of shape) {
    const x = pos[0] + cell[0];
    const y = pos[1] + cell[1];
    const z = pos[2] + cell[2];

    // Check bounds
    // Board coordinate system:
    // x: -floor(width/2) to +floor(width/2)
    // z: -floor(depth/2) to +floor(depth/2)
    // y: 0 (bottom) to height (top)
    
    const halfW = Math.floor(BOARD_SIZE.width / 2);
    const halfD = Math.floor(BOARD_SIZE.depth / 2);

    if (x < -halfW || x > halfW) return false;
    if (z < -halfD || z > halfD) return false;
    if (y < 0) return false; // Hits bottom

    // Check collision with existing grid blocks
    if (grid.some(b => b.x === x && b.y === y && b.z === z)) {
      return false;
    }
  }
  return true;
};

export const useGameLogic = (currentThemeBlockColors: string[]) => {
  const [gameState, setGameState] = useState<GameState>({
    grid: [],
    activePiece: null,
    score: 0,
    level: 1,
    lines: 0,
    isGameOver: false,
    isPaused: false,
  });

  // Refs for game loop to avoid dependency staleness
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const spawnPiece = useCallback(() => {
    if (stateRef.current.isGameOver) return;

    const typeIdx = Math.floor(Math.random() * TETROMINOES.length);
    const template = TETROMINOES[typeIdx];
    
    // Spawn at top center
    // Y = height - 1 (top)
    const startPos: Vector3 = [0, BOARD_SIZE.height - 1, 0];
    
    // Ensure current theme colors are used cyclically or mapped
    const color = currentThemeBlockColors[typeIdx % currentThemeBlockColors.length];

    const newPiece = {
      pos: startPos,
      shape: template.shape,
      type: template.name,
      color: color
    };

    // Check immediate collision (Game Over)
    if (!isValidMove(newPiece.pos, newPiece.shape, stateRef.current.grid)) {
      setGameState(prev => ({ ...prev, isGameOver: true, activePiece: newPiece }));
      return;
    }

    setGameState(prev => ({
      ...prev,
      activePiece: newPiece
    }));
  }, [currentThemeBlockColors]);

  const lockPiece = useCallback(() => {
    const { activePiece, grid } = stateRef.current;
    if (!activePiece) return;

    const newBlocks: Block[] = activePiece.shape.map(offset => ({
      x: activePiece.pos[0] + offset[0],
      y: activePiece.pos[1] + offset[1],
      z: activePiece.pos[2] + offset[2],
      color: activePiece.color,
      id: uuidv4()
    }));

    let updatedGrid = [...grid, ...newBlocks];
    
    // Check for full layers (planes at constant Y)
    let linesCleared = 0;
    const fullPlaneCount = BOARD_SIZE.width * BOARD_SIZE.depth;

    // Iterate from bottom to top
    for (let y = 0; y < BOARD_SIZE.height; y++) {
      const blocksInLayer = updatedGrid.filter(b => b.y === y);
      if (blocksInLayer.length === fullPlaneCount) {
        linesCleared++;
        // Remove this layer
        updatedGrid = updatedGrid.filter(b => b.y !== y);
        // Move everything above down
        updatedGrid = updatedGrid.map(b => {
          if (b.y > y) return { ...b, y: b.y - 1 };
          return b;
        });
        // Decrement y to recheck this level (since blocks fell into it)
        y--;
      }
    }

    setGameState(prev => ({
      ...prev,
      grid: updatedGrid,
      activePiece: null,
      score: prev.score + (linesCleared * 100 * prev.level),
      lines: prev.lines + linesCleared,
      level: Math.floor((prev.lines + linesCleared) / 5) + 1
    }));

    // Tiny delay before spawn to visualize lock? Not strictly necessary but feels better logic-wise
    // Direct spawn for responsiveness
    spawnPiece();

  }, [spawnPiece]);

  const move = useCallback((dx: number, dy: number, dz: number) => {
    const { activePiece, grid, isPaused, isGameOver } = stateRef.current;
    if (!activePiece || isPaused || isGameOver) return;

    const newPos: Vector3 = [
      activePiece.pos[0] + dx,
      activePiece.pos[1] + dy,
      activePiece.pos[2] + dz
    ];

    if (isValidMove(newPos, activePiece.shape, grid)) {
      setGameState(prev => ({
        ...prev,
        activePiece: { ...activePiece, pos: newPos }
      }));
    } else if (dy < 0) {
      // If trying to move down and hitting something -> Lock
      lockPiece();
    }
  }, [lockPiece]);

  // Rotate around an axis: 'x', 'y', or 'z'
  const rotate = useCallback((axis: 'x' | 'y' | 'z') => {
    const { activePiece, grid, isPaused, isGameOver } = stateRef.current;
    if (!activePiece || isPaused || isGameOver) return;

    // 90 degree rotation matrices (simplified)
    const newShape = activePiece.shape.map(([x, y, z]) => {
      let nx = x, ny = y, nz = z;
      if (axis === 'x') { // Rotate around X axis (pitch)
        ny = -z;
        nz = y;
      } else if (axis === 'y') { // Rotate around Y axis (yaw - spin)
        nx = z;
        nz = -x;
      } else if (axis === 'z') { // Rotate around Z axis (roll)
        nx = -y;
        ny = x;
      }
      return [Math.round(nx), Math.round(ny), Math.round(nz)] as Vector3;
    });

    // Wall kick attempts (basic)
    const kicks: Vector3[] = [[0,0,0], [1,0,0], [-1,0,0], [0,0,1], [0,0,-1]];
    
    for (const kick of kicks) {
      const testPos: Vector3 = [
        activePiece.pos[0] + kick[0],
        activePiece.pos[1] + kick[1],
        activePiece.pos[2] + kick[2]
      ];
      if (isValidMove(testPos, newShape, grid)) {
        setGameState(prev => ({
          ...prev,
          activePiece: { ...activePiece, shape: newShape, pos: testPos }
        }));
        return;
      }
    }
  }, []);

  const hardDrop = useCallback(() => {
    const { activePiece, grid, isPaused, isGameOver } = stateRef.current;
    if (!activePiece || isPaused || isGameOver) return;

    let tempY = activePiece.pos[1];
    // Find lowest valid position
    while (true) {
       const nextY = tempY - 1;
       const testPos: Vector3 = [activePiece.pos[0], nextY, activePiece.pos[2]];
       if (!isValidMove(testPos, activePiece.shape, grid)) {
         break;
       }
       tempY = nextY;
    }
    
    // Update state to bottom and lock immediately
    stateRef.current.activePiece!.pos[1] = tempY;
    setGameState(prev => ({
        ...prev,
        activePiece: { ...activePiece, pos: [activePiece.pos[0], tempY, activePiece.pos[2]] }
    }));
    lockPiece();

  }, [lockPiece]);

  // Game Loop
  useEffect(() => {
    if (!stateRef.current.activePiece && !stateRef.current.isGameOver) {
      spawnPiece();
    }

    const interval = setInterval(() => {
      const { isPaused, isGameOver } = stateRef.current;
      if (!isPaused && !isGameOver) {
        move(0, -1, 0); // Gravity
      }
    }, Math.max(100, TICK_RATE_MS - (stateRef.current.level * 50)));

    return () => clearInterval(interval);
  }, [move, spawnPiece]); // Dependencies that change rarely

  // Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.isGameOver) return;

      // Prevent scrolling for game keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'ArrowLeft': move(-1, 0, 0); break;
        case 'ArrowRight': move(1, 0, 0); break;
        case 'ArrowUp': move(0, 0, -1); break; // Away from camera (visually 'up' on plane)
        case 'ArrowDown': move(0, 0, 1); break; // Towards camera
        case ' ': hardDrop(); break;
        case 'z': rotate('y'); break; // Spin horizontally
        case 'x': rotate('x'); break; // Flip
        case 'c': rotate('z'); break; // Roll
        case 'p': setGameState(prev => ({ ...prev, isPaused: !prev.isPaused })); break;
        case 'Shift': move(0, -1, 0); break; // Soft drop
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move, rotate, hardDrop]);

  const resetGame = () => {
    setGameState({
      grid: [],
      activePiece: null,
      score: 0,
      level: 1,
      lines: 0,
      isGameOver: false,
      isPaused: false,
    });
    spawnPiece();
  };

  return { gameState, resetGame };
};