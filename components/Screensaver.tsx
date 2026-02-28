import React from 'react';

interface ScreensaverProps {
  videoSrc: string;
}

export const Screensaver: React.FC<ScreensaverProps> = ({ videoSrc }) => {
  return (
    <div className="fixed inset-0 z-[100] bg-black overflow-hidden group">
      {/* 
        Video: Full screen background 
        object-cover ensures it fills the screen without black bars
      */}
      <video
        key={videoSrc} // Key forces re-render when source changes
        id="mainVideo"
        src={videoSrc}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Overlay Text */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20">
        <h1 className="text-white/90 font-serif text-3xl italic tracking-widest animate-pulse drop-shadow-md">
          Move mouse to Start
        </h1>
      </div>
    </div>
  );
};