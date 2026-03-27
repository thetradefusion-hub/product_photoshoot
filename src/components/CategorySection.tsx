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
  productType?: string;
}

export const CategorySection: React.FC<CategorySectionProps> = ({
  title, description, style, images, onUpdateImage, error, productType
}) => {
  if (images.length === 0 && !error) return null;

  return (
    <section className="py-20 first:pt-0">
      {/* Section header */}
      <div className="mb-14 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="inline-flex items-center gap-2 mb-5"
        >
          <div className="w-6 h-px bg-pixora-primary/50" />
          <span className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.4em]">
            Collection Segment
          </span>
          <div className="w-6 h-px bg-pixora-primary/50" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.08 }}
          className="text-3xl md:text-5xl font-display font-bold text-pixora-dark mb-3 md:mb-5 leading-tight px-4"
        >
          {title}
        </motion.h2>

        {/* Gradient underline accent */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.18, duration: 0.55 }}
          className="w-14 md:w-20 h-[3px] rounded-full mb-4 md:mb-5"
          style={{ background: 'linear-gradient(to right, #E31E24, #2C3333)' }}
        />

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 }}
          className="text-pixora-dark/45 max-w-xl font-light leading-relaxed text-[13px] md:text-[15px] px-4"
        >
          {description}
        </motion.p>
      </div>

      {/* Content */}
      {error ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center space-x-4 p-8 bg-red-50/60 border border-red-100 rounded-[28px] text-red-900 max-w-2xl mx-auto"
        >
          <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600 shrink-0">
            <AlertCircle size={22} />
          </div>
          <div>
            <p className="font-bold text-[15px]">Refinement Interrupted</p>
            <p className="text-sm opacity-60 font-medium mt-1">{error}</p>
          </div>
        </motion.div>
      ) : (
        <div className="pixora-card p-4 md:p-8">
          <ResultGrid images={images} style={style} productType={productType} onUpdateImage={onUpdateImage} />
        </div>
      )}
    </section>
  );
};
