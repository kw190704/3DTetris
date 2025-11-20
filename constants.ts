import { TetrominoConfig, Theme } from './types';

export const BOARD_SIZE = {
  width: 7,  // Reverted to 7
  depth: 7,  // Reverted to 7
  height: 24 // Deep shaft
};

// Standard Tetrominoes adapted for 3D visualization
export const TETROMINOES: TetrominoConfig[] = [
  {
    name: 'I',
    shape: [[0,0,0], [1,0,0], [2,0,0], [-1,0,0]],
    color: '#00f0f0'
  },
  {
    name: 'O',
    shape: [[0,0,0], [1,0,0], [0,0,1], [1,0,1]],
    color: '#f0f000'
  },
  {
    name: 'T',
    shape: [[0,0,0], [-1,0,0], [1,0,0], [0,0,1]],
    color: '#a000f0'
  },
  {
    name: 'L',
    shape: [[0,0,0], [-1,0,0], [1,0,0], [1,0,1]],
    color: '#f0a000'
  },
  {
    name: 'J',
    shape: [[0,0,0], [-1,0,0], [1,0,0], [-1,0,1]],
    color: '#0000f0'
  },
  {
    name: 'S',
    shape: [[0,0,0], [1,0,0], [0,0,1], [-1,0,1]],
    color: '#00f000'
  },
  {
    name: 'Z',
    shape: [[0,0,0], [-1,0,0], [0,0,1], [1,0,1]],
    color: '#f00000'
  }
];

export const DEFAULT_THEME: Theme = {
  name: 'Neon Cyber',
  backgroundColor: '#050510',
  gridColor: '#00ffff', // Changed from dark blue to bright Cyan for better visibility
  fogColor: '#000000',
  blockColors: ['#00f0f0', '#f0f000', '#a000f0', '#f0a000', '#0000f0', '#00f000', '#f00000'],
  ambientLight: 0.6,
  description: 'A classic neon wireframe aesthetic.'
};

// Position camera higher with lower FOV to reduce distortion and make bottom look bigger
// Offset X/Z slightly to avoid gimbal lock with OrbitControls when looking straight down
export const INITIAL_CAMERA_POS: [number, number, number] = [0, 32, 0.01]; 

export const VIEW_MODES = {
  TOP: [0, 32, 0.01] as [number, number, number],
  ANGLED: [0, 28, 16] as [number, number, number] // Angled perspective to see depth
};

export const TICK_RATE_MS = 800;
export const FAST_DROP_RATE_MS = 50;