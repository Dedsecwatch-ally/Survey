import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// A simple procedural camel made out of primitive shapes.
// 'position' is initial position.
export default function Camel({ position = [0, 0, 0], scale = 1, speed = 0.5, direction = [1, 0, 0] }) {
  const groupRef = useRef();
  const legsRef = useRef([]);

  // Store initial animation offset to desynchronize multiple camels
  const animOffset = useMemo(() => Math.random() * Math.PI * 2, []);

  // Normalizing direction vector
  const dir = useMemo(() => {
    const v = new THREE.Vector3(...direction).normalize();
    return v;
  }, [direction]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Movement logic
    groupRef.current.position.addScaledVector(dir, speed * delta);

    // Make camel face the direction it is moving
    const lookAtPos = groupRef.current.position.clone().add(dir);
    groupRef.current.lookAt(lookAtPos);

    // Simple bobbing and leg animation
    const time = state.clock.getElapsedTime() * 4 + animOffset;
    
    // Body bobbing
    groupRef.current.position.y = position[1] + Math.sin(time * 2) * 0.05 * scale;

    // Leg swinging (front-left and back-right swing together, opposite for others)
    if (legsRef.current[0]) legsRef.current[0].rotation.x = Math.sin(time) * 0.5; // FL
    if (legsRef.current[1]) legsRef.current[1].rotation.x = -Math.sin(time) * 0.5; // FR
    if (legsRef.current[2]) legsRef.current[2].rotation.x = -Math.sin(time) * 0.5; // BL
    if (legsRef.current[3]) legsRef.current[3].rotation.x = Math.sin(time) * 0.5; // BR
  });

  // Reusable material instance
  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8c6239', roughness: 0.8 }), []);

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Body */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow material={bodyMaterial}>
        <boxGeometry args={[0.8, 0.6, 1.6]} />
      </mesh>

      {/* Hump */}
      <mesh position={[0, 1.6, -0.1]} castShadow receiveShadow material={bodyMaterial}>
        <sphereGeometry args={[0.4, 16, 16]} />
      </mesh>

      {/* Neck */}
      <mesh position={[0, 1.6, 0.9]} rotation={[0.5, 0, 0]} castShadow receiveShadow material={bodyMaterial}>
        <cylinderGeometry args={[0.15, 0.2, 0.8]} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 2.0, 1.2]} castShadow receiveShadow material={bodyMaterial}>
        <boxGeometry args={[0.3, 0.3, 0.6]} />
      </mesh>

      {/* Legs */}
      {[
        [0.3, 0.6, 0.6],  // Front Left
        [-0.3, 0.6, 0.6], // Front Right
        [0.3, 0.6, -0.6], // Back Left
        [-0.3, 0.6, -0.6] // Back Right
      ].map((pos, idx) => (
        <group key={idx} position={[pos[0], pos[1], pos[2]]} ref={el => legsRef.current[idx] = el}>
          {/* We translate the leg down inside its local group so it pivots from the top */}
          <mesh position={[0, -0.4, 0]} castShadow receiveShadow material={bodyMaterial}>
            <cylinderGeometry args={[0.08, 0.06, 0.8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
