import React, { useCallback, useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, FileImage } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface UploadBoxProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
  title?: string;
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export const UploadBox: React.FC<UploadBoxProps> = ({ onFileSelect, selectedFile, onClear, title = "Begin Your Visual Journey" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedFile) { setPreview(null); return; }
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(selectedFile);
  }, [selectedFile]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) onFileSelect(file);
  };
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
  };
  const clearFile = (e: React.MouseEvent) => { e.stopPropagation(); onClear(); };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
        className={cn(
          "relative upload-border transition-all duration-500 cursor-pointer group overflow-hidden bg-white",
          isDragging ? "drag-active scale-[1.015]" : "hover:scale-[1.008]",
          selectedFile ? "" : ""
        )}
        style={{
          boxShadow: isDragging
            ? '0 0 0 3px rgba(124, 58, 237, 0.15), 0 12px 48px rgba(124, 58, 237, 0.12)'
            : '0 2px 8px rgba(0,0,0,0.02), 0 8px 32px rgba(0,0,0,0.03)',
        }}
      >
        {/* Corner accents */}
        <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-pixora-primary/20 rounded-tl-[20px] group-hover:border-pixora-primary transition-colors duration-500 z-10" />
        <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-pixora-primary/20 rounded-br-[20px] group-hover:border-pixora-primary transition-colors duration-500 z-10" />

        {/* Drag glow overlay */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-gradient-to-br from-pixora-primary/[0.06] to-pixora-primary/[0.02] pointer-events-none z-0"
            />
          )}
        </AnimatePresence>

        <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileInput} />

        <AnimatePresence mode="wait">
          {!selectedFile ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="flex flex-col items-center justify-center space-y-7 py-16 px-8"
            >
              {/* Icon */}
              <div className="relative">
                <div className={cn(
                  "w-20 h-20 rounded-[20px] flex items-center justify-center shadow-lg transition-all duration-700",
                  isDragging
                    ? "bg-pixora-primary text-white scale-110"
                    : "bg-pixora-secondary text-white group-hover:bg-pixora-primary group-hover:scale-[1.05]"
                )}>
                  <Upload size={30} strokeWidth={1.5} />
                </div>
                <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-pixora-primary rounded-lg flex items-center justify-center text-white shadow-lg">
                  <ImageIcon size={14} />
                </div>
              </div>

              {/* Text */}
              <div className="text-center space-y-2">
                <p className="text-xl md:text-2xl font-display font-bold text-pixora-dark tracking-tight">{title}</p>
                <p className="text-[12px] md:text-[13px] text-pixora-dark/40 font-light">
                  Drag & drop or{' '}
                  <span className="text-pixora-primary font-bold cursor-pointer hover:underline underline-offset-2">browse files</span>
                </p>
              </div>

              {/* Supported formats */}
              <div className="flex items-center gap-2">
                {['PNG', 'JPG', 'WEBP'].map(f => (
                  <span
                    key={f}
                    className="px-3 py-1 bg-pixora-surface/80 rounded-full text-[10px] font-bold text-pixora-dark/35 uppercase tracking-widest"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative group/preview"
            >
              {/* Image preview */}
              <div className="relative aspect-square max-w-sm mx-auto m-6 rounded-[20px] overflow-hidden shadow-2xl">
                {preview && (
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover/preview:scale-105"
                    referrerPolicy="no-referrer"
                  />
                )}
                {/* Glass overlay on hover */}
                <div className="absolute inset-0 bg-pixora-dark/30 opacity-0 group-hover/preview:opacity-100 transition-opacity duration-400 flex items-center justify-center backdrop-blur-sm">
                  <button
                    onClick={clearFile}
                    className="p-3.5 bg-white/90 text-pixora-dark rounded-full shadow-2xl hover:bg-pixora-primary hover:text-white transition-all duration-300 transform translate-y-3 group-hover/preview:translate-y-0"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* File info badge */}
              {selectedFile && (
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 glass px-3 py-1.5 rounded-full shadow-sm">
                    <FileImage size={12} className="text-pixora-primary" />
                    <span className="text-[10px] font-semibold text-pixora-dark/70 truncate max-w-[120px]">
                      {selectedFile.name}
                    </span>
                    <span className="text-[10px] text-pixora-dark/40 font-medium shrink-0">
                      {formatBytes(selectedFile.size)}
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
