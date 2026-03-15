import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ─── SAND STREAKS: moving sand wisps blowing across dune surfaces ────────
function SandStreaks({ count = 80, bounds = 120 }) {
  const meshRef = useRef();

  const { geometry, material } = useMemo(() => {
    // Each streak is a point that the shader stretches into a line
    const positions = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 4); // random seed per particle

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * bounds;
      positions[i * 3 + 1] = Math.random() * 3 + 2.0; // near ground
      positions[i * 3 + 2] = (Math.random() - 0.5) * bounds;

      randoms[i * 4] = Math.random();     // speed variation
      randoms[i * 4 + 1] = Math.random(); // size variation
      randoms[i * 4 + 2] = Math.random(); // opacity variation
      randoms[i * 4 + 3] = Math.random(); // phase offset
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 4));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBounds: { value: bounds },
        uColor: { value: new THREE.Color('#d4a55a') },
      },
      vertexShader: `
        attribute vec4 aRandom;
        uniform float uTime;
        uniform float uBounds;
        varying float vOpacity;
        varying float vLife;

        void main() {
          vec3 pos = position;
          float speed = 8.0 + aRandom.x * 12.0;
          float phase = aRandom.w * 100.0;

          // Move along wind direction
          pos.x += mod(uTime * speed + phase, uBounds) - uBounds * 0.5;
          pos.z += sin(uTime * 0.5 + phase) * 2.0;

          // Slight vertical wave
          pos.y += sin(uTime * 2.0 + phase * 3.0) * 0.3;

          // Gust effect — some particles accelerate in bursts
          float gust = sin(uTime * 0.3 + aRandom.z * 6.28) * 0.5 + 0.5;
          pos.x += gust * 3.0;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;

          // Size varies with distance and randomness
          float size = (15.0 + aRandom.y * 25.0) * gust;
          gl_PointSize = size * (200.0 / -mvPos.z);

          vOpacity = (0.06 + aRandom.z * 0.08) * gust;
          vLife = gust;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vOpacity;
        varying float vLife;

        void main() {
          // Horizontal streak shape
          vec2 uv = gl_PointCoord - 0.5;
          float streak = exp(-uv.y * uv.y * 40.0) * exp(-uv.x * uv.x * 4.0);

          gl_FragColor = vec4(uColor, streak * vOpacity);
        }
      `,
    });

    return { geometry: geom, material: mat };
  }, [count, bounds]);

  useFrame((state) => {
    if (material) material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <points ref={meshRef} geometry={geometry} material={material} />;
}

// ─── GROUND DUST: tiny particles hugging the sand surface ────────────────
function GroundDust({ count = 2000, bounds = 100 }) {
  const meshRef = useRef();

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * bounds;
      positions[i * 3 + 1] = Math.random() * 1.5 + 2.0; // very close to ground
      positions[i * 3 + 2] = (Math.random() - 0.5) * bounds;

      randoms[i * 3] = Math.random();
      randoms[i * 3 + 1] = Math.random();
      randoms[i * 3 + 2] = Math.random();
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 3));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#c4983a') },
      },
      vertexShader: `
        attribute vec3 aRandom;
        uniform float uTime;
        varying float vOpacity;

        void main() {
          vec3 pos = position;

          // Gentle floating motion
          float t = uTime + aRandom.x * 100.0;
          pos.x += sin(t * (1.0 + aRandom.y)) * 0.5 + uTime * (2.0 + aRandom.x * 3.0);
          pos.z += cos(t * 0.7 + aRandom.z * 5.0) * 0.3;
          pos.y += sin(t * 2.0) * 0.15;

          // Wrap around bounds
          pos.x = mod(pos.x + 50.0, 100.0) - 50.0;
          pos.z = mod(pos.z + 50.0, 100.0) - 50.0;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = (2.0 + aRandom.y * 3.0) * (150.0 / -mvPos.z);

          vOpacity = 0.15 + aRandom.z * 0.15;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vOpacity;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          float alpha = 1.0 - smoothstep(0.3, 0.5, d);
          gl_FragColor = vec4(uColor, alpha * vOpacity);
        }
      `,
    });

    return { geometry: geom, material: mat };
  }, [count, bounds]);

  useFrame((state) => {
    if (material) material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <points ref={meshRef} geometry={geometry} material={material} />;
}

// ─── WIND TRAILS: long wispy trails blowing along dune ridges ────────────
function WindTrails({ count = 20, bounds = 100 }) {
  const groupRef = useRef();

  const trails = useMemo(() => {
    return Array.from({ length: count }).map(() => {
      const segmentCount = 30;
      const positions = new Float32Array(segmentCount * 3);
      const baseX = (Math.random() - 0.5) * bounds;
      const baseZ = (Math.random() - 0.5) * bounds;
      const baseY = 2.5 + Math.random() * 2;

      for (let j = 0; j < segmentCount; j++) {
        const t = j / segmentCount;
        positions[j * 3] = baseX + t * 15; // trail along wind direction
        positions[j * 3 + 1] = baseY + Math.sin(t * Math.PI) * 0.5;
        positions[j * 3 + 2] = baseZ + Math.sin(t * 3) * 1.5;
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      return {
        geometry: geom,
        speed: 3 + Math.random() * 5,
        offset: Math.random() * 100,
        baseX,
        baseZ,
        baseY,
        segmentCount,
      };
    });
  }, [count, bounds]);

  const trailMat = useMemo(() => new THREE.LineBasicMaterial({
    color: '#d4a860',
    transparent: true,
    opacity: 0.06,
    linewidth: 1,
    fog: true,
  }), []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    groupRef.current.children.forEach((line, i) => {
      const trail = trails[i];
      const positions = line.geometry.attributes.position;

      for (let j = 0; j < trail.segmentCount; j++) {
        const s = j / trail.segmentCount;
        const windT = t * trail.speed + trail.offset;

        positions.array[j * 3] = trail.baseX + s * 15 + (windT % (bounds * 2)) - bounds;
        positions.array[j * 3 + 1] = trail.baseY + Math.sin(s * Math.PI + t) * 0.4;
        positions.array[j * 3 + 2] = trail.baseZ + Math.sin(s * 3 + t * 0.5) * 1.5;
      }
      positions.needsUpdate = true;
    });
  });

  return (
    <group ref={groupRef}>
      {trails.map((trail, i) => (
        <line key={i} geometry={trail.geometry} material={trailMat} />
      ))}
    </group>
  );
}

// ─── MAIN EXPORT ─────────────────────────────────────────────────────────
export default function SandWind() {
  return (
    <group>
      {/* Moving sand streaks — horizontal wisps blowing across dunes */}
      <SandStreaks count={80} bounds={120} />

      {/* Ground-hugging dust particles */}
      <GroundDust count={2000} bounds={100} />

      {/* Long wispy wind trails along dune ridges */}
      <WindTrails count={20} bounds={100} />
    </group>
  );
}
