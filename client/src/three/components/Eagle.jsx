import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Eagle({ position = [0, 80, 0], radius = 60, speed = 0.5 }) {
  const groupRef = useRef();
  const wingsRef = useRef([]);

  // Time offset to separate flying animation from world time
  const animOffset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    const t = state.clock.elapsedTime * speed;
    
    // Fly in a large circle
    groupRef.current.position.x = position[0] + Math.cos(t) * radius;
    groupRef.current.position.z = position[2] + Math.sin(t) * radius;
    // Slight bobbing in the air
    groupRef.current.position.y = position[1] + Math.sin(t * 3) * 2;

    // Look forward along the tangent of the circle
    const tangentX = position[0] + Math.cos(t + 0.1) * radius;
    const tangentZ = position[2] + Math.sin(t + 0.1) * radius;
    const tangentY = position[1] + Math.sin((t + 0.1) * 3) * 2;
    groupRef.current.lookAt(new THREE.Vector3(tangentX, tangentY, tangentZ));

    // Flap wings (flap fast occasionally, then glide)
    // Sin wave mod math to simulate flapping vs gliding
    const flapTime = (state.clock.elapsedTime * 6 + animOffset) % 10;
    if (flapTime < 2) {
        const flapAngle = Math.sin(flapTime * Math.PI * 4) * 0.5;
        if (wingsRef.current[0]) wingsRef.current[0].rotation.z = flapAngle;
        if (wingsRef.current[1]) wingsRef.current[1].rotation.z = -flapAngle;
    } else {
        // Gliding
        if (wingsRef.current[0]) wingsRef.current[0].rotation.z = 0.1;
        if (wingsRef.current[1]) wingsRef.current[1].rotation.z = -0.1;
    }
  });

  // Very simplistic bird shape using BoxGeometry and ConeGeometry 
  // scaled heavily to look like a silhouette high in the sky
  const featherMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1a1a1a', fog: false }), []);

  return (
    <group ref={groupRef} position={position} scale={2}>
      {/* Body */}
      <mesh>
        <coneGeometry args={[0.2, 1, 4]} />
        <meshBasicMaterial color="#1a1a1a" fog={false} />
      </mesh>
      {/* Left Wing */}
      <group position={[0.2, 0, 0]} ref={el => wingsRef.current[0] = el}>
          <mesh position={[1, 0, -0.2]} rotation={[0, -0.2, 0]} material={featherMat}>
              <boxGeometry args={[2, 0.05, 0.6]} />
          </mesh>
      </group>
      {/* Right Wing */}
      <group position={[-0.2, 0, 0]} ref={el => wingsRef.current[1] = el}>
          <mesh position={[-1, 0, -0.2]} rotation={[0, 0.2, 0]} material={featherMat}>
              <boxGeometry args={[2, 0.05, 0.6]} />
          </mesh>
      </group>
    </group>
  );
}
