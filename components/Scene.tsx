import React, { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Cube } from './Cube';
import { GameState, Theme, Vector3 } from '../types';
import { BOARD_SIZE, INITIAL_CAMERA_POS, VIEW_MODES } from '../constants';
import { isValidMove } from '../hooks/useGameLogic';

interface SceneProps {
  gameState: GameState;
  theme: Theme;
  viewMode: 'top' | 'angled';
}

const GridLine: React.FC<{ start: [number, number, number], end: [number, number, number], color: string, opacity?: number }> = ({ start, end, color, opacity = 0.3 }) => {
  return (
    <line>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={2}
          array={new Float32Array([...start, ...end])}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial color={color} opacity={opacity} transparent depthWrite={false} linewidth={2} />
    </line>
  );
};

const BoardGrid: React.FC<{ theme: Theme }> = ({ theme }) => {
  const width = BOARD_SIZE.width;
  const height = BOARD_SIZE.height;
  const depth = BOARD_SIZE.depth;
  const lines = [];
  
  // Grid dimensions half-sizes
  const w2 = Math.floor(width / 2) + 0.5;
  const d2 = Math.floor(depth / 2) + 0.5;
  
  // 1. Vertical Shaft Pillars (Corners) - High visibility
  lines.push(<GridLine key="corner-1" start={[-w2, 0, -d2]} end={[-w2, height, -d2]} color={theme.gridColor} opacity={0.8} />);
  lines.push(<GridLine key="corner-2" start={[w2, 0, -d2]} end={[w2, height, -d2]} color={theme.gridColor} opacity={0.8} />);
  lines.push(<GridLine key="corner-3" start={[-w2, 0, d2]} end={[-w2, height, d2]} color={theme.gridColor} opacity={0.8} />);
  lines.push(<GridLine key="corner-4" start={[w2, 0, d2]} end={[w2, height, d2]} color={theme.gridColor} opacity={0.8} />);

  // 2. Bottom Grid (The "Floor" / Target) - Maximum visibility to see through blocks
  // Increased opacity to 1.0 and distinctness for better targeting
  for (let x = -Math.floor(width/2); x <= Math.floor(width/2) + 1; x++) {
     const xPos = x - 0.5;
     lines.push(<GridLine key={`floor-x-${x}`} start={[xPos, 0, -d2]} end={[xPos, 0, d2]} color={theme.gridColor} opacity={0.8} />);
  }
  for (let z = -Math.floor(depth/2); z <= Math.floor(depth/2) + 1; z++) {
     const zPos = z - 0.5;
     lines.push(<GridLine key={`floor-z-${z}`} start={[-w2, 0, zPos]} end={[w2, 0, zPos]} color={theme.gridColor} opacity={0.8} />);
  }

  // 3. Top Frame (Entry point) - Brightest
  lines.push(<GridLine key="top-x1" start={[-w2, height, -d2]} end={[w2, height, -d2]} color={theme.gridColor} opacity={1.0} />);
  lines.push(<GridLine key="top-x2" start={[-w2, height, d2]} end={[w2, height, d2]} color={theme.gridColor} opacity={1.0} />);
  lines.push(<GridLine key="top-z1" start={[-w2, height, -d2]} end={[-w2, height, d2]} color={theme.gridColor} opacity={1.0} />);
  lines.push(<GridLine key="top-z2" start={[w2, height, -d2]} end={[w2, height, d2]} color={theme.gridColor} opacity={1.0} />);

  // 4. Depth markers along the walls (every 4 units now to reduce clutter)
  for(let y = 4; y < height; y+=4) {
      lines.push(<GridLine key={`wall-back-${y}`} start={[-w2, y, -d2]} end={[w2, y, -d2]} color={theme.gridColor} opacity={0.3} />);
      lines.push(<GridLine key={`wall-front-${y}`} start={[-w2, y, d2]} end={[w2, y, d2]} color={theme.gridColor} opacity={0.3} />);
      lines.push(<GridLine key={`wall-left-${y}`} start={[-w2, y, -d2]} end={[-w2, y, d2]} color={theme.gridColor} opacity={0.3} />);
      lines.push(<GridLine key={`wall-right-${y}`} start={[w2, y, -d2]} end={[w2, y, d2]} color={theme.gridColor} opacity={0.3} />);
  }

  return (
    <group position={[0, 0, 0]}>
      {lines}
      {/* Faint transparent walls for depth cue */}
      <mesh position={[0, height/2, -d2]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial color={theme.gridColor} transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>
       <mesh position={[0, height/2, d2]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial color={theme.gridColor} transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>
       <mesh rotation={[0, Math.PI/2, 0]} position={[-w2, height/2, 0]}>
          <planeGeometry args={[depth, height]} />
          <meshBasicMaterial color={theme.gridColor} transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>
       <mesh rotation={[0, Math.PI/2, 0]} position={[w2, height/2, 0]}>
          <planeGeometry args={[depth, height]} />
          <meshBasicMaterial color={theme.gridColor} transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// Rig component to handle camera transitions
const CameraRig = ({ viewMode, isGameOver }: { viewMode: 'top' | 'angled', isGameOver: boolean }) => {
  const { camera } = useThree();
  const targetPos = viewMode === 'top' ? VIEW_MODES.TOP : VIEW_MODES.ANGLED;
  
  useFrame((state) => {
    if (isGameOver) {
       const t = state.clock.getElapsedTime();
       camera.position.lerp(new THREE.Vector3(Math.sin(t * 0.2) * 20, 20, Math.cos(t * 0.2) * 20), 0.05);
       camera.lookAt(0, 0, 0);
    } else {
      // Smoothly interpolate to target view position
      camera.position.lerp(new THREE.Vector3(...targetPos), 0.05);
      // Ensure camera always looks at bottom center
      camera.lookAt(0, 0, 0);
    }
  });
  return null;
};

export const GameScene: React.FC<SceneProps> = ({ gameState, theme, viewMode }) => {
  const { grid, activePiece, isGameOver } = gameState;

  const ghostPos = useMemo(() => {
    if (!activePiece || isGameOver) return null;
    
    let tempY = activePiece.pos[1];
    while (true) {
       const nextY = tempY - 1;
       const testPos: Vector3 = [activePiece.pos[0], nextY, activePiece.pos[2]];
       if (!isValidMove(testPos, activePiece.shape, grid)) {
         break;
       }
       tempY = nextY;
    }
    return [activePiece.pos[0], tempY, activePiece.pos[2]] as Vector3;
  }, [activePiece, grid, isGameOver]);

  return (
    <Canvas shadows dpr={[1, 2]}>
      <color attach="background" args={[theme.backgroundColor]} />
      {/* Fog pushed further back */}
      <fog attach="fog" args={[theme.fogColor, 15, 140]} />
      
      {/* Reduced FOV to 50 to decrease perspective distortion, making the bottom area appear larger */}
      <PerspectiveCamera makeDefault position={INITIAL_CAMERA_POS} up={[0, 0, -1]} fov={50} />
      
      <OrbitControls 
        target={[0, 0, 0]} 
        enablePan={false} 
        maxPolarAngle={Math.PI / 2} 
        minDistance={10}
        maxDistance={60}
        enabled={!isGameOver} // Disable manual control during game over animation
      />
      
      <CameraRig viewMode={viewMode} isGameOver={isGameOver} />

      <ambientLight intensity={theme.ambientLight} />
      <pointLight position={[0, 40, 0]} intensity={3} castShadow distance={120} decay={1} />
      <pointLight position={[15, 10, 15]} intensity={1} color={theme.gridColor} />

      <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />

      <group position={[0, 0, 0]}>
        <BoardGrid theme={theme} />

        {/* Static Locked Blocks */}
        {grid.map((block) => (
          <Cube 
            key={block.id} 
            position={[block.x, block.y, block.z]} 
            color={block.color} 
          />
        ))}

        {/* Ghost Piece */}
        {activePiece && ghostPos && ghostPos[1] !== activePiece.pos[1] && activePiece.shape.map((offset, i) => (
             <Cube
                key={`ghost-${i}`}
                position={[
                  ghostPos[0] + offset[0],
                  ghostPos[1] + offset[1],
                  ghostPos[2] + offset[2]
                ]}
                color={activePiece.color}
                isGhost={true}
              />
        ))}

        {/* Active Piece */}
        {activePiece && activePiece.shape.map((offset, i) => (
          <Cube
            key={`active-${i}`}
            position={[
              activePiece.pos[0] + offset[0],
              activePiece.pos[1] + offset[1],
              activePiece.pos[2] + offset[2]
            ]}
            color={activePiece.color}
          />
        ))}
        
      </group>
    </Canvas>
  );
};