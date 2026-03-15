import React, { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';

export default function CameraRig() {
  const { camera } = useThree();
  const controlsRef = useRef();

  // Proxy LookAt target for smooth camera tracking during intro
  const lookAtProxy = useRef(new THREE.Vector3(0, 5, 0)).current;

  useEffect(() => {
    // Start: High wide aerial shot looking down at the dunes (like the reference image)
    camera.position.set(-40, 60, 80);
    lookAtProxy.set(5, 5, -10);

    // Disable controls during cinematic intro
    if (controlsRef.current) {
      controlsRef.current.enabled = false;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        if (controlsRef.current) {
          controlsRef.current.enabled = true;
          controlsRef.current.target.copy(lookAtProxy);
        }
      }
    });

    // Phase 1: Slow majestic aerial sweep over the dunes (0-9s)
    tl.to(camera.position, {
      x: 0,
      y: 35,
      z: 50,
      duration: 9,
      ease: 'sine.inOut',
    }, 0);

    tl.to(lookAtProxy, {
      x: 5,
      y: 6,
      z: -8,
      duration: 9,
      ease: 'sine.inOut',
    }, 0);

    // Phase 2: Gently descend towards the caravan (9-18s)
    tl.to(camera.position, {
      x: 15,
      y: 12,
      z: 20,
      duration: 9,
      ease: 'sine.inOut',
    }, 9);

    tl.to(lookAtProxy, {
      x: 5,
      y: 6,
      z: -10,
      duration: 9,
      ease: 'sine.inOut',
    }, 9);

    return () => {
      tl.kill();
    };
  }, [camera, lookAtProxy]);

  useFrame(() => {
    if (controlsRef.current && !controlsRef.current.enabled) {
      camera.lookAt(lookAtProxy);
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={true}
      enableZoom={true}
      enableRotate={true}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minDistance={5}
      maxDistance={200}
    />
  );
}
