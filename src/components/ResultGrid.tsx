import React from 'react';
import { Download } from 'lucide-react';
import { motion } from 'motion/react';
import { GeneratedImage, SocialMediaContent } from '../services/aiService';
import { SocialMediaCard } from './SocialMediaCard';

interface ResultGridProps {
  images: GeneratedImage[];
  style: string;
  onUpdateImage: (index: number, content: SocialMediaContent) => void;
  productType?: string;
}

export const ResultGrid: React.FC<ResultGridProps> = ({ images, style, onUpdateImage, productType }) => {
  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAll = () => {
    images.forEach((img, i) => {
      setTimeout(() => {
        handleDownload(img.url, `pixora-business-${img.category}-${img.angle}-${i}.png`);
      }, i * 200); // Stagger downloads to prevent browser blocking
    });
  };

  return (
    <div className="space-y-8">
      {images.length > 1 && (
        <div className="flex justify-end">
          <button
            onClick={handleDownloadAll}
            className="flex items-center gap-2 px-6 py-3 bg-pixora-dark text-white rounded-2xl font-bold text-[11px] uppercase tracking-widest hover:bg-pixora-primary transition-all duration-300 shadow-xl"
          >
            <Download size={16} />
            <span>Download All ({images.length} Assets)</span>
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
      {images.map((image, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="flex flex-col space-y-4"
        >
          <div className="group relative bg-white rounded-[32px] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-700 border border-pixora-surface">
            <div className="aspect-[4/5] overflow-hidden">
              <img
                src={image.url}
                alt={`${image.category} - ${image.angle}`}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
            </div>
            
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-pixora-dark/90 via-pixora-dark/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-white text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-1">
                    {image.angle}
                  </p>
                  <p className="text-pixora-primary font-display font-bold text-lg">
                    {image.category}
                  </p>
                </div>
                <button
                  onClick={() => handleDownload(image.url, `pixora-business-${image.category}-${image.angle}.png`)}
                  className="w-12 h-12 bg-pixora-primary hover:bg-white hover:text-pixora-primary text-white rounded-xl transition-all duration-500 shadow-xl flex items-center justify-center"
                  title="Download Image"
                >
                  <Download size={20} />
                </button>
              </div>
            </div>
            
            {/* Subtle label for non-hover state */}
            <div className="p-4 bg-white/80 backdrop-blur-sm border-t border-pixora-surface group-hover:hidden flex justify-between items-center">
              <p className="text-[10px] text-pixora-dark/40 uppercase tracking-widest font-bold">
                {image.angle}
              </p>
              <div className="w-1.5 h-1.5 rounded-full bg-pixora-primary" />
            </div>
          </div>

          <SocialMediaCard 
            caption={image.caption}
            hashtags={image.hashtags}
            description={image.description}
            category={image.category}
            angle={image.angle}
            style={style}
            productType={productType}
            onGenerated={(content) => onUpdateImage(index, content)}
          />
        </motion.div>
      ))}
      </div>
    </div>
  );
};
