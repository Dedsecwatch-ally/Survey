import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

// ─── PROCEDURAL TEXTURE GENERATORS ───────────────────────────────────────

// Generate a sand normal map with micro dune ripples
function createSandNormalMap(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;

  const noise = createNoise2D();
  const noise2 = createNoise2D();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;

      // Large wind-sculpted ripple pattern (directional)
      const ripple = noise(nx * 30 + ny * 5, ny * 8) * 0.5;

      // Fine sand grain detail
      const grain = noise2(nx * 120, ny * 120) * 0.15;

      // Medium undulation
      const undulation = noise(nx * 12, ny * 15) * 0.3;

      // Combine for height
      const h = ripple + grain + undulation;

      // Sample neighbors for normal calculation (Sobel-like)
      const hRight = noise(((x + 1) / size) * 30 + ny * 5, ny * 8) * 0.5
                    + noise2(((x + 1) / size) * 120, ny * 120) * 0.15
                    + noise(((x + 1) / size) * 12, ny * 15) * 0.3;

      const hUp = noise(nx * 30 + ((y + 1) / size) * 5, ((y + 1) / size) * 8) * 0.5
                + noise2(nx * 120, ((y + 1) / size) * 120) * 0.15
                + noise(nx * 12, ((y + 1) / size) * 15) * 0.3;

      // Normal from height differences
      const strength = 1.5;
      const dx = (h - hRight) * strength;
      const dy = (h - hUp) * strength;

      // Encode normal as RGB (tangent space, 0-255)
      data[idx]     = Math.floor((dx * 0.5 + 0.5) * 255); // R
      data[idx + 1] = Math.floor((dy * 0.5 + 0.5) * 255); // G
      data[idx + 2] = 255;                                  // B (Z always up)
      data[idx + 3] = 255;                                  // A
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

// Generate a roughness map with variation (darker = smoother, lighter = rougher)
function createSandRoughnessMap(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;

  const noise = createNoise2D();
  const noise2 = createNoise2D();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;

      // Base roughness
      let roughness = 0.82;

      // Large smooth patches (wind-polished areas)
      roughness += noise(nx * 6, ny * 6) * 0.08;

      // Medium variation
      roughness += noise2(nx * 20, ny * 20) * 0.05;

      // Fine grain sparkle (some grains catch light)
      roughness += noise(nx * 80, ny * 80) * 0.03;

      const val = Math.floor(Math.max(0, Math.min(1, roughness)) * 255);
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

// Generate a color variation map for the sand
function createSandColorMap(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const noise = createNoise2D();
  const noise2 = createNoise2D();
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;

  // Base sand color in HSL-ish: warm golden
  const baseR = 196, baseG = 136, baseB = 58;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;

      // Color variation
      const variation = noise(nx * 10, ny * 10) * 20;
      const fine = noise2(nx * 40, ny * 40) * 8;

      // Slight reddish patches vs golden patches
      const rShift = noise(nx * 5 + 100, ny * 5) * 15;

      data[idx]     = Math.max(0, Math.min(255, baseR + variation + rShift + fine));
      data[idx + 1] = Math.max(0, Math.min(255, baseG + variation * 0.7 + fine));
      data[idx + 2] = Math.max(0, Math.min(255, baseB + variation * 0.4 + fine));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ─── TERRAIN COMPONENT ───────────────────────────────────────────────────

export default function Terrain({ width = 200, depth = 200, segments = 300 }) {
  const meshRef = useRef();

  const noise2D = useMemo(() => createNoise2D(), []);
  const noise2D_b = useMemo(() => createNoise2D(), []);
  const noise2D_c = useMemo(() => createNoise2D(), []);

  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(width, depth, segments, segments);
    geom.rotateX(-Math.PI / 2);

    const positions = geom.attributes.position;
    const hw = width / 2;
    const hd = depth / 2;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);

      const distX = Math.abs(x) / hw;
      const distZ = Math.abs(z) / hd;
      const distFromCenter = Math.sqrt(distX * distX + distZ * distZ) / Math.SQRT2;

      const duneThreshold = 0.25;
      const duneFactor = Math.max(0, (distFromCenter - duneThreshold) / (1.0 - duneThreshold));
      const duneStrength = Math.pow(duneFactor, 1.3);

      let elevation = 0;

      // Flat zone gentle bumps
      elevation += noise2D_c(x * 0.03, z * 0.03) * 0.4;
      elevation += noise2D(x * 0.1, z * 0.1) * 0.08;

      // Dunes toward edges
      elevation += noise2D(x * 0.008, z * 0.008) * 18.0 * duneStrength;

      const ridgeRaw = noise2D_b(x * 0.02 + z * 0.01, z * 0.025 - x * 0.005);
      elevation += Math.pow(Math.abs(ridgeRaw), 0.6) * Math.sign(ridgeRaw) * 7.0 * duneStrength;

      elevation += noise2D_c(x * 0.1 + z * 0.05, z * 0.08) * 0.6 * duneStrength;

      elevation += 2.0;
      positions.setY(i, elevation);
    }

    geom.computeVertexNormals();
    return geom;
  }, [width, depth, segments, noise2D, noise2D_b, noise2D_c]);

  // PBR sand material with custom shader patches for:
  // 1. mix(lightSand, darkSand, noise) color blending
  // 2. Anisotropic specular highlights for realistic sun reflection
  const sandMaterial = useMemo(() => {
    if (typeof window === 'undefined') {
      return new THREE.MeshStandardMaterial({ color: '#c4883a' });
    }

    const normalMap = createSandNormalMap(512);
    const roughnessMap = createSandRoughnessMap(512);

    const mat = new THREE.MeshPhysicalMaterial({
      color: '#c4883a',
      normalMap: normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap: roughnessMap,
      roughness: 0.85,
      metalness: 0.0,
      clearcoat: 0.03,
      clearcoatRoughness: 0.9,
      envMapIntensity: 0.4,
    });

    // Inject custom shader code into the PBR pipeline
    mat.onBeforeCompile = (shader) => {
      // Add custom uniforms
      shader.uniforms.uSunDir = { value: new THREE.Vector3(120, 15, -90).normalize() };
      shader.uniforms.uLightSand = { value: new THREE.Color('#d4a55a') };
      shader.uniforms.uDarkSand = { value: new THREE.Color('#9a6a2a') };

      // ── VERTEX SHADER: pass world position + normal to fragment ──
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;
         varying vec3 vWorldNorm;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
         vWorldNorm = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);`
      );

      // ── FRAGMENT SHADER: noise color mix + anisotropic highlights ──
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uSunDir;
         uniform vec3 uLightSand;
         uniform vec3 uDarkSand;
         varying vec3 vWorldPos;
         varying vec3 vWorldNorm;

         // Simple 3D noise for color mixing (hash-based)
         float hash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
         }
         float sandNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f); // smoothstep
           float a = hash(i);
           float b = hash(i + vec2(1.0, 0.0));
           float c = hash(i + vec2(0.0, 1.0));
           float d = hash(i + vec2(1.0, 1.0));
           return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
         }
         float fbmSand(vec2 p) {
           float v = 0.0;
           v += sandNoise(p * 1.0) * 0.5;
           v += sandNoise(p * 2.0) * 0.25;
           v += sandNoise(p * 4.0) * 0.125;
           v += sandNoise(p * 8.0) * 0.0625;
           return v;
         }`
      );

      // Inject AFTER the diffuse color is set but BEFORE lighting
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>

         // === SHADER TRICK: sandColor = mix(lightSand, darkSand, noise) ===
         float n = fbmSand(vWorldPos.xz * 0.15);
         // Add directional wind-aligned streaks
         float windStreak = sandNoise(vWorldPos.xz * vec2(0.3, 0.08) + vec2(0.0, vWorldPos.x * 0.1));
         n = n * 0.7 + windStreak * 0.3;

         vec3 sandMix = mix(uLightSand, uDarkSand, n);
         diffuseColor.rgb *= sandMix / vec3(0.77, 0.53, 0.23); // normalize against base color
        `
      );

      // Inject anisotropic highlight AFTER the standard lighting
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
         // === ANISOTROPIC SPECULAR HIGHLIGHT ===
         // Sand grains are elongated by wind, creating directional reflections
         vec3 N = normalize(vWorldNorm);
         vec3 V = normalize(cameraPosition - vWorldPos);
         vec3 L = normalize(uSunDir);
         vec3 H = normalize(L + V);

         // Wind direction tangent (sand ripples run perpendicular to wind)
         vec3 windDir = normalize(vec3(0.8, 0.0, 0.3)); // dominant wind direction
         vec3 T = normalize(cross(N, windDir)); // tangent along ripple crests
         vec3 B = normalize(cross(N, T));        // bitangent

         // Anisotropic ward-like highlight
         float HdotT = dot(H, T);
         float HdotB = dot(H, B);
         float HdotN = max(dot(H, N), 0.001);
         float NdotL = max(dot(N, L), 0.0);
         float NdotV = max(dot(N, V), 0.0);

         // Anisotropy parameters: stretched along tangent
         float alphaT = 0.35; // roughness along tangent (ripple direction)
         float alphaB = 0.12; // roughness across tangent (smooth across ripples)

         float exponent = -((HdotT * HdotT) / (alphaT * alphaT) + (HdotB * HdotB) / (alphaB * alphaB)) / (HdotN * HdotN);
         float aniso = exp(exponent) / (4.0 * 3.14159 * alphaT * alphaB * sqrt(max(NdotL * NdotV, 0.001)));
         aniso = clamp(aniso, 0.0, 1.5);

         // Warm sun-colored specular on the sand
         vec3 anisoSpec = vec3(1.0, 0.9, 0.65) * aniso * NdotL * 0.15;
         gl_FragColor.rgb += anisoSpec;

         #include <dithering_fragment>`
      );
    };

    // Force shader recompilation
    mat.needsUpdate = true;
    return mat;
  }, []);

  return (
    <mesh ref={meshRef} receiveShadow castShadow geometry={geometry} material={sandMaterial} />
  );
}

