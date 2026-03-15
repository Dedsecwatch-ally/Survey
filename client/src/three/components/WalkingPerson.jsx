import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// A simple procedural walking person made from primitive shapes
export default function WalkingPerson({ position = [0, 0, 0], scale = 1, speed = 0.4, direction = [1, 0, 0] }) {
  const groupRef = useRef();
  const limbsRef = useRef([]);

  const animOffset = useMemo(() => Math.random() * Math.PI * 2, []);

  const dir = useMemo(() => {
    return new THREE.Vector3(...direction).normalize();
  }, [direction]);

  const skinMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8B7355', roughness: 0.9 }), []);
  const clothMat = useMemo(() => {
    const colors = ['#f5f0e8', '#d4c5a9', '#b8a88a', '#e8dcc8'];
    return new THREE.MeshStandardMaterial({ 
      color: colors[Math.floor(Math.random() * colors.length)], 
      roughness: 0.95 
    });
  }, []);
  const headWrapMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f0ebe0', roughness: 0.9 }), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Walk forward
    groupRef.current.position.addScaledVector(dir, speed * delta);

    // Face direction
    const lookAt = groupRef.current.position.clone().add(dir);
    groupRef.current.lookAt(lookAt);

    const time = state.clock.elapsedTime * 3 + animOffset;

    // Body sway
    groupRef.current.position.y = position[1] + Math.sin(time * 2) * 0.02 * scale;

    // Leg swing
    if (limbsRef.current[0]) limbsRef.current[0].rotation.x = Math.sin(time) * 0.6;
    if (limbsRef.current[1]) limbsRef.current[1].rotation.x = -Math.sin(time) * 0.6;
    // Arm swing (opposite to legs)
    if (limbsRef.current[2]) limbsRef.current[2].rotation.x = -Math.sin(time) * 0.4;
    if (limbsRef.current[3]) limbsRef.current[3].rotation.x = Math.sin(time) * 0.4;
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Head with wrap */}
      <mesh position={[0, 1.65, 0]} castShadow material={skinMat}>
        <sphereGeometry args={[0.12, 8, 8]} />
      </mesh>
      <mesh position={[0, 1.72, 0]} castShadow material={headWrapMat}>
        <sphereGeometry args={[0.14, 8, 8]} />
      </mesh>

      {/* Torso / Robe */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow material={clothMat}>
        <cylinderGeometry args={[0.12, 0.18, 0.7, 8]} />
      </mesh>

      {/* Left Leg */}
      <group position={[0.06, 0.75, 0]} ref={el => limbsRef.current[0] = el}>
        <mesh position={[0, -0.25, 0]} castShadow material={clothMat}>
          <cylinderGeometry args={[0.05, 0.04, 0.5, 6]} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[-0.06, 0.75, 0]} ref={el => limbsRef.current[1] = el}>
        <mesh position={[0, -0.25, 0]} castShadow material={clothMat}>
          <cylinderGeometry args={[0.05, 0.04, 0.5, 6]} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group position={[0.18, 1.35, 0]} ref={el => limbsRef.current[2] = el}>
        <mesh position={[0, -0.2, 0]} castShadow material={clothMat}>
          <cylinderGeometry args={[0.04, 0.03, 0.4, 6]} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[-0.18, 1.35, 0]} ref={el => limbsRef.current[3] = el}>
        <mesh position={[0, -0.2, 0]} castShadow material={clothMat}>
          <cylinderGeometry args={[0.04, 0.03, 0.4, 6]} />
        </mesh>
      </group>
    </group>
  );
}
