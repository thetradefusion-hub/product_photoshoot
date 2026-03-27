import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Loader2, RefreshCw, ArrowRight, Check, Image as ImageIcon, Play, Video, Key } from 'lucide-react';
import { UploadBox } from '../components/UploadBox';
import { CategorySection } from '../components/CategorySection';
import { SocialMediaCard } from '../components/SocialMediaCard';
import { VirtualSpinViewer } from '../components/VirtualSpinViewer';
import { 
  generateJewelleryPhotos, 
  virtualTryOn, 
  generateCinematicVideo, 
  generate360SpinImages, 
  GenerationResults, 
  AspectRatio, 
  GeneratedImage, 
  GeneratedVideo, 
  SpinResult,
  CATEGORIES,
  SocialMediaContent
} from '../services/aiService';
import { cn } from '../lib/utils';

const ASPECT_RATIOS: { label: string; value: AspectRatio; icon: string }[] = [
  { label: 'Square', value: '1:1', icon: '□' },
  { label: 'Portrait', value: '3:4', icon: '▯' },
  { label: 'Landscape', value: '4:3', icon: '▭' },
  { label: 'Story', value: '9:16', icon: '📱' },
  { label: 'Wide', value: '16:9', icon: '📺' },
];

const CATEGORY_OPTIONS = CATEGORIES.map(cat => ({
  id: cat.id,
  label: cat.name,
  description: cat.description
}));

