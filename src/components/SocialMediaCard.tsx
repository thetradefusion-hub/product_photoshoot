import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Instagram, Hash, FileText, Copy, Check, ChevronDown, ChevronUp, Sparkles, Loader2, Share2 } from 'lucide-react';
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
  productType?: string;
}

export const SocialMediaCard: React.FC<SocialMediaCardProps> = ({
  caption, hashtags, description, category, angle, style, onGenerated, className, productType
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
      const content = await generateSocialMediaContent(category, angle, style, productType);
      onGenerated(content);
    } catch (error) {
      console.error('Failed to generate social content:', error);
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleShare = async () => {
    const shareData = {
      title: 'Generated with Pixora AI',
      text: `${caption}\n\n${hashtags?.join(' ')}`,
      url: window.location.href, // In a real app, this would be the actual image share URL
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error('Sharing failed:', err);
      }
    } else {
      // Fallback: Copy to clipboard or open social links
      const shareUrl = `https://wa.me/?text=${encodeURIComponent(shareData.text)}`;
      window.open(shareUrl, '_blank');
    }
  };

  const hasContent = caption || (hashtags && hashtags.length > 0) || description;

  return (
    <div
      className={cn(
        'glass rounded-[24px] border border-white/80 shadow-xl shadow-black/[0.04] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="px-5 py-4 md:px-6 md:py-5 flex items-center justify-between">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex-1 flex items-center justify-between text-pixora-dark hover:text-pixora-primary transition-colors duration-300"
        >
          <div className="flex items-center space-x-2 md:space-x-3">
            <div className="w-8 h-8 md:w-9 md:h-9 bg-pixora-dark rounded-xl flex items-center justify-center text-pixora-primary shadow-lg shadow-black/10 shrink-0">
              <Instagram size={15} className="md:w-[17px] md:h-[17px]" />
            </div>
            <div className="text-left">
              <p className="text-[10px] md:text-[12px] font-bold text-pixora-dark uppercase tracking-[0.15em] md:tracking-[0.18em]">AI Social Manager</p>
              <p className="text-[9px] md:text-[10px] text-pixora-dark/35 font-medium flex flex-wrap gap-1">
                <span>Caption</span> <span>·</span> <span>Hashtags</span> <span>·</span> <span>Description</span>
              </p>
            </div>
          </div>
          {hasContent && (
            <div className="text-pixora-dark/30 hover:text-pixora-primary transition-colors">
              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          )}
        </button>

        {!hasContent && (
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="btn-shimmer ml-3 md:ml-4 flex items-center space-x-1.5 md:space-x-2 bg-pixora-primary text-white px-3 py-2 md:px-5 md:py-2.5 rounded-full text-[9px] md:text-[10px] font-bold uppercase tracking-widest hover:bg-pixora-primary-dark shadow-lg shadow-pixora-primary/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            {isGenerating
              ? <Loader2 size={12} className="animate-spin md:w-[13px] md:h-[13px]" />
              : <Sparkles size={12} className="md:w-[13px] md:h-[13px]" />
            }
            <span className="hidden sm:inline">{isGenerating ? 'Generating…' : 'Generate'}</span>
            <span className="sm:hidden">{isGenerating ? 'Wait…' : 'Gen'}</span>
          </button>
        )}
        
        {hasContent && (
          <button
            onClick={handleShare}
            className="ml-3 p-2.5 bg-pixora-primary/10 text-pixora-primary rounded-xl hover:bg-pixora-primary hover:text-white transition-all duration-300 shadow-sm"
            title="Share with Network"
          >
            <Share2 size={16} />
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-pixora-primary/20 to-transparent mx-6" />

      {/* Content */}
      <AnimatePresence>
        {isExpanded && hasContent && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pt-4 pb-5 md:px-6 md:pt-6 md:pb-7 space-y-6">
              {/* Caption */}
              {caption && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-pixora-primary">
                      <Instagram size={13} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Instagram Caption</span>
                    </div>
                    <button
                      onClick={() => handleCopy(caption, 'caption')}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300",
                        copiedField === 'caption'
                          ? "bg-green-50 text-green-600 border border-green-200"
                          : "bg-pixora-surface text-pixora-dark/50 hover:bg-pixora-primary/10 hover:text-pixora-primary border border-pixora-surface hover:border-pixora-primary/20"
                      )}
                    >
                      {copiedField === 'caption' ? <Check size={11} /> : <Copy size={11} />}
                      {copiedField === 'caption' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-sm text-pixora-dark/65 font-light leading-relaxed italic bg-pixora-surface-light rounded-xl px-4 py-3">
                    "{caption}"
                  </p>
                </div>
              )}

              {/* Hashtags */}
              {hashtags && hashtags.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-pixora-primary">
                      <Hash size={13} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Hashtags</span>
                    </div>
                    <button
                      onClick={() => handleCopy(hashtags.join(' '), 'hashtags')}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300",
                        copiedField === 'hashtags'
                          ? "bg-green-50 text-green-600 border border-green-200"
                          : "bg-pixora-surface text-pixora-dark/50 hover:bg-pixora-primary/10 hover:text-pixora-primary border border-pixora-surface hover:border-pixora-primary/20"
                      )}
                    >
                      {copiedField === 'hashtags' ? <Check size={11} /> : <Copy size={11} />}
                      {copiedField === 'hashtags' ? 'Copied!' : 'Copy All'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {hashtags.map((tag, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-full text-[10px] font-semibold text-pixora-primary bg-pixora-primary/10 border border-pixora-primary/20 hover:bg-pixora-primary/20 transition-colors cursor-default"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              {description && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-pixora-primary">
                      <FileText size={13} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Product Description</span>
                    </div>
                    <button
                      onClick={() => handleCopy(description, 'description')}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300",
                        copiedField === 'description'
                          ? "bg-green-50 text-green-600 border border-green-200"
                          : "bg-pixora-surface text-pixora-dark/50 hover:bg-pixora-primary/10 hover:text-pixora-primary border border-pixora-surface hover:border-pixora-primary/20"
                      )}
                    >
                      {copiedField === 'description' ? <Check size={11} /> : <Copy size={11} />}
                      {copiedField === 'description' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-pixora-dark/55 font-light leading-relaxed bg-pixora-surface-light rounded-xl px-4 py-3">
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
