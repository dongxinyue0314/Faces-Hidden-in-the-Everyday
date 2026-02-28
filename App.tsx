import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Gallery } from './components/Gallery';
import { DrawingOverlay } from './components/DrawingOverlay';
import { Screensaver } from './components/Screensaver';
import { INITIAL_GALLERY } from './constants';
import { GalleryImage } from './types';

// Helper: Convert file to Base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

function App() {
  // --- State ---
  // 'screensaver' = Group 1 (Video), 'interactive' = Group 2 (Gallery/Drawing)
  const [viewMode, setViewMode] = useState<'screensaver' | 'interactive'>('screensaver');
  
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(INITIAL_GALLERY);
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  
  // Screensaver Video State (Default local, changes on upload)
  const [screensaverVideo, setScreensaverVideo] = useState<string>('bg.mp4');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const idleTimerRef = useRef<number | null>(null);

  // --- Interaction Logic (Wake up & Sleep) ---
  const resetIdleTimer = useCallback(() => {
    // 1. Wake up logic: If currently in screensaver, switch to interactive
    setViewMode(prev => {
      if (prev === 'screensaver') return 'interactive';
      return prev;
    });

    // 2. Clear existing sleep timer
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
    }

    // 3. Set new 60-second sleep timer
    idleTimerRef.current = window.setTimeout(() => {
      // Go back to Screensaver (Group 1)
      setSelectedImage(null); // Optional: Close drawing if open
      setViewMode('screensaver');
    }, 60000); 
  }, []);

  // Attach Event Listeners
  useEffect(() => {
    // Listen for any movement or interaction
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'click'];
    const handler = () => resetIdleTimer();
    
    events.forEach(event => window.addEventListener(event, handler));

    return () => {
      events.forEach(event => window.removeEventListener(event, handler));
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [resetIdleTimer]);


  // --- Upload Logic (Gallery Images) ---
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files) as File[];
      const newImages: GalleryImage[] = [];

      for (const file of files) {
        try {
          const base64 = await fileToBase64(file);
          newImages.push({
            id: `upload-${Date.now()}-${Math.random()}`,
            url: base64
          });
        } catch (err) {
          console.error("Error processing file", err);
        }
      }

      setGalleryImages(prev => {
        const finalAndCleanList = [...newImages, ...prev];
        return finalAndCleanList;
      });
    }
  };

  // --- Upload Logic (Screensaver Video) ---
  const handleVideoClick = () => {
    videoInputRef.current?.click();
  }

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      // Create a temporary URL for the session
      const videoUrl = URL.createObjectURL(file);
      setScreensaverVideo(videoUrl);
    }
  };

  const handleSaveDrawing = (dataUrl: string) => {
    setHistory(prev => [dataUrl, ...prev]);
    // Note: We keep selectedImage active so user stays on drawing screen
  };

  return (
    <>
      {/* Group 1: Screensaver (Video) */}
      {viewMode === 'screensaver' && (
        <Screensaver videoSrc={screensaverVideo} />
      )}

      {/* Group 2: Interactive App */}
      <div 
        className={`transition-opacity duration-1000 ${viewMode === 'screensaver' ? 'opacity-0 pointer-events-none fixed inset-0' : 'opacity-100 relative'}`}
      >
        {selectedImage ? (
          <DrawingOverlay 
            image={selectedImage} 
            onBack={() => setSelectedImage(null)}
            onSave={handleSaveDrawing}
            historyImages={history}
          />
        ) : (
          <div className="min-h-screen flex flex-col bg-white">
            {/* Header */}
            <header className="relative flex justify-center items-center px-12 py-8 bg-white z-20">
              
              {/* Left: Upload Video */}
              <div className="absolute left-12 top-1/2 transform -translate-y-1/2 flex gap-4">
                 <button 
                  onClick={handleVideoClick}
                  className="text-sm tracking-[0.2em] uppercase opacity-0 hover:opacity-100 transition-opacity duration-500 hover:text-gray-500"
                >
                  [ Upload Video ]
                </button>
              </div>

              {/* Center: Title */}
              <h1 className="text-3xl tracking-widest font-serif italic text-gray-900">
                Faces Hidden in the Everyday
              </h1>
              
              {/* Right: Upload Image */}
              <div className="absolute right-12 top-1/2 transform -translate-y-1/2 flex gap-4">
                <button 
                  onClick={handleUploadClick}
                  className="text-sm tracking-[0.2em] uppercase opacity-0 hover:opacity-100 transition-opacity duration-500 hover:text-gray-500"
                >
                  [ Upload Image ]
                </button>
              </div>
              
              {/* Hidden Inputs */}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                multiple
                onChange={handleFileChange}
              />
              <input 
                type="file" 
                ref={videoInputRef} 
                className="hidden" 
                accept="video/mp4,video/webm" 
                onChange={handleVideoFileChange}
              />
            </header>

            <main className="flex-grow overflow-hidden relative h-[calc(100vh-100px)]">
              <Gallery 
                images={galleryImages} 
                onSelect={setSelectedImage} 
              />
            </main>
          </div>
        )}
      </div>
    </>
  );
}

export default App;