export interface GalleryImage {
  id: string;
  url: string;
}

export interface DrawingHistoryItem {
  id: string;
  originalImageId: string;
  drawingUrl: string; // The combined image or just the drawing layer
  timestamp: number;
}

export const NEON_COLORS = [
  '#FF073A', // Red
  '#FF8C00', // Orange
  '#CCFF00', // Yellow
  '#9D00FF', // Purple
  '#39FF14', // Green
  '#00FFFF', // Blue
];

// Extend window to include p5 types if needed for global access, 
// though we will try to use it via the window object directly.
declare global {
  interface Window {
    p5: any;
  }
}