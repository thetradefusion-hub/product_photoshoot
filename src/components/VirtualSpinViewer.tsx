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

  const handleMouseDown = (e: React.MouseEvent) => { setIsDragging(true); startX.current = e.clientX; };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const diff = e.clientX - startX.current;
    const sensitivity = 5;
    if (Math.abs(diff) > sensitivity) {
      const direction = diff > 0 ? -1 : 1;
      const steps = Math.floor(Math.abs(diff) / sensitivity);
      setCurrentIndex(prev => (prev + direction * steps + images.length) % images.length);
      startX.current = e.clientX;
    }
  };
  const handleMouseUp = () => setIsDragging(false);

  const handleTouchStart = (e: React.TouchEvent) => { setIsDragging(true); startX.current = e.touches[0].clientX; };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const diff = e.touches[0].clientX - startX.current;
    const sensitivity = 5;
    if (Math.abs(diff) > sensitivity) {
      const direction = diff > 0 ? -1 : 1;
      const steps = Math.floor(Math.abs(diff) / sensitivity);
      setCurrentIndex(prev => (prev + direction * steps + images.length) % images.length);
      startX.current = e.touches[0].clientX;
    }
  };
  const handleTouchEnd = () => setIsDragging(false);

  // Preload images
  useEffect(() => {
    images.forEach(src => { const img = new Image(); img.src = src; });
  }, [images]);

  // Update CSS range progress
  const pct = images.length > 1 ? (currentIndex / (images.length - 1)) * 100 : 0;

  if (!images || images.length === 0) {
    return (
      <div className="pixora-card p-12 flex flex-col items-center justify-center text-center space-y-4 w-full max-w-2xl mx-auto">
        <div className="w-16 h-16 bg-pixora-surface rounded-full flex items-center justify-center text-pixora-primary">
          <RotateCw size={32} />
        </div>
        <p className="text-pixora-dark/40 font-medium">No spin images available.</p>
      </div>
    );
  }

  const angleDeg = Math.round((currentIndex / images.length) * 360);

  return (
    <div className={cn('flex flex-col items-center space-y-8 w-full', className)}>
      {/* Viewer */}
      <div
        ref={containerRef}
        className="relative pixora-card p-3 md:p-10 overflow-hidden cursor-grab active:cursor-grabbing select-none w-full max-w-4xl"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Image stack */}
        <div className="relative aspect-square w-full max-w-2xl mx-auto rounded-[20px] overflow-hidden shadow-2xl bg-white min-h-[250px] md:min-h-[300px]">
          {images.map((src, index) => (
            <img
              key={index}
              src={src}
              alt={`Spin angle ${index}`}
              className={cn(
                'absolute inset-0 w-full h-full object-contain transition-opacity duration-75',
                index === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
              )}
              referrerPolicy="no-referrer"
            />
          ))}

          {/* Overlay badges */}
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-6">
            <div className="flex justify-between items-start">
              <div className="bg-pixora-dark text-pixora-primary px-3 py-1.5 md:px-4 md:py-2 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest flex items-center space-x-1.5 md:space-x-2 shadow-lg">
                <RotateCw size={11} className="animate-spin-slow" />
                <span className="hidden sm:inline">360° Interactive</span>
                <span className="sm:hidden">360° View</span>
              </div>
              {/* Angle badge */}
              <div className="glass px-3 py-1.5 md:px-4 md:py-2 rounded-full text-[10px] md:text-[12px] font-bold text-pixora-dark shadow-lg font-display">
                {angleDeg}°
              </div>
            </div>

            <div className="flex justify-center">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass px-4 py-2 md:px-5 md:py-2.5 rounded-full flex items-center space-x-2 shadow-lg border border-white/70"
              >
                <MoveHorizontal size={14} className="text-pixora-primary md:w-[15px] md:h-[15px]" />
                <span className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-pixora-dark/60">
                  Drag to Rotate
                </span>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Slider */}
      <div className="w-full max-w-md space-y-3 px-4">
        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
          <span className="text-pixora-primary">0°</span>
          <span className="text-pixora-dark/30">{images.length} Angles</span>
          <span className="text-pixora-primary">360°</span>
        </div>
        <input
          type="range"
          min="0"
          max={images.length - 1}
          value={currentIndex}
          onChange={e => setCurrentIndex(parseInt(e.target.value))}
          style={{ '--range-pct': `${pct}%` } as React.CSSProperties}
          className="w-full"
        />
        {/* Index dots */}
        <div className="flex justify-center gap-1 mt-1">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              className={cn(
                'rounded-full transition-all duration-300',
                i === currentIndex
                  ? 'bg-pixora-primary w-5 h-2'
                  : 'bg-pixora-dark/10 w-2 h-2 hover:bg-pixora-primary/40'
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
