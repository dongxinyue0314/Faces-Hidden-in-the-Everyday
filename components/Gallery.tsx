import React, { useRef, useEffect } from 'react';
import { GalleryImage } from '../types';

interface GalleryProps {
  images: GalleryImage[];
  onSelect: (image: GalleryImage) => void;
}

export const Gallery: React.FC<GalleryProps> = ({ images, onSelect }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isPaused = useRef(false);

  // Auto-scroll logic
  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;

    let animationFrameId: number;
    let scrollPos = scrollContainer.scrollTop;
    const speed = 0.5; // Decreased speed for slower flow

    const animate = () => {
      if (!isPaused.current) {
        scrollPos += speed;
        // Reset when we've scrolled past the first set (assuming double rendering for loop)
        if (scrollContainer.scrollHeight && scrollPos >= scrollContainer.scrollHeight / 2) {
          scrollPos = 0;
        }
        scrollContainer.scrollTop = scrollPos;
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [images]);

  // We duplicate images to create a seamless loop effect
  const displayImages = images.length > 0 ? [...images, ...images] : [];

  return (
    <div className="relative w-full h-full overflow-hidden bg-white">
      {/* Scroll Container */}
      <div 
        ref={scrollRef}
        className="w-full h-full overflow-y-hidden grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-12 p-12"
      >
        {images.length === 0 ? (
          // Placeholder boxes when empty
          Array.from({ length: 8 }).map((_, i) => (
            <div 
              key={`placeholder-${i}`}
              className="relative aspect-square border border-gray-100 flex items-center justify-center animate-pulse"
            >
              <div className="w-4 h-4 rounded-full bg-gray-50" />
            </div>
          ))
        ) : (
          displayImages.map((img, index) => (
            <div 
              key={`${img.id}-${index}`}
              className="relative aspect-square cursor-pointer group"
              onClick={() => onSelect(img)}
              onMouseEnter={() => { isPaused.current = true; }}
              onMouseLeave={() => { isPaused.current = false; }}
              style={{
                animationDelay: `${(index % 5) * 0.5}s` // Staggered float start
              }}
            >
              <div className="w-full h-full transition-transform duration-700 ease-out transform group-hover:scale-105 animate-float">
                <img 
                  src={img.url} 
                  alt="Hidden Face Object" 
                  className="w-full h-full object-cover grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700"
                />
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* Overlay Gradient for seamless fade effect at top/bottom (optional but nice) */}
      <div className="pointer-events-none absolute top-0 left-0 w-full h-20 bg-gradient-to-b from-white to-transparent z-10" />
      <div className="pointer-events-none absolute bottom-0 left-0 w-full h-20 bg-gradient-to-t from-white to-transparent z-10" />
    </div>
  );
};