import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Instagram, Hash, FileText, Copy, Check, ChevronDown, ChevronUp, Sparkles, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { generateSocialMediaContent, SocialMediaContent } from '../services/aiService';

interface SocialMediaCardProps {
  caption?: string;
  hashtags?: string[];
  description?: string;
  category?: string;
  angle?: string;
  style?: string;
  onGenerated?: (content: SocialMediaContent) => void;
  className?: string;
}

export const SocialMediaCard: React.FC<SocialMediaCardProps> = ({
  caption,
  hashtags,
  description,
  category,
  angle,
  style,
  onGenerated,
  className
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleGenerate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!category || !angle || !style || !onGenerated) return;

    setIsGenerating(true);
    setIsExpanded(true);
    try {
      const content = await generateSocialMediaContent(category, angle, style);
      onGenerated(content);
    } catch (error) {
      console.error("Failed to generate social content:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const hasContent = caption || (hashtags && hashtags.length > 0) || description;

  return (
    <div className={cn("luxury-card p-6 bg-white/50 backdrop-blur-sm border border-luxury-paper", className)}>
      <div className="flex items-center justify-between">
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex-1 flex items-center justify-between text-luxury-ink hover:text-luxury-gold transition-colors duration-300"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-luxury-ink rounded-lg flex items-center justify-center text-luxury-gold">
              <Instagram size={18} />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em]">AI Social Manager</span>
          </div>
          {hasContent && (isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />)}
        </button>

        {!hasContent && (
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="ml-4 flex items-center space-x-2 bg-luxury-gold/10 hover:bg-luxury-gold/20 text-luxury-gold px-4 py-2 rounded-full transition-all duration-300 disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Sparkles size={14} />
            )}
            <span className="text-[10px] font-bold uppercase tracking-widest">
              {isGenerating ? "Generating..." : "Generate Content"}
            </span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {isExpanded && hasContent && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-8 space-y-8">
              {/* Instagram Caption */}
              {caption && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-luxury-gold">
                      <Instagram size={14} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Instagram Caption</span>
                    </div>
                    <button 
                      onClick={() => handleCopy(caption, 'caption')}
                      className="text-luxury-ink/40 hover:text-luxury-gold transition-colors"
                    >
                      {copiedField === 'caption' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <p className="text-sm text-luxury-ink/70 font-light leading-relaxed italic">
                    "{caption}"
                  </p>
                </div>
              )}

              {/* Hashtags */}
              {hashtags && hashtags.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-luxury-gold">
                      <Hash size={14} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Hashtags</span>
                    </div>
                    <button 
                      onClick={() => handleCopy(hashtags.join(' '), 'hashtags')}
                      className="text-luxury-ink/40 hover:text-luxury-gold transition-colors"
                    >
                      {copiedField === 'hashtags' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {hashtags.map((tag, i) => (
                      <span key={i} className="text-[10px] text-luxury-gold font-medium">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Product Description */}
              {description && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-luxury-gold">
                      <FileText size={14} />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Product Description</span>
                    </div>
                    <button 
                      onClick={() => handleCopy(description, 'description')}
                      className="text-luxury-ink/40 hover:text-luxury-gold transition-colors"
                    >
                      {copiedField === 'description' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <p className="text-xs text-luxury-ink/60 font-light leading-relaxed">
                    {description}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
