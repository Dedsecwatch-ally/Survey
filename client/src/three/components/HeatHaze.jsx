import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Heat distortion haze — a transparent band near the horizon
// that creates animated wavy shimmer, simulating hot air refraction
export default function HeatHaze({ width = 300, height = 15, distance = 80 }) {
  const meshRef = useRef();

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uHazeColor: { value: new THREE.Color('#d4c0a0') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform float uTime;

        // Simple noise for vertex displacement
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vUv = uv;

          // Displace vertices with animated noise for wavy heat shimmer
          vec3 pos = position;
          float wave = noise(vec2(pos.x * 0.05 + uTime * 0.3, pos.y * 0.2 + uTime * 0.5)) * 2.0;
          wave += noise(vec2(pos.x * 0.1 - uTime * 0.2, pos.y * 0.4 + uTime * 0.8)) * 1.0;
          pos.z += wave;
          pos.x += noise(vec2(pos.x * 0.03 + uTime * 0.15, pos.y * 0.1)) * 1.5;

          vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uHazeColor;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          // Animated noise for shimmering effect
          float shimmer = noise(vec2(vWorldPos.x * 0.08 + uTime * 0.4, vUv.y * 3.0 + uTime * 0.6));
          shimmer += noise(vec2(vWorldPos.x * 0.15 - uTime * 0.3, vUv.y * 5.0 + uTime * 1.2)) * 0.5;
          shimmer = shimmer * 0.5 + 0.25; // remap to 0.25-0.75

          // Brightness ripples — simulating light bending through hot air
          float brightness = 1.0 + (shimmer - 0.5) * 0.3;

          // Vertical fade: strongest at bottom (near ground), fading at top
          float vertFade = 1.0 - pow(vUv.y, 0.8);

          // Horizontal fade: softer at edges
          float horizFade = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 3.0);

          float alpha = shimmer * vertFade * horizFade * 0.08;

          // Warm haze color with brightness variations
          vec3 color = uHazeColor * brightness;

          gl_FragColor = vec4(color, alpha);
        }
      `,
    });
  }, []);

  useFrame((state) => {
    if (material) material.uniforms.uTime.value = state.clock.elapsedTime;
    // Keep the haze band facing roughly toward the camera
    if (meshRef.current) {
      meshRef.current.lookAt(
        state.camera.position.x,
        meshRef.current.position.y,
        state.camera.position.z
      );
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 5, -distance]} material={material}>
      <planeGeometry args={[width, height, 64, 16]} />
    </mesh>
  );
}
