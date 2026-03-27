import React from 'react';
import { motion } from 'motion/react';
import { AlertCircle } from 'lucide-react';
import { ResultGrid } from './ResultGrid';
import { GeneratedImage, SocialMediaContent } from '../services/aiService';

interface CategorySectionProps {
  title: string;
  description: string;
  style: string;
  images: GeneratedImage[];
  onUpdateImage: (index: number, content: SocialMediaContent) => void;
  error?: string;
}

export const CategorySection: React.FC<CategorySectionProps> = ({ title, description, style, images, onUpdateImage, error }) => {
  if (images.length === 0 && !error) return null;

  return (
    <section className="py-24 first:pt-0">
      <div className="mb-16 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-[10px] font-bold text-luxury-gold uppercase tracking-[0.4em] mb-4"
        >
          Collection Segment
        </motion.div>
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-5xl font-display font-bold text-luxury-ink mb-6"
        >
          {title}
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-luxury-ink/40 max-w-xl font-light leading-relaxed"
        >
          {description}
        </motion.p>
      </div>
      
      {error ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center space-x-4 p-8 bg-red-50/50 border border-red-100 rounded-[32px] text-red-900 max-w-2xl mx-auto"
        >
          <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600">
            <AlertCircle size={24} />
          </div>
          <div>
            <p className="font-bold text-lg">Refinement Interrupted</p>
            <p className="text-sm opacity-60 font-medium">{error}</p>
          </div>
        </motion.div>
      ) : (
        <div className="luxury-card p-4 md:p-8">
          <ResultGrid 
            images={images} 
            style={style} 
            onUpdateImage={onUpdateImage}
          />
        </div>
      )}
    </section>
  );
};
