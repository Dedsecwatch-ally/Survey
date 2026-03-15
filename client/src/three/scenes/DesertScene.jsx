import React from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import Terrain from '../components/Terrain';
import Camel from '../components/Camel';
import WalkingPerson from '../components/WalkingPerson';
import SandWind from '../components/SandWind';
import SurveyCamp from '../components/SurveyCamp';
import CameraRig from '../components/CameraRig';
import Eagle from '../components/Eagle';
import Mountains from '../components/Mountains';
import DesertEnvironment from '../components/DesertEnvironment';
import CinematicSky from '../components/CinematicSky';
import HeatHaze from '../components/HeatHaze';



export default function DesertScene() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#1a0f00' }}>
      <Canvas
        shadows
        camera={{ position: [0, 15, 40], fov: 50, near: 0.1, far: 500 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.85,
        }}
      >
        {/* Scene background — natural sky horizon color */}
        <color attach="background" args={['#b8cce0']} />

        {/* Atmospheric Fog — warm hazy horizon blending sky into land */}
        <fog attach="fog" args={['#d4c0a0', 60, 250]} />

        {/* === CINEMATIC SKY === */}
        {/* Atmospheric scattering dome + sun glare + volumetric clouds */}
        <CinematicSky sunPosition={[120, 15, -90]} />

        {/* === HDRI ENVIRONMENT LIGHTING === */}
        {/* Procedural desert cubemap for realistic ambient light bounce */}
        {/* Illuminates PBR materials from all directions: sky, sand, horizon */}
        <DesertEnvironment intensity={0.5} />

        {/* === LIGHTING === */}
        {/* Soft warm ambient — fills shadows naturally */}
        <ambientLight intensity={0.3} color="#f0dcc0" />

        {/* Hemisphere: blue sky bounce from above, warm sand bounce from below */}
        <hemisphereLight skyColor="#8ab4d4" groundColor="#c4883a" intensity={0.35} />

        {/* Main Sun — low late afternoon angle for LONG shadows */}
        <directionalLight
          castShadow
          position={[120, 15, -90]}
          intensity={2.2}
          color="#ffe8c0"
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={0.5}
          shadow-camera-far={400}
          shadow-camera-left={-120}
          shadow-camera-right={120}
          shadow-camera-top={120}
          shadow-camera-bottom={-120}
          shadow-bias={-0.0003}
        />

        {/* Subtle warm backfill — simulates light scattering through haze */}
        <directionalLight position={[-80, 10, 60]} intensity={0.15} color="#e8c490" />

        {/* === TERRAIN === */}
        <Terrain width={400} depth={400} segments={300} />

        {/* === BACKGROUND MOUNTAINS === */}
        <Mountains distance={130} width={500} height={40} />


        {/* === CARAVAN: Camels + People === */}
        <Camel position={[8, 2.2, -8]} scale={1.2} speed={0.5} direction={[0.8, 0, 0.3]} />
        <Camel position={[5, 2.2, -10]} scale={1.1} speed={0.5} direction={[0.8, 0, 0.3]} />
        <Camel position={[2, 2.2, -12]} scale={1.0} speed={0.5} direction={[0.8, 0, 0.3]} />
        <Camel position={[-1, 2.2, -14]} scale={1.15} speed={0.5} direction={[0.8, 0, 0.3]} />

        <WalkingPerson position={[10, 2.2, -7]} scale={1.0} speed={0.5} direction={[0.8, 0, 0.3]} />
        <WalkingPerson position={[7, 2.2, -9]} scale={0.95} speed={0.5} direction={[0.8, 0, 0.3]} />
        <WalkingPerson position={[4, 2.2, -11]} scale={1.0} speed={0.5} direction={[0.8, 0, 0.3]} />
        <WalkingPerson position={[0, 2.2, -13]} scale={0.9} speed={0.5} direction={[0.8, 0, 0.3]} />
        <WalkingPerson position={[-3, 2.2, -15]} scale={1.05} speed={0.5} direction={[0.8, 0, 0.3]} />

        {/* Distant lone camel */}
        <Camel position={[-30, 2.2, 20]} scale={0.9} speed={0.3} direction={[1, 0, -0.2]} />

        {/* === SAND WIND SIMULATION === */}
        <SandWind />

        {/* === HEAT DISTORTION HAZE === */}
        <HeatHaze width={350} height={18} distance={90} />

        {/* === SURVEY CAMP === */}
        <SurveyCamp position={[25, 2.2, 15]} scale={1.2} />


        {/* === EAGLE === */}
        <Eagle position={[0, 55, -20]} radius={60} speed={0.35} />

        {/* === CAMERA RIG (cinematic intro + orbit controls) === */}
        <CameraRig />
      </Canvas>
    </div>
  );
}
