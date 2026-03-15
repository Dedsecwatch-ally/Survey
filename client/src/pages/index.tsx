import React from 'react';
import dynamic from 'next/dynamic';
import ErrorBoundary from '../components/ErrorBoundary';
import LoadingScreen from '../components/LoadingScreen';

const DesertScene = dynamic(() => import('../three/scenes/DesertScene'), {
  ssr: false,
  loading: () => null, // LoadingScreen handles the visual loading state
});

export default function Home() {
  return (
    <main style={{ margin: 0, padding: 0, overflow: 'hidden' }}>
      <LoadingScreen />
      <ErrorBoundary>
        <DesertScene />
      </ErrorBoundary>
    </main>
  );
}
