import React, { useState, useEffect, useMemo } from 'react';

export default function LoadingScreen() {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState('loading'); // 'loading' | 'wind' | 'done'
  const [mounted, setMounted] = useState(false);

  // Random particle data — only computed on client
  const particles = useMemo(() => {
    if (typeof window === 'undefined') return [];
    return Array.from({ length: 30 }).map(() => ({
      w: Math.random() * 3 + 1,
      h: Math.random() * 3 + 1,
      left: Math.random() * 100,
      top: Math.random() * 100,
      dur: 3 + Math.random() * 4,
      delay: Math.random() * 3,
    }));
  }, []);

  // Wind transition sand streaks — only computed on client
  const windStreaks = useMemo(() => {
    if (typeof window === 'undefined') return [];
    return Array.from({ length: 40 }).map(() => ({
      top: Math.random() * 100,
      height: Math.random() * 3 + 0.5,
      delay: Math.random() * 0.6,
      dur: 0.8 + Math.random() * 0.6,
      opacity: 0.3 + Math.random() * 0.7,
    }));
  }, []);

  useEffect(() => {
    setMounted(true);

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          // Trigger wind transition after a short pause
          setTimeout(() => setPhase('wind'), 500);
          // Remove everything after wind completes
          setTimeout(() => setPhase('done'), 3000);
          return 100;
        }
        const increment = prev < 70 ? Math.random() * 8 + 2 : Math.random() * 3 + 0.5;
        return Math.min(prev + increment, 100);
      });
    }, 120);

    return () => clearInterval(interval);
  }, []);

  if (phase === 'done') return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 9999,
      pointerEvents: phase === 'wind' ? 'none' : 'all',
    }}>
      {/* === LOADING SCREEN (fades during wind phase) === */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #1a0f05 0%, #2d1a0a 40%, #4a2a10 100%)',
        transition: 'opacity 0.8s ease-out',
        opacity: phase === 'wind' ? 0 : 1,
      }}>
        {/* Background particles */}
        {mounted && (
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0.3 }}>
            {particles.map((p, i) => (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  width: `${p.w}px`,
                  height: `${p.h}px`,
                  borderRadius: '50%',
                  backgroundColor: '#c4883a',
                  left: `${p.left}%`,
                  top: `${p.top}%`,
                  animation: `floatParticle ${p.dur}s linear infinite`,
                  animationDelay: `${p.delay}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Title */}
        <div style={{ marginBottom: '60px', textAlign: 'center' }}>
          <div style={{
            fontSize: '14px',
            letterSpacing: '6px',
            textTransform: 'uppercase',
            color: '#c4883a',
            marginBottom: '12px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 300,
          }}>
            Land Survey Platform
          </div>
          <div style={{
            fontSize: '42px',
            fontWeight: 200,
            color: '#f0e0c8',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            letterSpacing: '3px',
          }}>
            TERRAIN ENGINE
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ width: '320px' }}>
          <div style={{
            width: '100%',
            height: '2px',
            backgroundColor: 'rgba(196, 136, 58, 0.15)',
            borderRadius: '1px',
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #8b5e2a, #c4883a, #e8b960)',
              borderRadius: '1px',
              transition: 'width 0.3s ease-out',
              boxShadow: '0 0 12px rgba(196, 136, 58, 0.5)',
            }} />
          </div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '16px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '11px',
            letterSpacing: '3px',
            textTransform: 'uppercase',
          }}>
            <span style={{ color: 'rgba(196, 136, 58, 0.6)' }}>
              {progress < 30 ? 'Generating Terrain' : progress < 60 ? 'Loading Environment' : progress < 90 ? 'Placing Objects' : 'Ready'}
            </span>
            <span style={{ color: 'rgba(240, 224, 200, 0.5)' }}>
              {Math.round(progress)}%
            </span>
          </div>
        </div>
      </div>

      {/* === WIND / SANDSTORM TRANSITION === */}
      {phase === 'wind' && mounted && (
        <div style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          animation: 'windFadeOut 2.2s ease-in forwards',
          animationDelay: '0.3s',
        }}>
          {/* Sandy haze overlay that fades */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(74,42,16,0.9) 0%, rgba(196,136,58,0.6) 40%, rgba(196,136,58,0.3) 70%, transparent 100%)',
            animation: 'windSweep 2s ease-out forwards',
          }} />

          {/* Horizontal sand streaks blowing across */}
          {windStreaks.map((s, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: `${s.top}%`,
                left: '-10%',
                width: '120%',
                height: `${s.height}px`,
                background: `linear-gradient(90deg, transparent 0%, rgba(196,136,58,${s.opacity}) 30%, rgba(228,185,96,${s.opacity * 0.8}) 60%, transparent 100%)`,
                animation: `sandStreak ${s.dur}s ease-out forwards`,
                animationDelay: `${s.delay}s`,
                filter: 'blur(1px)',
              }}
            />
          ))}

          {/* Larger dust clouds */}
          <div style={{
            position: 'absolute',
            top: '20%',
            left: '-30%',
            width: '160%',
            height: '60%',
            background: 'radial-gradient(ellipse, rgba(196,136,58,0.3) 0%, transparent 70%)',
            animation: 'dustCloud 2s ease-out forwards',
            filter: 'blur(40px)',
          }} />
        </div>
      )}

      <style>{`
        @keyframes floatParticle {
          0% { transform: translateY(0); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(-100vh); opacity: 0; }
        }
        @keyframes windSweep {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0%); opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        @keyframes sandStreak {
          0% { transform: translateX(-100%); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        @keyframes dustCloud {
          0% { transform: translateX(-60%); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: translateX(80%); opacity: 0; }
        }
        @keyframes windFadeOut {
          0% { opacity: 1; }
          70% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