export const Home: React.FC = () => {
  const [mode, setMode] = useState<'campaign' | 'try-on' | 'video-ad' | 'virtual-spin'>('campaign');
  const [file, setFile] = useState<File | null>(null);
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GenerationResults | null>(null);
  const [tryOnResult, setTryOnResult] = useState<GeneratedImage | null>(null);
  const [videoAdResult, setVideoAdResult] = useState<GeneratedVideo | null>(null);
  const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>('1:1');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['bridal', 'fashion', 'luxury']);
  const [imagesPerCategory, setImagesPerCategory] = useState<number>(3);
  const [progress, setProgress] = useState<{ current: number; total: number; category?: string; angle?: string } | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);

  useEffect(() => {
    const checkApiKey = async () => {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkApiKey();
  }, []);

  const handleSelectKey = async () => {
    if (typeof window !== 'undefined' && (window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories(prev => 
      prev.includes(id) 
        ? prev.filter(c => c !== id) 
        : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (mode === 'campaign') {
      if (!file || selectedCategories.length === 0) return;

      setIsGenerating(true);
      setError(null);
      setResults(null);
      setProgress({ current: 0, total: selectedCategories.length * imagesPerCategory });

      try {
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        const base64Image = await base64Promise;

        let logoBase64: string | undefined;
        if (logoFile) {
          logoBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(logoFile);
          });
        }

        const generatedResults = await generateJewelleryPhotos(
          base64Image, 
          file.type, 
          selectedAspectRatio,
          selectedCategories,
          imagesPerCategory,
          (current, total, category, angle) => setProgress({ current, total, category, angle }),
          logoBase64
        );
        
        setResults(generatedResults);
      } catch (err) {
        console.error(err);
        setError('Failed to generate images. Please try again.');
      } finally {
        setIsGenerating(false);
        setProgress(null);
      }
    } else if (mode === 'try-on') {
      if (!file || !personFile) return;

      setIsGenerating(true);
      setError(null);
      setTryOnResult(null);
      setProgress({ current: 0, total: 1, category: "Virtual Try-On", angle: "Fitting..." });

      try {
        const jewelleryBase64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        const personBase64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(personFile);
        });

        let logoBase64: string | undefined;
        if (logoFile) {
          logoBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(logoFile);
          });
        }

        const result = await virtualTryOn(
          jewelleryBase64,
          personBase64,
          file.type,
          (current, total, stage) => setProgress({ current, total, category: "Virtual Try-On", angle: stage }),
          logoBase64
        );
        
        setTryOnResult(result);
      } catch (err) {
        console.error(err);
        setError('Failed to process try-on. Please try again.');
      } finally {
        setIsGenerating(false);
        setProgress(null);
      }
    } else if (mode === 'video-ad') {
      if (!file) return;
      if (!hasApiKey) {
        handleSelectKey();
        return;
      }

      setIsGenerating(true);
      setError(null);
      setVideoAdResult(null);
      setProgress({ current: 0, total: 1, category: "Cinematic Video", angle: "Initializing..." });

      try {
        const base64Image = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        let logoBase64: string | undefined;
        if (logoFile) {
          logoBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(logoFile);
          });
        }

        const result = await generateCinematicVideo(
          base64Image,
          file.type,
          (stage) => setProgress({ current: 0, total: 1, category: "Cinematic Video", angle: stage }),
          logoBase64
        );
        
        setVideoAdResult(result);
      } catch (err: any) {
        console.error(err);
        if (err.message?.includes("Requested entity was not found")) {
          setHasApiKey(false);
          setError('API Key session expired. Please select your API key again.');
        } else {
          setError('Failed to generate video ad. Please try again.');
        }
      } finally {
        setIsGenerating(false);
        setProgress(null);
      }
    } else if (mode === 'virtual-spin') {
      if (!file) return;

      setIsGenerating(true);
      setError(null);
      setSpinResult(null);
      setProgress({ current: 0, total: 12, category: "360° Virtual Spin", angle: "Initializing..." });

      try {
        const base64Image = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        let logoBase64: string | undefined;
        if (logoFile) {
          logoBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(logoFile);
          });
        }

        const result = await generate360SpinImages(
          base64Image,
          file.type,
          (current, total) => setProgress({ current, total, category: "360° Virtual Spin", angle: `Capturing Angle ${current}/${total}` }),
          logoBase64
        );
        
        setSpinResult(result);
      } catch (err) {
        console.error(err);
        setError('Failed to generate 360 spin. Please try again.');
      } finally {
        setIsGenerating(false);
        setProgress(null);
      }
    }
  };

  const handleReset = () => {
    setFile(null);
    setPersonFile(null);
    setLogoFile(null);
    setResults(null);
    setTryOnResult(null);
    setVideoAdResult(null);
    setSpinResult(null);
    setError(null);
    setProgress(null);
  };

  return (
    <div className="min-h-screen bg-luxury-cream text-luxury-ink font-sans selection:bg-luxury-gold/20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-luxury-paper">
        <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between">
          <div className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-12 h-12 bg-luxury-ink rounded-2xl flex items-center justify-center text-luxury-gold shadow-2xl shadow-luxury-ink/20 group-hover:scale-105 transition-transform duration-500">
              <Sparkles size={26} strokeWidth={1.5} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-display font-bold tracking-tight leading-none">JewelSnap</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-luxury-gold/80">AI Studio</span>
            </div>
          </div>
          
          <nav className="hidden lg:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest text-luxury-ink/60">
            <a href="#" className="hover:text-luxury-gold transition-colors duration-300">Process</a>
            <a href="#" className="hover:text-luxury-gold transition-colors duration-300">Showcase</a>
            <a href="#" className="hover:text-luxury-gold transition-colors duration-300">Enterprise</a>
          </nav>

          <button className="px-8 py-3 bg-luxury-ink text-white rounded-full text-[13px] font-bold uppercase tracking-widest hover:bg-luxury-gold transition-all duration-500 shadow-xl shadow-luxury-ink/10 active:scale-95">
            Get Access
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-20 md:py-32">
        {/* Hero Section */}
        <div className="text-center mb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-3 px-5 py-2 rounded-full bg-white border border-luxury-paper text-luxury-gold text-[11px] font-bold uppercase tracking-[0.2em] mb-10 shadow-sm"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-luxury-gold animate-pulse" />
            <span>The Future of Jewellery Marketing</span>
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-display text-luxury-ink mb-10 leading-[1] text-balance"
          >
            Elevate Your Brand with <br />
            <span className="italic font-light text-luxury-gold">Couture AI Photography</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-luxury-ink/50 max-w-2xl mx-auto font-light leading-relaxed"
          >
            Transform a single product shot into a high-end editorial campaign. 
            Powered by bespoke AI models trained for luxury aesthetics.
          </motion.p>
        </div>

        {/* Mode Switcher */}
        <div className="flex justify-center mb-16">
          <div className="bg-white p-1.5 rounded-full border border-luxury-paper flex shadow-sm overflow-x-auto max-w-full">
            <button
              onClick={() => { setMode('campaign'); handleReset(); }}
              className={cn(
                "px-8 py-3.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 whitespace-nowrap",
                mode === 'campaign' ? "bg-luxury-ink text-luxury-gold shadow-2xl shadow-luxury-ink/20" : "text-luxury-ink/40 hover:text-luxury-ink"
              )}
            >
              Campaign Mode
            </button>
            <button
              onClick={() => { setMode('try-on'); handleReset(); }}
              className={cn(
                "px-8 py-3.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 whitespace-nowrap",
                mode === 'try-on' ? "bg-luxury-ink text-luxury-gold shadow-2xl shadow-luxury-ink/20" : "text-luxury-ink/40 hover:text-luxury-ink"
              )}
            >
              Virtual Try-On
            </button>
            <button
              onClick={() => { setMode('video-ad'); handleReset(); }}
              className={cn(
                "px-8 py-3.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 whitespace-nowrap",
                mode === 'video-ad' ? "bg-luxury-ink text-luxury-gold shadow-2xl shadow-luxury-ink/20" : "text-luxury-ink/40 hover:text-luxury-ink"
              )}
            >
              Cinematic Video
            </button>
            <button
              onClick={() => { setMode('virtual-spin'); handleReset(); }}
              className={cn(
                "px-8 py-3.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 whitespace-nowrap",
                mode === 'virtual-spin' ? "bg-luxury-ink text-luxury-gold shadow-2xl shadow-luxury-ink/20" : "text-luxury-ink/40 hover:text-luxury-ink"
              )}
            >
              360° Virtual Spin
            </button>
          </div>
        </div>

        {/* API Key Warning for Video */}
        {mode === 'video-ad' && !hasApiKey && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto mb-12 p-6 bg-luxury-gold/10 border border-luxury-gold/20 rounded-3xl flex items-center justify-between"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-luxury-gold text-white p-3 rounded-2xl">
                <Key size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-luxury-ink">API Key Required for Video</p>
                <p className="text-xs text-luxury-ink/60">Cinematic generation requires a paid Google Cloud project key.</p>
              </div>
            </div>
            <button 
              onClick={handleSelectKey}
              className="px-6 py-2.5 bg-luxury-ink text-white rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-luxury-gold transition-colors"
            >
              Select Key
            </button>
          </motion.div>
        )}

        {/* Action Section */}
        <section className="mb-24">
          <AnimatePresence mode="wait">
            {!results && !tryOnResult && !videoAdResult && (
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                <div className={cn("grid gap-8", mode === 'try-on' ? "md:grid-cols-2" : "max-w-2xl mx-auto")}>
                  <div className="space-y-4">
                    <p className="text-center text-[10px] font-bold text-luxury-gold uppercase tracking-[0.3em]">
                      {mode === 'try-on' ? 'Step 1: Jewellery Image' : mode === 'video-ad' ? 'Upload Product Image' : 'Upload Jewellery'}
                    </p>
                    <UploadBox 
                      selectedFile={file} 
                      onFileSelect={setFile} 
                      onClear={() => setFile(null)} 
                      title={mode === 'try-on' ? "Jewellery Piece" : "Product Masterpiece"}
                    />
                  </div>

                  {mode === 'try-on' && (
                    <div className="space-y-4">
                      <p className="text-center text-[10px] font-bold text-luxury-gold uppercase tracking-[0.3em]">
                        Step 2: Your Photo
                      </p>
                      <UploadBox 
                        selectedFile={personFile} 
                        onFileSelect={setPersonFile} 
                        onClear={() => setPersonFile(null)} 
                        title="Your Portrait"
                      />
                    </div>
                  )}
                </div>

                {/* Brand Logo Watermarking Section */}
                <div className="max-w-2xl mx-auto space-y-4">
                  <p className="text-center text-[10px] font-bold text-luxury-gold uppercase tracking-[0.3em]">
                    Optional: Brand Logo Watermark
                  </p>
                  <UploadBox 
                    selectedFile={logoFile} 
                    onFileSelect={setLogoFile} 
                    onClear={() => setLogoFile(null)} 
                    title="Upload Brand Logo"
                  />
                  <p className="text-center text-[11px] text-luxury-ink/30 italic">
                    AI will naturally integrate your logo as a watermark or on packaging.
                  </p>
                </div>

                {mode === 'campaign' && file && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="max-w-4xl mx-auto space-y-12"
                  >
                    {/* Aspect Ratio Selection */}
                    <div className="luxury-card p-10">
                      <p className="text-center text-[11px] font-bold text-luxury-gold uppercase tracking-[0.2em] mb-8">
                        Select Aspect Ratio
                      </p>
                      <div className="flex flex-wrap justify-center gap-4">
                        {ASPECT_RATIOS.map((ratio) => (
                          <button
                            key={ratio.value}
                            onClick={() => setSelectedAspectRatio(ratio.value)}
                            className={cn(
                              "flex items-center space-x-3 px-8 py-4 rounded-2xl border transition-all duration-500",
                              selectedAspectRatio === ratio.value
                                ? "border-luxury-gold bg-luxury-gold/5 text-luxury-ink shadow-lg shadow-luxury-gold/5"
                                : "border-luxury-paper bg-white text-luxury-ink/40 hover:border-luxury-gold/30 hover:text-luxury-ink"
                            )}
                          >
                            <span className="text-xl">{ratio.icon}</span>
                            <span className="font-bold text-[13px] uppercase tracking-widest">{ratio.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Category Selection */}
                    <div className="luxury-card p-10">
                      <p className="text-center text-[11px] font-bold text-luxury-gold uppercase tracking-[0.2em] mb-8">
                        Select Campaign Types
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {CATEGORY_OPTIONS.map((cat) => (
                          <button
                            key={cat.id}
                            onClick={() => toggleCategory(cat.id)}
                            className={cn(
                              "relative p-8 rounded-[24px] border transition-all duration-500 text-left group",
                              selectedCategories.includes(cat.id)
                                ? "border-luxury-gold bg-luxury-gold/[0.03] shadow-inner"
                                : "border-luxury-paper bg-white hover:border-luxury-gold/30"
                            )}
                          >
                            <div className="flex justify-between items-start mb-4">
                              <span className={cn(
                                "font-display font-bold text-2xl",
                                selectedCategories.includes(cat.id) ? "text-luxury-ink" : "text-luxury-ink/40"
                              )}>
                                {cat.label}
                              </span>
                              {selectedCategories.includes(cat.id) && (
                                <div className="bg-luxury-gold text-white rounded-full p-1.5 shadow-lg shadow-luxury-gold/20">
                                  <Check size={16} />
                                </div>
                              )}
                            </div>
                            <p className="text-sm text-luxury-ink/40 font-light leading-relaxed">
                              {cat.description}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quantity Selection */}
                    <div className="luxury-card p-10 flex flex-col items-center">
                      <p className="text-[11px] font-bold text-luxury-gold uppercase tracking-[0.2em] mb-8">
                        Images per Category
                      </p>
                      <div className="flex items-center space-x-8 bg-luxury-paper/30 p-2 rounded-full border border-luxury-paper">
                        {[1, 2, 3].map((num) => (
                          <button
                            key={num}
                            onClick={() => setImagesPerCategory(num)}
                            className={cn(
                              "w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg transition-all duration-500",
                              imagesPerCategory === num
                                ? "bg-luxury-ink text-luxury-gold shadow-2xl shadow-luxury-ink/20 scale-110"
                                : "text-luxury-ink/30 hover:text-luxury-ink hover:bg-white"
                            )}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                      <p className="mt-8 text-[11px] text-luxury-ink/30 font-bold uppercase tracking-widest">
                        Total Assets: <span className="text-luxury-gold ml-2">{selectedCategories.length * imagesPerCategory}</span>
                      </p>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-20 flex flex-col items-center space-y-8">
            <AnimatePresence mode="wait">
              {isGenerating && progress && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-lg luxury-card p-12 flex flex-col items-center text-center relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-luxury-paper">
                    <motion.div 
                      className="bg-luxury-gold h-full"
                      initial={{ width: 0 }}
                      animate={{ width: progress.total > 0 ? `${(progress.current / progress.total) * 100}%` : '100%' }}
                    />
                  </div>

                  <div className="w-20 h-20 bg-luxury-ink rounded-3xl flex items-center justify-center text-luxury-gold mb-8 relative shadow-2xl shadow-luxury-ink/20">
                    {mode === 'video-ad' ? <Video className="animate-pulse" size={36} strokeWidth={1.5} /> : <Loader2 className="animate-spin" size={36} strokeWidth={1.5} />}
                    <div className="absolute -top-3 -right-3 bg-luxury-gold text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-lg">
                      {mode === 'video-ad' ? 'VEO' : 'AI'}
                    </div>
                  </div>
                  
                  <h3 className="text-3xl font-display font-bold text-luxury-ink mb-3">
                    {mode === 'video-ad' ? 'Directing Luxury' : 'Curating Excellence'}
                  </h3>
                  
                  <p className="text-sm text-luxury-ink/40 mb-10 font-light max-w-xs">
                    {mode === 'video-ad' ? 'Our cinematic engine is rendering your luxury video ad.' : 'Our neural networks are rendering high-fidelity assets for your collection.'}
                  </p>

                  <div className="w-full space-y-6">
                    <div className="flex justify-between items-end">
                      <div className="text-left">
                        <p className="text-[10px] font-bold text-luxury-gold uppercase tracking-[0.2em] mb-2">
                          Current Stage
                        </p>
                        <p className="text-lg font-display font-bold text-luxury-ink">
                          {progress.category}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-display font-bold text-luxury-gold">
                          {progress.total > 0 ? `${Math.round((progress.current / progress.total) * 100)}%` : '...'}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px] font-bold text-luxury-ink/30 uppercase tracking-widest border-t border-luxury-paper pt-4">
                      <span>{progress.angle}</span>
                      {mode === 'campaign' && <span>{progress.current} / {progress.total} Assets</span>}
                    </div>
                  </div>
                </motion.div>
              )}

              {!results && !tryOnResult && !videoAdResult && !isGenerating && (
                <motion.button
                  key="generate-btn"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={handleGenerate}
                  disabled={!file || (mode === 'campaign' && selectedCategories.length === 0) || (mode === 'try-on' && !personFile)}
                  className={cn(
                    "group relative px-16 py-6 rounded-full font-bold text-[13px] uppercase tracking-[0.3em] transition-all duration-700 flex items-center space-x-4",
                    (!file || (mode === 'campaign' && selectedCategories.length === 0) || (mode === 'try-on' && !personFile))
                      ? "bg-luxury-paper text-luxury-ink/20 cursor-not-allowed" 
                      : "bg-luxury-ink text-white hover:bg-luxury-gold hover:shadow-[0_20px_60px_rgba(212,175,55,0.3)] active:scale-95"
                  )}
                >
                  <span>{mode === 'campaign' ? 'Generate Campaign' : mode === 'video-ad' ? 'Generate Video Ad' : mode === 'virtual-spin' ? 'Generate 360° Spin' : 'Start Virtual Try-On'}</span>
                  <ArrowRight className="group-hover:translate-x-2 transition-transform duration-500" size={20} />
                </motion.button>
              )}

              {(results || tryOnResult || videoAdResult || spinResult) && (
                <motion.button
                  key="reset-btn"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={handleReset}
                  className="flex items-center space-x-3 text-luxury-ink/40 hover:text-luxury-gold transition-all duration-300 font-bold text-[11px] uppercase tracking-widest"
                >
                  <RefreshCw size={16} />
                  <span>New Collection</span>
                </motion.button>
              )}
            </AnimatePresence>

            {error && (
              <p className="text-red-500 text-sm font-medium">{error}</p>
            )}
          </div>
        </section>

        {/* Video Ad Result Section */}
        <AnimatePresence>
          {videoAdResult && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-5xl mx-auto mb-32"
            >
              <div className="flex flex-col items-center text-center mb-16">
                <h2 className="text-5xl font-display font-bold text-luxury-ink mb-4">Cinematic Masterpiece</h2>
                <div className="w-24 h-1 bg-luxury-gold mb-6" />
                <p className="text-[11px] text-luxury-gold font-bold uppercase tracking-[0.3em]">
                  High-End Luxury Video Ad
                </p>
              </div>

              <div className="space-y-8">
                <div className="luxury-card p-4 overflow-hidden group relative aspect-video bg-black">
                  <video 
                    src={videoAdResult.url} 
                    controls 
                    autoPlay 
                    loop 
                    className="w-full h-full object-contain rounded-[20px]"
                  />
                  <div className="absolute top-8 left-8">
                    <div className="bg-luxury-ink/80 backdrop-blur-md text-luxury-gold px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center space-x-2">
                      <Play size={12} fill="currentColor" />
                      <span>4K Cinematic Render</span>
                    </div>
                  </div>
                </div>

                <SocialMediaCard 
                  caption={videoAdResult.caption}
                  hashtags={videoAdResult.hashtags}
                  description={videoAdResult.description}
                  category="Cinematic Video Ad"
                  angle="Luxury Motion"
                  style="Cinematic advertisement"
                  onGenerated={(content) => setVideoAdResult(prev => prev ? { ...prev, ...content } : null)}
                  className="max-w-2xl mx-auto"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Try-On Result Section */}
        <AnimatePresence>
          {tryOnResult && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl mx-auto mb-32"
            >
              <div className="flex flex-col items-center text-center mb-16">
                <h2 className="text-5xl font-display font-bold text-luxury-ink mb-4">Your Virtual Fit</h2>
                <div className="w-24 h-1 bg-luxury-gold mb-6" />
                <p className="text-[11px] text-luxury-gold font-bold uppercase tracking-[0.3em]">
                  Personalized AI Rendering
                </p>
              </div>

              <div className="space-y-8">
                <div className="luxury-card p-4 md:p-12 overflow-hidden group">
                  <img 
                    src={tryOnResult.url} 
                    alt="Virtual Try-On Result" 
                    className="w-full h-auto rounded-[24px] shadow-2xl group-hover:scale-[1.02] transition-transform duration-1000"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <SocialMediaCard 
                  caption={tryOnResult.caption}
                  hashtags={tryOnResult.hashtags}
                  description={tryOnResult.description}
                  category="Virtual Try-On"
                  angle="Personalized Fit"
                  style="Real-life simulation"
                  onGenerated={(content) => setTryOnResult(prev => prev ? { ...prev, ...content } : null)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Spin Result Section */}
        <AnimatePresence>
          {spinResult && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-5xl mx-auto mb-32"
            >
              <div className="flex flex-col items-center text-center mb-16">
                <h2 className="text-5xl font-display font-bold text-luxury-ink mb-4">360° Interactive View</h2>
                <div className="w-24 h-1 bg-luxury-gold mb-6" />
                <p className="text-[11px] text-luxury-gold font-bold uppercase tracking-[0.3em]">
                  Interactive Product Experience
                </p>
              </div>

              <div className="space-y-8">
                <VirtualSpinViewer images={spinResult.images} />

                <SocialMediaCard 
                  caption={spinResult.caption}
                  hashtags={spinResult.hashtags}
                  description={spinResult.description}
                  category="360° Virtual Spin"
                  angle="All Angles"
                  style="Interactive 360-degree product view"
                  onGenerated={(content) => setSpinResult(prev => prev ? { ...prev, ...content } : null)}
                  className="max-w-2xl mx-auto"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Section */}
        <AnimatePresence>
          {results && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-24"
            >
              <div className="flex flex-col items-center text-center mb-16">
                <h2 className="text-5xl font-display font-bold text-luxury-ink mb-4">Your Collection</h2>
                <div className="w-24 h-1 bg-luxury-gold mb-6" />
                <p className="text-[11px] text-luxury-gold font-bold uppercase tracking-[0.3em]">
                  {results && Object.values(results as GenerationResults).reduce((acc, cat) => acc + cat.images.length, 0)} Assets Crafted
                </p>
              </div>

              <div className="space-y-32">
                {selectedCategories.includes('bridal') && (
                  <CategorySection 
                    title="The Bridal Edit" 
                    description="Ethereal Indian bridal aesthetics with cinematic lighting and traditional opulence."
                    style={CATEGORIES.find(c => c.id === 'bridal')?.style || ''}
                    images={results.bridal.images}
                    onUpdateImage={(index, content) => {
                      setResults(prev => {
                        if (!prev) return null;
                        const newImages = [...prev.bridal.images];
                        newImages[index] = { ...newImages[index], ...content };
                        return { ...prev, bridal: { ...prev.bridal, images: newImages } };
                      });
                    }}
                    error={results.bridal.error}
                  />
                )}
                
                {selectedCategories.includes('fashion') && (
                  <CategorySection 
                    title="Modern Muse" 
                    description="Sleek, contemporary fashion photography for the modern jewellery connoisseur."
                    style={CATEGORIES.find(c => c.id === 'fashion')?.style || ''}
                    images={results.fashion.images}
                    onUpdateImage={(index, content) => {
                      setResults(prev => {
                        if (!prev) return null;
                        const newImages = [...prev.fashion.images];
                        newImages[index] = { ...newImages[index], ...content };
                        return { ...prev, fashion: { ...prev.fashion, images: newImages } };
                      });
                    }}
                    error={results.fashion.error}
                  />
                )}
                
                {selectedCategories.includes('luxury') && (
                  <CategorySection 
                    title="Pure Essence" 
                    description="Minimalist product studies focusing on the raw beauty and craftsmanship of your pieces."
                    style={CATEGORIES.find(c => c.id === 'luxury')?.style || ''}
                    images={results.luxury.images}
                    onUpdateImage={(index, content) => {
                      setResults(prev => {
                        if (!prev) return null;
                        const newImages = [...prev.luxury.images];
                        newImages[index] = { ...newImages[index], ...content };
                        return { ...prev, luxury: { ...prev.luxury, images: newImages } };
                      });
                    }}
                    error={results.luxury.error}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State Skeleton */}
        {isGenerating && (
          <div className="space-y-12 opacity-50 pointer-events-none">
            <div className="h-10 w-64 bg-gray-200 rounded-lg animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="aspect-[4/5] bg-gray-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-luxury-paper py-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between space-y-10 md:space-y-0">
          <div className="flex items-center space-x-3">
            <Sparkles className="text-luxury-gold" size={24} />
            <span className="font-display font-bold text-2xl">JewelSnap</span>
          </div>
          
          <p className="text-[11px] text-luxury-ink/30 font-bold uppercase tracking-[0.2em]">
            © 2026 JewelSnap AI. Crafted for Excellence.
          </p>
          
          <div className="flex space-x-10 text-[11px] font-bold uppercase tracking-widest text-luxury-ink/40">
            <a href="#" className="hover:text-luxury-gold transition-colors">Privacy</a>
            <a href="#" className="hover:text-luxury-gold transition-colors">Terms</a>
            <a href="#" className="hover:text-luxury-gold transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
