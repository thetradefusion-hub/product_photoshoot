import React from 'react';
import { Download } from 'lucide-react';
import { motion } from 'motion/react';
import { GeneratedImage, SocialMediaContent } from '../services/aiService';
import { SocialMediaCard } from './SocialMediaCard';

interface ResultGridProps {
  images: GeneratedImage[];
  style: string;
  onUpdateImage: (index: number, content: SocialMediaContent) => void;
}

export const ResultGrid: React.FC<ResultGridProps> = ({ images, style, onUpdateImage }) => {
  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {images.map((image, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="flex flex-col space-y-4"
        >
          <div className="group relative bg-white rounded-[32px] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-700 border border-luxury-paper">
            <div className="aspect-[4/5] overflow-hidden">
              <img
                src={image.url}
                alt={`${image.category} - ${image.angle}`}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
            </div>
            
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-luxury-ink/90 via-luxury-ink/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-white text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-1">
                    {image.angle}
                  </p>
                  <p className="text-luxury-gold font-display font-bold text-lg">
                    {image.category}
                  </p>
                </div>
                <button
                  onClick={() => handleDownload(image.url, `jewellery-${image.category}-${image.angle}.png`)}
                  className="w-12 h-12 bg-luxury-gold hover:bg-white hover:text-luxury-gold text-white rounded-2xl transition-all duration-500 shadow-xl flex items-center justify-center"
                  title="Download Image"
                >
                  <Download size={20} />
                </button>
              </div>
            </div>
            
            {/* Subtle label for non-hover state */}
            <div className="p-4 bg-white/80 backdrop-blur-sm border-t border-luxury-paper group-hover:hidden flex justify-between items-center">
              <p className="text-[10px] text-luxury-ink/40 uppercase tracking-widest font-bold">
                {image.angle}
              </p>
              <div className="w-1.5 h-1.5 rounded-full bg-luxury-gold" />
            </div>
          </div>

          <SocialMediaCard 
            caption={image.caption}
            hashtags={image.hashtags}
            description={image.description}
            category={image.category}
            angle={image.angle}
            style={style}
            onGenerated={(content) => onUpdateImage(index, content)}
          />
        </motion.div>
      ))}
    </div>
  );
};
