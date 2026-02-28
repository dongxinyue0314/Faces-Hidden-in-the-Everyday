import React, { useEffect, useRef, useState } from 'react';
import { GalleryImage, NEON_COLORS } from '../types';

interface DrawingOverlayProps {
  image: GalleryImage;
  onBack: () => void;
  onSave: (drawingDataUrl: string) => void;
  historyImages: string[];
}

type ToolType = 'brush' | 'spray' | 'triangle' | 'circle' | 'square';

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({ image, onBack, onSave, historyImages }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5InstanceRef = useRef<any>(null);
  
  // State
  const [activeColor, setActiveColor] = useState(NEON_COLORS[0]);
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [isReady, setIsReady] = useState(false);

  // Initialize P5
  useEffect(() => {
    if (!containerRef.current || !window.p5) return;

    if (p5InstanceRef.current) {
      p5InstanceRef.current.remove();
    }

    const sketch = (p: any) => {
      let bgImage: any;
      let drawingLayer: any; // Transparent layer for permanent strokes
      let startX = 0;
      let startY = 0;
      let isDrawingShape = false;

      // Access current state via refs/properties attached to p instance 
      // to avoid closure staleness in p5 loops
      p.activeTool = 'brush';
      p.activeColor = NEON_COLORS[0];

      p.preload = () => {
        bgImage = p.loadImage(image.url, () => {
          // Success
        }, (err: any) => {
          console.error("Failed to load image", err);
        });
      };

      p.setup = () => {
        const containerW = containerRef.current?.clientWidth || 600;
        const size = containerW; 

        p.createCanvas(size, size);
        p.pixelDensity(1); 
        
        // Create the persistent drawing layer
        drawingLayer = p.createGraphics(size, size);
        drawingLayer.clear();
        
        setIsReady(true);
      };

      // Helper: Draw the Background Image properly fitted
      const drawBackground = () => {
        if (bgImage) {
           const size = p.width;
           const imgAspect = bgImage.width / bgImage.height;
           let drawW, drawH, offsetX, offsetY;
           
           if (imgAspect > 1) {
             drawH = size;
             drawW = size * imgAspect;
             offsetX = -(drawW - size) / 2;
             offsetY = 0;
           } else {
             drawW = size;
             drawH = size / imgAspect;
             offsetX = 0;
             offsetY = -(drawH - size) / 2;
           }
           
           p.image(bgImage, offsetX, offsetY, drawW, drawH);
           
           // Slight overlay to make neon pop
           p.noStroke();
           p.fill(255, 100); 
           p.rect(0, 0, size, size);
        } else {
          p.background(245);
        }
      };

      // Main Render Loop
      p.draw = () => {
        // 1. Draw Background
        drawBackground();

        // 2. Continuous Tools (Brush / Spray) Logic
        if (p.mouseIsPressed && !isDrawingShape) {
          const col = p.activeColor;
          
          if (p.activeTool === 'brush') {
            drawingLayer.stroke(col);
            drawingLayer.strokeWeight(3);
            drawingLayer.strokeCap(p.ROUND);
            drawingLayer.noFill();
            // Glow effect
            drawingLayer.drawingContext.shadowBlur = 15;
            drawingLayer.drawingContext.shadowColor = col;
            drawingLayer.line(p.pmouseX, p.pmouseY, p.mouseX, p.mouseY);
            drawingLayer.drawingContext.shadowBlur = 0;
          } 
          else if (p.activeTool === 'spray') {
            drawingLayer.stroke(col);
            drawingLayer.strokeWeight(2);
            drawingLayer.drawingContext.shadowBlur = 5;
            drawingLayer.drawingContext.shadowColor = col;
            
            // Generate random dots
            const density = 5;
            const radius = 20;
            for(let i=0; i<density; i++) {
              const angle = p.random(p.TWO_PI);
              const r = p.random(radius);
              const offsetX = r * p.cos(angle);
              const offsetY = r * p.sin(angle);
              drawingLayer.point(p.mouseX + offsetX, p.mouseY + offsetY);
            }
            drawingLayer.drawingContext.shadowBlur = 0;
          }
        }

        // 3. Draw Persistent Layer
        p.image(drawingLayer, 0, 0);

        // 4. Shape Preview (Drag Interaction)
        // This draws on top of everything but is cleared next frame (by drawBackground)
        if (isDrawingShape && p.mouseIsPressed) {
          const col = p.activeColor;
          p.stroke(col);
          p.strokeWeight(3);
          p.noFill();
          p.drawingContext.shadowBlur = 15;
          p.drawingContext.shadowColor = col;

          const w = p.mouseX - startX;
          const h = p.mouseY - startY;

          if (p.activeTool === 'square') {
            p.rect(startX, startY, w, h);
          } else if (p.activeTool === 'circle') {
            // Draw ellipse based on bounds
            p.ellipseMode(p.CORNER);
            p.ellipse(startX, startY, w, h);
          } else if (p.activeTool === 'triangle') {
            // Simple triangle logic: Start point is top center, mouse is bottom right
            // Or: Start is bounding box top-left, mouse is bottom-right
            const x1 = startX + w / 2;
            const y1 = startY;
            const x2 = startX;
            const y2 = startY + h;
            const x3 = startX + w;
            const y3 = startY + h;
            p.triangle(x1, y1, x2, y2, x3, y3);
          }
          
          p.drawingContext.shadowBlur = 0;
        }
      };

      p.mousePressed = () => {
        // Check if mouse is inside canvas
        if (p.mouseX < 0 || p.mouseX > p.width || p.mouseY < 0 || p.mouseY > p.height) return;

        const t = p.activeTool;
        if (t === 'square' || t === 'circle' || t === 'triangle') {
          isDrawingShape = true;
          startX = p.mouseX;
          startY = p.mouseY;
        } else {
          isDrawingShape = false;
        }
      };

      p.mouseReleased = () => {
        if (isDrawingShape) {
          // Commit shape to drawingLayer
          const t = p.activeTool;
          const col = p.activeColor;
          const w = p.mouseX - startX;
          const h = p.mouseY - startY;

          drawingLayer.stroke(col);
          drawingLayer.strokeWeight(3);
          drawingLayer.noFill();
          drawingLayer.drawingContext.shadowBlur = 15;
          drawingLayer.drawingContext.shadowColor = col;

          if (t === 'square') {
            drawingLayer.rect(startX, startY, w, h);
          } else if (t === 'circle') {
            drawingLayer.ellipseMode(p.CORNER);
            drawingLayer.ellipse(startX, startY, w, h);
          } else if (t === 'triangle') {
            const x1 = startX + w / 2;
            const y1 = startY;
            const x2 = startX;
            const y2 = startY + h;
            const x3 = startX + w;
            const y3 = startY + h;
            drawingLayer.triangle(x1, y1, x2, y2, x3, y3);
          }

          drawingLayer.drawingContext.shadowBlur = 0;
          isDrawingShape = false;
        }
      };

      p.myCustomClear = () => {
        drawingLayer.clear();
      };

      p.myCustomSave = () => {
        return p.canvas.toDataURL('image/png');
      };
    };

    p5InstanceRef.current = new window.p5(sketch, containerRef.current);

    return () => {
      if (p5InstanceRef.current) {
        p5InstanceRef.current.remove();
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image.id]); 

  // Sync React State to P5 Instance
  useEffect(() => {
    if (p5InstanceRef.current) {
        p5InstanceRef.current.activeColor = activeColor;
        p5InstanceRef.current.activeTool = activeTool;
    }
  }, [activeColor, activeTool]);

  const handleClear = () => {
    if (p5InstanceRef.current) {
      p5InstanceRef.current.myCustomClear();
    }
  };

  const handleSubmit = () => {
    if (p5InstanceRef.current) {
      const dataUrl = p5InstanceRef.current.myCustomSave();
      onSave(dataUrl);
      handleClear();
    }
  };

  // Helper to render icons
  const renderIcon = (type: ToolType) => {
    const commonProps = {
      width: "20",
      height: "20",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
    };

    switch (type) {
      case 'brush':
        return (
          <svg {...commonProps}>
            <path d="M4 18c2-5 7-2 10-6s6-8 7-9" />
          </svg>
        );
      case 'spray':
        return (
          <svg {...commonProps}>
             <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>
             <circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none"/>
             <circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none"/>
             <circle cx="16" cy="8" r="1.5" fill="currentColor" stroke="none"/>
             <circle cx="8" cy="16" r="1.5" fill="currentColor" stroke="none"/>
          </svg>
        );
      case 'triangle':
        return (
          <svg {...commonProps}>
            <path d="M12 4L4 20h16L12 4z" />
          </svg>
        );
      case 'circle':
        return (
          <svg {...commonProps}>
            <circle cx="12" cy="12" r="9" />
          </svg>
        );
      case 'square':
        return (
          <svg {...commonProps}>
            <rect x="4" y="4" width="16" height="16" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white animate-fade-in overflow-y-auto">
      <div className="min-h-screen flex flex-col items-center py-12 px-4">
        
        {/* Main Canvas Area */}
        <div 
          ref={containerRef} 
          className={`w-full max-w-2xl aspect-square shadow-sm transition-opacity duration-1000 ${isReady ? 'opacity-100' : 'opacity-0'} bg-gray-50`}
        ></div>

        {/* Toolbar Container */}
        <div className="flex flex-col gap-6 mt-12 mb-8 items-center w-full max-w-lg">
          
          {/* Row 1: Colors */}
          <div className="flex gap-4">
            {NEON_COLORS.map(color => (
              <button
                key={color}
                onClick={() => setActiveColor(color)}
                className={`w-8 h-8 rounded-full transition-transform duration-300 hover:scale-110 ${activeColor === color ? 'scale-125 ring-2 ring-gray-200' : ''}`}
                style={{ backgroundColor: color, boxShadow: `0 0 15px ${color}60` }}
              />
            ))}
          </div>

          {/* Row 2: Tools (Icons) */}
          <div className="flex gap-4 flex-wrap justify-center">
            {['brush', 'spray', 'triangle', 'circle', 'square'].map((toolId) => (
              <button
                key={toolId}
                onClick={() => setActiveTool(toolId as ToolType)}
                className={`w-10 h-10 flex items-center justify-center rounded transition-all duration-300 border ${
                  activeTool === toolId 
                    ? 'bg-gray-900 text-white border-gray-900 shadow-md' 
                    : 'bg-white text-gray-400 border-gray-200 hover:border-gray-400 hover:text-gray-600'
                }`}
                title={toolId.toUpperCase()}
              >
                {renderIcon(toolId as ToolType)}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-16 text-sm tracking-[0.25em] font-medium text-gray-800 mb-16">
          <button onClick={onBack} className="hover:text-gray-400 transition-colors uppercase py-2">[ Back ]</button>
          <button onClick={handleClear} className="hover:text-gray-400 transition-colors uppercase py-2">[ Clear ]</button>
          <button onClick={handleSubmit} className="hover:text-green-500 transition-colors uppercase py-2">[ Submit ]</button>
        </div>

        {/* History Section */}
        {historyImages.length > 0 && (
          <div className="w-full max-w-5xl mt-8">
            <div className="flex items-center gap-4 mb-12">
               <div className="h-px bg-gray-100 flex-grow"></div>
               <span className="text-[10px] uppercase tracking-[0.3em] text-gray-400">Collection</span>
               <div className="h-px bg-gray-100 flex-grow"></div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
               {historyImages.map((src, i) => (
                 <div key={i} className="aspect-square relative group bg-gray-50">
                    <img 
                      src={src} 
                      alt={`Sketch ${i}`} 
                      className="w-full h-full object-cover grayscale-[0.2] hover:grayscale-0 transition-all duration-500" 
                    />
                 </div>
               ))}
            </div>
            <div className="h-24"></div>
          </div>
        )}

      </div>
    </div>
  );
};