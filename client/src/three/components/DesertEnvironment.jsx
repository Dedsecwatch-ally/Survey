import React, { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Generates a procedural desert HDRI environment map using canvas
// This provides realistic ambient light bouncing from all directions 
// without needing to download external HDRI files
export default function DesertEnvironment({ intensity = 0.6 }) {
  const { scene } = useThree();

  useMemo(() => {
    const size = 512;

    // We create 6 faces for a cube texture
    const faces = [];
    for (let f = 0; f < 6; f++) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      // Each face gets a gradient simulating desert environment bounce light
      // Top face = sky, bottom face = sand, sides = horizon blend
      let gradient;

      if (f === 2) {
        // Top face — sky
        gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        gradient.addColorStop(0, '#87b8de');   // clear blue center
        gradient.addColorStop(0.6, '#c4b896'); // hazy warm edge
        gradient.addColorStop(1, '#d4c0a0');   // horizon haze
      } else if (f === 3) {
        // Bottom face — sand reflection
        gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        gradient.addColorStop(0, '#c4883a');   // warm sand
        gradient.addColorStop(0.5, '#b07530'); // darker sand
        gradient.addColorStop(1, '#8a5a20');   // deep shadow
      } else {
        // Side faces — horizon with sun glow on one side
        gradient = ctx.createLinearGradient(0, 0, 0, size);
        gradient.addColorStop(0, '#87b8de');    // sky blue at top
        gradient.addColorStop(0.35, '#c4b896'); // warm haze
        gradient.addColorStop(0.5, '#e8c88a');  // golden horizon
        gradient.addColorStop(0.55, '#d4a060'); // warm horizon line
        gradient.addColorStop(0.7, '#c4883a');  // sand color
        gradient.addColorStop(1, '#a06828');    // dark sand at base
      }

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);

      // Add subtle warm glow on the sun-facing side (face 0)
      if (f === 0) {
        const sunGlow = ctx.createRadialGradient(size * 0.3, size * 0.35, 0, size * 0.3, size * 0.35, size * 0.5);
        sunGlow.addColorStop(0, 'rgba(255, 240, 200, 0.4)');
        sunGlow.addColorStop(0.3, 'rgba(255, 220, 160, 0.15)');
        sunGlow.addColorStop(1, 'rgba(255, 200, 120, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, size, size);
      }

      faces.push(canvas);
    }

    // Create CubeTexture from our 6 canvas faces
    const cubeTexture = new THREE.CubeTexture(faces);
    cubeTexture.needsUpdate = true;
    cubeTexture.mapping = THREE.CubeReflectionMapping;

    // Set as the scene environment (provides ambient lighting to PBR materials)
    scene.environment = cubeTexture;
    scene.environmentIntensity = intensity;

    return () => {
      scene.environment = null;
    };
  }, [scene, intensity]);

  return null; // This is a purely imperative component
}
