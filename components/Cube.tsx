import React, { useMemo } from 'react';
import { Vector3 } from '../types';
import * as THREE from 'three';

interface CubeProps {
  position: Vector3;
  color: string;
  isGhost?: boolean;
  scale?: number;
}

export const Cube: React.FC<CubeProps> = ({ position, color, isGhost = false, scale = 0.95 }) => {
  const meshRef = React.useRef<THREE.Mesh>(null);

  // Memoize geometry to avoid recreation on every render
  const geometry = useMemo(() => new THREE.BoxGeometry(scale, scale, scale), [scale]);

  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.1, 
      metalness: 0.1,
      transparent: true,
      opacity: isGhost ? 0.2 : 0.5, // Slightly more opaque for visibility
      emissive: color,
      emissiveIntensity: isGhost ? 0.4 : 0.5, 
      depthWrite: false, 
      side: THREE.FrontSide
    });
  }, [color, isGhost]);

  return (
    <mesh
      ref={meshRef}
      position={new THREE.Vector3(...position)}
      castShadow={!isGhost}
      receiveShadow={!isGhost}
    >
      <primitive object={geometry} attach="geometry" />
      <primitive object={material} attach="material" />
      
      {/* Edge highlighting - Thicker and brighter for clarity */}
      <lineSegments>
        <edgesGeometry args={[geometry]} />
        <lineBasicMaterial 
          color={isGhost ? color : "#ffffff"} 
          opacity={isGhost ? 0.5 : 0.9} // High opacity edges for clear definition
          transparent 
          depthWrite={false}
        />
      </lineSegments>
    </mesh>
  );
};