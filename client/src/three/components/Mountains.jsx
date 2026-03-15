import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

// Background mountain silhouettes to frame the desert, inspired by the reference image
export default function Mountains({ distance = 120, width = 400, height = 35 }) {
  const noise2D = useMemo(() => createNoise2D(), []);

  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 120;

    // Start at bottom-left
    shape.moveTo(-width / 2, 0);

    // Create a jagged mountain skyline
    for (let i = 0; i <= points; i++) {
      const t = i / points;
      const x = (t - 0.5) * width;

      // Combine multiple noise frequencies for natural mountain shapes
      let y = 0;
      y += noise2D(t * 3, 0) * height * 0.6;     // Big peaks
      y += noise2D(t * 8, 10) * height * 0.25;    // Medium detail
      y += noise2D(t * 20, 20) * height * 0.08;   // Fine detail

      // Ensure it's always above zero and taper at edges
      const edgeFade = Math.sin(t * Math.PI);
      y = Math.max(0, y) * edgeFade;
      y += height * 0.15; // Minimum height

      shape.lineTo(x, y);
    }

    // Close the shape at bottom-right
    shape.lineTo(width / 2, 0);
    shape.lineTo(-width / 2, 0);

    const geom = new THREE.ShapeGeometry(shape, 1);
    return geom;
  }, [width, height, noise2D]);

  const mountainMat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color('#4a3520'),
      transparent: true,
      opacity: 0.35,
      fog: true,
      side: THREE.DoubleSide,
    });
  }, []);

  return (
    <group>
      {/* Back mountain range */}
      <mesh
        position={[0, 0, -distance]}
        geometry={geometry}
        material={mountainMat}
      />
      {/* Left side mountains */}
      <mesh
        position={[-distance * 0.8, 0, -distance * 0.5]}
        rotation={[0, Math.PI / 4, 0]}
        geometry={geometry}
        material={mountainMat}
        scale={[0.6, 0.7, 1]}
      />
      {/* Right side mountains */}
      <mesh
        position={[distance * 0.8, 0, -distance * 0.5]}
        rotation={[0, -Math.PI / 4, 0]}
        geometry={geometry}
        material={mountainMat}
        scale={[0.6, 0.6, 1]}
      />
    </group>
  );
}
