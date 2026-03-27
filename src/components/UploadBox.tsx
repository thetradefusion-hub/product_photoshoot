import React, { useCallback, useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface UploadBoxProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
  title?: string;
}

export const UploadBox: React.FC<UploadBoxProps> = ({ onFileSelect, selectedFile, onClear, title = "Begin Your Campaign" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreview(null);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  }, [selectedFile]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      onFileSelect(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClear();
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative luxury-card p-12 transition-all duration-700 cursor-pointer group overflow-hidden",
          isDragging ? "border-luxury-gold bg-luxury-gold/[0.02] scale-[1.02]" : "hover:scale-[1.01]",
          selectedFile ? "bg-white" : "bg-white/50"
        )}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
      >
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-20 h-20 border-t-2 border-l-2 border-luxury-gold/20 rounded-tl-[32px] group-hover:border-luxury-gold/40 transition-colors" />
        <div className="absolute bottom-0 right-0 w-20 h-20 border-b-2 border-r-2 border-luxury-gold/20 rounded-br-[32px] group-hover:border-luxury-gold/40 transition-colors" />

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleFileInput}
        />

        <AnimatePresence mode="wait">
          {!selectedFile ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center space-y-8 py-16"
            >
              <div className="relative">
                <div className="w-24 h-24 bg-luxury-ink rounded-[32px] flex items-center justify-center text-luxury-gold shadow-2xl shadow-luxury-ink/20 group-hover:rotate-6 transition-transform duration-700">
                  <Upload size={32} strokeWidth={1.5} />
                </div>
                <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-luxury-gold rounded-full flex items-center justify-center text-white shadow-lg">
                  <ImageIcon size={16} />
                </div>
              </div>

              <div className="text-center space-y-3">
                <p className="text-3xl font-display font-bold text-luxury-ink tracking-tight">{title}</p>
                <p className="text-sm text-luxury-ink/40 font-light tracking-widest uppercase">
                  Drag your masterpiece or <span className="text-luxury-gold font-bold">browse</span>
                </p>
              </div>

              <div className="flex items-center space-x-4 text-[10px] font-bold text-luxury-ink/20 uppercase tracking-[0.2em]">
                <span className="w-8 h-px bg-luxury-paper" />
                <span>PNG • JPG • WEBP</span>
                <span className="w-8 h-px bg-luxury-paper" />
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative aspect-square max-w-sm mx-auto rounded-[24px] overflow-hidden shadow-2xl border-4 border-white group/preview"
            >
              {preview && (
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-full object-cover bg-luxury-paper group-hover:scale-110 transition-transform duration-1000"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="absolute inset-0 bg-luxury-ink/20 opacity-0 group-hover/preview:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                <button
                  onClick={clearFile}
                  className="p-4 bg-white text-luxury-ink rounded-full shadow-2xl hover:bg-luxury-gold hover:text-white transition-all duration-300 transform translate-y-4 group-hover/preview:translate-y-0"
                >
                  <X size={24} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
