import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// ─── ATMOSPHERIC SKY DOME ────────────────────────────────────────────────
// Custom shader that creates realistic atmospheric scattering with horizon gradient
function AtmosphericSkyDome({ sunPosition = [120, 15, -90] }) {
  const skyRef = useRef();
  const { camera } = useThree();

  const uniforms = useMemo(() => ({
    uSunPos: { value: new THREE.Vector3(...sunPosition).normalize() },
  }), [sunPosition]);

  // Sky follows camera so it always appears infinitely far away
  useFrame(() => {
    if (skyRef.current) {
      skyRef.current.position.copy(camera.position);
    }
  });

  const vertexShader = `
    varying vec3 vWorldPosition;
    varying vec3 vDirection;
    void main() {
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPos.xyz;
      vDirection = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform vec3 uSunPos;
    varying vec3 vWorldPosition;
    varying vec3 vDirection;

    void main() {
      vec3 dir = normalize(vDirection);
      float elevation = dir.y;

      // === ATMOSPHERIC COLOR LAYERS ===
      // Deep sky blue at zenith
      vec3 zenithColor = vec3(0.35, 0.55, 0.82);
      // Warm haze at mid-sky
      vec3 midColor = vec3(0.72, 0.65, 0.55);
      // Golden horizon
      vec3 horizonColor = vec3(0.88, 0.68, 0.42);
      // Ground haze (below horizon)
      vec3 groundColor = vec3(0.78, 0.62, 0.40);

      // Blend based on elevation
      vec3 skyColor;
      if (elevation > 0.0) {
        // Above horizon: blend from horizon → mid → zenith
        float t = pow(elevation, 0.4);
        skyColor = mix(horizonColor, midColor, smoothstep(0.0, 0.2, t));
        skyColor = mix(skyColor, zenithColor, smoothstep(0.15, 0.6, t));
      } else {
        // Below horizon: darker ground haze
        skyColor = groundColor;
      }

      // === SUN GLOW ===
      float sunDot = max(dot(dir, uSunPos), 0.0);

      // Broad atmospheric scattering around sun
      vec3 sunScatter = vec3(1.0, 0.85, 0.55) * pow(sunDot, 4.0) * 0.5;

      // Tighter sun disc glow
      vec3 sunDisc = vec3(1.0, 0.95, 0.8) * pow(sunDot, 64.0) * 1.5;

      // Very tight bright core
      vec3 sunCore = vec3(1.0, 1.0, 0.95) * pow(sunDot, 512.0) * 3.0;

      // === HORIZON HAZE BAND ===
      // Extra warm glow at the very horizon line
      float horizonBand = 1.0 - abs(elevation);
      horizonBand = pow(horizonBand, 8.0);
      vec3 hazeGlow = vec3(0.9, 0.7, 0.45) * horizonBand * 0.4;

      // Combine everything
      vec3 finalColor = skyColor + sunScatter + sunDisc + sunCore + hazeGlow;

      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  return (
    <mesh ref={skyRef} scale={[400, 400, 400]}>
      <sphereGeometry args={[1, 32, 32]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

// ─── SUN GLARE / LENS FLARE ──────────────────────────────────────────────
// Sprite-based sun glare that faces the camera
function SunGlare({ position = [120, 15, -90] }) {
  const groupRef = useRef();
  const { camera } = useThree();

  // Generate glare textures procedurally
  const glareTexture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Radial gradient for soft glow
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, 'rgba(255, 250, 230, 0.8)');
    gradient.addColorStop(0.1, 'rgba(255, 230, 180, 0.4)');
    gradient.addColorStop(0.3, 'rgba(255, 200, 120, 0.15)');
    gradient.addColorStop(0.6, 'rgba(255, 180, 80, 0.04)');
    gradient.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Streak / ray texture
  const streakTexture = useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Draw light rays from center
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2;
      ctx.save();
      ctx.translate(size/2, size/2);
      ctx.rotate(angle);
      const gradient = ctx.createLinearGradient(0, 0, size/2, 0);
      gradient.addColorStop(0, 'rgba(255, 240, 200, 0.15)');
      gradient.addColorStop(0.5, 'rgba(255, 220, 160, 0.03)');
      gradient.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, -2, size/2, 4);
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Subtle pulsing animation
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const pulse = 1.0 + Math.sin(t * 0.8) * 0.05;
    groupRef.current.scale.setScalar(pulse);
    groupRef.current.lookAt(camera.position);
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Main glow */}
      <sprite scale={[30, 30, 1]}>
        <spriteMaterial map={glareTexture} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* Light rays */}
      <sprite scale={[50, 50, 1]}>
        <spriteMaterial map={streakTexture} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.6} />
      </sprite>
      {/* Smaller hot core */}
      <sprite scale={[8, 8, 1]}>
        <spriteMaterial map={glareTexture} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} />
      </sprite>
    </group>
  );
}

// ─── VOLUMETRIC CLOUDS ───────────────────────────────────────────────────
// Billboard clouds with procedural textures for a volumetric look
function createCloudTexture(seed) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Multiple overlapping soft blobs for a natural cloud shape
  const blobs = [];
  const count = 5 + Math.floor(seed * 4);
  for (let i = 0; i < count; i++) {
    blobs.push({
      x: 0.3 + (seed * 1337 * (i + 1) % 100) / 250,
      y: 0.35 + (seed * 997 * (i + 1) % 80) / 320,
      r: 0.12 + (seed * 773 * (i + 1) % 60) / 180,
    });
  }

  blobs.forEach(({ x, y, r }) => {
    const gradient = ctx.createRadialGradient(x * size, y * size, 0, x * size, y * size, r * size);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    gradient.addColorStop(0.3, 'rgba(255, 250, 240, 0.25)');
    gradient.addColorStop(0.7, 'rgba(255, 245, 230, 0.08)');
    gradient.addColorStop(1, 'rgba(255, 240, 220, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function VolumetricClouds({ count = 15, bounds = 160, height = 50 }) {
  const groupRef = useRef();

  const cloudData = useMemo(() => {
    if (typeof window === 'undefined') return [];
    return Array.from({ length: count }).map((_, i) => {
      const seed = (i + 1) / count;
      return {
        x: (Math.random() - 0.5) * bounds * 2.5,
        y: height + Math.random() * 20 - 8,
        z: -20 - Math.random() * bounds * 1.2,
        scaleX: 20 + Math.random() * 35,
        scaleY: 6 + Math.random() * 10,
        speed: 0.15 + Math.random() * 0.35,
        opacity: 0.15 + Math.random() * 0.2,
        texture: createCloudTexture(seed),
        // Multiple layers per cloud for volume
        layers: 2 + Math.floor(Math.random() * 3),
      };
    });
  }, [count, bounds, height]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      if (cloudData[i]) {
        child.position.x += cloudData[i].speed * delta;
        if (child.position.x > bounds * 2) {
          child.position.x = -bounds * 2;
        }
      }
    });
  });

  if (cloudData.length === 0) return null;

  return (
    <group ref={groupRef}>
      {cloudData.map((cloud, i) => (
        <group key={i} position={[cloud.x, cloud.y, cloud.z]}>
          {Array.from({ length: cloud.layers }).map((_, j) => (
            <sprite
              key={j}
              position={[
                (j - cloud.layers / 2) * 5,
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 3,
              ]}
              scale={[
                cloud.scaleX * (0.7 + Math.random() * 0.6),
                cloud.scaleY * (0.7 + Math.random() * 0.6),
                1,
              ]}
            >
              <spriteMaterial
                map={cloud.texture}
                transparent
                opacity={cloud.opacity * (0.6 + Math.random() * 0.4)}
                depthWrite={false}
                fog
                color="#f5e8d8"
              />
            </sprite>
          ))}
        </group>
      ))}
    </group>
  );
}

// ─── MAIN EXPORT ─────────────────────────────────────────────────────────
export default function CinematicSky({ sunPosition = [120, 15, -90] }) {
  return (
    <group>
      <AtmosphericSkyDome sunPosition={sunPosition} />
      <SunGlare position={sunPosition} />
      <VolumetricClouds count={15} bounds={160} height={50} />
    </group>
  );
}
