import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { RotateCw, MoveHorizontal } from 'lucide-react';
import { cn } from '../lib/utils';

interface VirtualSpinViewerProps {
  images: string[];
  className?: string;
}

export const VirtualSpinViewer: React.FC<VirtualSpinViewerProps> = ({ images, className }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startX.current = e.clientX;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const diff = e.clientX - startX.current;
    const sensitivity = 5; // Pixels per frame change
    
    if (Math.abs(diff) > sensitivity) {
      const direction = diff > 0 ? -1 : 1;
      const steps = Math.floor(Math.abs(diff) / sensitivity);
      setCurrentIndex((prev) => (prev + (direction * steps) + images.length) % images.length);
      startX.current = e.clientX;
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    startX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !containerRef.current) return;
    
    const diff = e.touches[0].clientX - startX.current;
    const sensitivity = 5; // Pixels per frame change
    
    if (Math.abs(diff) > sensitivity) {
      const direction = diff > 0 ? -1 : 1;
      const steps = Math.floor(Math.abs(diff) / sensitivity);
      setCurrentIndex((prev) => (prev + (direction * steps) + images.length) % images.length);
      startX.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Preload images
  useEffect(() => {
    images.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [images]);

  if (!images || images.length === 0) {
    return (
      <div className="luxury-card p-12 flex flex-col items-center justify-center text-center space-y-4 w-full max-w-2xl mx-auto">
        <div className="w-16 h-16 bg-luxury-paper rounded-full flex items-center justify-center text-luxury-gold">
          <RotateCw size={32} />
        </div>
        <p className="text-luxury-ink/40 font-medium">No spin images available.</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center space-y-8 w-full", className)}>
      <div 
        ref={containerRef}
        className="relative luxury-card p-4 md:p-12 overflow-hidden group cursor-grab active:cursor-grabbing select-none w-full max-w-4xl"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative aspect-square w-full max-w-2xl mx-auto rounded-[24px] overflow-hidden shadow-2xl bg-white min-h-[300px]">
          {images.map((src, index) => (
            <img
              key={index}
              src={src}
              alt={`Spin angle ${index}`}
              className={cn(
                "absolute inset-0 w-full h-full object-contain",
                index === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0"
              )}
              referrerPolicy="no-referrer"
            />
          ))}
          
          {/* Overlay Controls */}
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
            <div className="flex justify-between items-start">
              <div className="bg-luxury-ink/80 backdrop-blur-md text-luxury-gold px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2">
                <RotateCw size={12} className="animate-spin-slow" />
                <span>360° Interactive View</span>
              </div>
            </div>
            
            <div className="flex justify-center">
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/90 backdrop-blur-md border border-luxury-paper px-6 py-3 rounded-full flex items-center space-x-3 shadow-xl"
              >
                <MoveHorizontal size={16} className="text-luxury-gold animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-luxury-ink/60">
                  Drag to Rotate
                </span>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Slider Control */}
      <div className="w-full max-w-md space-y-4">
        <div className="flex justify-between text-[10px] font-bold text-luxury-gold uppercase tracking-widest">
          <span>0°</span>
          <span>180°</span>
          <span>360°</span>
        </div>
        <input
          type="range"
          min="0"
          max={images.length - 1}
          value={currentIndex}
          onChange={(e) => setCurrentIndex(parseInt(e.target.value))}
          className="w-full h-1 bg-luxury-paper rounded-full appearance-none cursor-pointer accent-luxury-gold"
        />
      </div>
    </div>
  );
};
