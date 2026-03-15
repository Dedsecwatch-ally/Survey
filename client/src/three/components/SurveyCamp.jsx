import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

export default function SurveyCamp({ position = [0, 0, 0], scale = 1 }) {
  const tentRef = useRef();

  // Noise generator for cloth rippling
  const noise2D = useMemo(() => createNoise2D(), []);

  // Time offset so multiple tents don't wave in sync exactly
  const timeOffset = useMemo(() => Math.random() * 100, []);

  useFrame((state) => {
    if (!tentRef.current) return;

    const time = state.clock.elapsedTime + timeOffset;
    const geometry = tentRef.current.geometry;
    const posAttr = geometry.attributes.position;

    // We only want to animate the vertices that aren't on the ground ( y > 0 )
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);

      if (y > 0.1) {
        // Apply subtle noise-based displacement to simulate wind on the cloth surface
        // Using time and spatial coordinates
        const displacementX = noise2D(x * 2, time * 2) * 0.05 * (y / 2); // Scale by height so base is fixed
        const displacementZ = noise2D(z * 2, time * 2 + 100) * 0.05 * (y / 2);

        // Our original geometry vertices are lost here if we overwrite, 
        // so a better approach is to store originals. But for a simple tent 
        // where we just wiggle X and Z slightly, this creates a cool chaotic flapping.
        // A more robust way:
        if (!geometry.userData.originalPos) {
          geometry.userData.originalPos = new Float32Array(posAttr.array);
        }

        const origX = geometry.userData.originalPos[i * 3];
        const origZ = geometry.userData.originalPos[i * 3 + 2];

        posAttr.setXYZ(i, origX + displacementX, y, origZ + displacementZ);
      }
    }

    posAttr.needsUpdate = true;
    geometry.computeVertexNormals(); // Recompute shading
  });

  return (
    <group position={position} scale={scale}>
      {/* Surveyor Tent - Using a Cone Geometry shaped like a canvas bell tent */}
      <mesh ref={tentRef} position={[0, 1.25, 0]} castShadow receiveShadow>
        <coneGeometry args={[2, 2.5, 16, 8]} />
        <meshStandardMaterial color="#f0efe9" roughness={0.9} />
      </mesh>

      {/* Tent Poles / Spikes */}
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle, idx) => (
        <mesh key={idx} position={[Math.cos(angle) * 2.2, 0.2, Math.sin(angle) * 2.2]} rotation={[0, 0, 0.2]} castShadow>
          <cylinderGeometry args={[0.02, 0.01, 0.4]} />
          <meshStandardMaterial color="#4a4a4a" metalness={0.8} />
        </mesh>
      ))}

      {/* Basic Survey Equipment (Tripod with Total Station) */}
      <group position={[3, 0, 2]}>
        {/* Tripod Legs */}
        <mesh position={[0, 0.6, 0.4]} rotation={[0.4, 0, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.4]} />
          <meshStandardMaterial color="#cca42b" roughness={0.5} />
        </mesh>
        <mesh position={[-0.35, 0.6, -0.2]} rotation={[-0.2, 0, 0.4]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.4]} />
          <meshStandardMaterial color="#cca42b" roughness={0.5} />
        </mesh>
        <mesh position={[0.35, 0.6, -0.2]} rotation={[-0.2, 0, -0.4]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.4]} />
          <meshStandardMaterial color="#cca42b" roughness={0.5} />
        </mesh>

        {/* The Total Station Instrument */}
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[0.3, 0.4, 0.3]} />
          <meshStandardMaterial color="#e0dfdb" metalness={0.4} />
        </mesh>
        {/* Lens */}
        <mesh position={[0, 1.25, 0.16]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.1]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.1} metalness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
