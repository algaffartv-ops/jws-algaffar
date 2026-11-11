import React, { memo } from 'react';
import { usePlatform } from '../../hooks/usePlatform';

const AmbientAurora: React.FC = memo(() => {
  const { isAndroid } = usePlatform();
  // Optimization: Disable for Android TV / Performance Mode
  const isLowEnd = isAndroid || (typeof document !== 'undefined' && document.body.classList.contains('performance-mode'));
  
  if (isLowEnd) return null;

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden scale-110">
      {/* Primary Glow */}
      <div 
        className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full opacity-30 animate-aurora mix-blend-screen"
        style={{ 
          background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 70%)',
          filter: 'blur(100px)',
          willChange: 'transform, opacity'
        }}
      />
      
      {/* Secondary Glow */}
      <div 
        className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full opacity-20 animate-aurora mix-blend-screen"
        style={{ 
          background: 'radial-gradient(circle, var(--color-accent-shadow) 0%, transparent 70%)',
          filter: 'blur(120px)',
          animationDelay: '15s',
          animationDirection: 'reverse',
          willChange: 'transform, opacity'
        }}
      />

      {/* Tertiary Subtle Glow */}
      <div 
        className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full opacity-10 animate-aurora mix-blend-overlay"
        style={{ 
          background: 'radial-gradient(circle, white 0%, transparent 70%)',
          filter: 'blur(150px)',
          animationDelay: '7s',
          willChange: 'transform, opacity'
        }}
      />
    </div>
  );
});

AmbientAurora.displayName = 'AmbientAurora';

export default AmbientAurora;
