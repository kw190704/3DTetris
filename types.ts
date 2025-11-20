export type Vector3 = [number, number, number];

export interface Block {
  x: number;
  y: number;
  z: number;
  color: string;
  id: string; // unique id for React keys
}

export interface TetrominoConfig {
  name: string;
  shape: Vector3[]; // Relative coordinates
  color: string;
}

export interface GameState {
  grid: Block[]; // Static blocks locked in place
  activePiece: {
    pos: Vector3; // Current position (board coordinates)
    shape: Vector3[]; // Current rotated shape
    type: string; // Shape name reference
    color: string;
  } | null;
  score: number;
  level: number;
  lines: number;
  isGameOver: boolean;
  isPaused: boolean;
}

export interface Theme {
  name: string;
  backgroundColor: string;
  gridColor: string;
  blockColors: string[];
  ambientLight: number;
  fogColor: string;
  description: string;
}
