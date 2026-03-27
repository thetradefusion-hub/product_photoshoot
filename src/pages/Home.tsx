import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles, Loader2, RefreshCw, ArrowRight, Check,
  Image as ImageIcon, Play, Video, Key, Layers, Shirt, RotateCw, Gem, X
} from 'lucide-react';
import { UploadBox } from '../components/UploadBox';
import { CategorySection } from '../components/CategorySection';
import { SocialMediaCard } from '../components/SocialMediaCard';
import { VirtualSpinViewer } from '../components/VirtualSpinViewer';
import {
  generateProductPhotos,
  generateCustomPhoto,
  detectProductType,
  virtualTryOn,
  generateCinematicVideo,
  generate360SpinImages,
  GenerationResults,
  AspectRatio,
  GeneratedImage,
  GeneratedVideo,
  SpinResult,
  CategoryResult,
  CATEGORIES,
  SocialMediaContent
} from '../services/aiService';
import { cn } from '../lib/utils';

const ASPECT_RATIOS: { label: string; value: AspectRatio; icon: string; description: string }[] = [
  { label: 'Square',    value: '1:1',  icon: '□', description: 'Instagram feed' },
  { label: 'Portrait',  value: '3:4',  icon: '▯', description: 'Product catalog' },
  { label: 'Landscape', value: '4:3',  icon: '▭', description: 'Banner ads' },
  { label: 'Story',     value: '9:16', icon: '📱', description: 'Stories & Reels' },
  { label: 'Wide',      value: '16:9', icon: '📺', description: 'YouTube & Web' },
];

const CATEGORY_OPTIONS = CATEGORIES.map(cat => ({
  id: cat.id,
  label: cat.name,
  description: cat.description,
}));

const MODES = [
  { id: 'campaign',      label: 'Campaign',    sublabel: 'Multi-Scene',   icon: Layers },
  { id: 'custom',        label: 'Custom',      sublabel: 'Prompt',        icon: Sparkles },
  { id: 'try-on',        label: 'Try-On',      sublabel: 'Virtual Fit',   icon: Shirt },
  { id: 'video-ad',      label: 'Video Ad',    sublabel: 'Cinematic',     icon: Video },
  { id: 'virtual-spin',  label: '360° Spin',   sublabel: 'Interactive',   icon: RotateCw },
] as const;
type Mode = typeof MODES[number]['id'];

export const Home: React.FC = () => {
  const [mode, setMode] = useState<Mode>('campaign');
  const [productType, setProductType] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GenerationResults | null>(null);
  const [tryOnResult, setTryOnResult] = useState<GeneratedImage | null>(null);
  const [videoAdResult, setVideoAdResult] = useState<GeneratedVideo | null>(null);
  const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
  const [customResult, setCustomResult] = useState<CategoryResult | null>(null);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') || '' : '';
  });
  const [error, setError] = useState<string | null>(null);
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>('1:1');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['studio', 'lifestyle', 'editorial']);
  const [imagesPerCategory, setImagesPerCategory] = useState<number>(3);
  const [progress, setProgress] = useState<{ current: number; total: number; category?: string; angle?: string } | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const modeTabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
        const hasKey = await (window as any).aistudio?.hasSelectedApiKey?.();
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

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomApiKey(val);
    if (typeof window !== 'undefined') {
      localStorage.setItem('gemini_api_key', val);
    }
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const readFileAsBase64 = (f: File): Promise<string> =>
    new Promise(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(f);
    });

  // Auto-detect product type when main file is selected
  const handleMainFileSelect = async (f: File) => {
    setFile(f);
    setProductType(''); // reset while detecting
    try {
      const base64 = await readFileAsBase64(f);
      const detected = await detectProductType(base64, f.type);
      setProductType(detected);
    } catch {
      setProductType('product');
    }
  };

  const handleGenerate = async () => {
    if (mode === 'campaign') {
      if (!file || selectedCategories.length === 0) return;
      setIsGenerating(true); setError(null); setResults(null);
      setProgress({ current: 0, total: selectedCategories.length * imagesPerCategory });
      try {
        const base64Image = await readFileAsBase64(file);
        const logoBase64 = logoFile ? await readFileAsBase64(logoFile) : undefined;
        const generatedResults = await generateProductPhotos(
          base64Image, file.type, selectedAspectRatio, selectedCategories, imagesPerCategory,
          (current, total, category, angle) => setProgress({ current, total, category, angle }),
          logoBase64,
          productType
        );
        setResults(generatedResults);
      } catch (err) {
        console.error(err); setError('Failed to generate images. Please try again.');
      } finally { setIsGenerating(false); setProgress(null); }

    } else if (mode === 'custom') {
      if (!file || !customPrompt.trim()) return;
      setIsGenerating(true); setError(null); setCustomResult(null);
      setProgress({ current: 0, total: 1, category: 'Custom Vision', angle: 'Drafting…' });
      try {
        const base64Image = await readFileAsBase64(file);
        const logoBase64 = logoFile ? await readFileAsBase64(logoFile) : undefined;
        const result = await generateCustomPhoto(
          base64Image, file.type, customPrompt, selectedAspectRatio,
          (stage) => setProgress({ current: 0, total: 1, category: 'Custom Vision', angle: stage }),
          logoBase64,
          productType
        );
        setCustomResult(result);
      } catch (err) {
        console.error(err); setError('Failed to generate custom image. Please try again.');
      } finally { setIsGenerating(false); setProgress(null); }

    } else if (mode === 'try-on') {
      if (!file || !personFile) return;
      setIsGenerating(true); setError(null); setTryOnResult(null);
      setProgress({ current: 0, total: 1, category: 'Virtual Try-On', angle: 'Fitting…' });
      try {
        const jewelleryBase64 = await readFileAsBase64(file);
        const personBase64 = await readFileAsBase64(personFile);
        const logoBase64 = logoFile ? await readFileAsBase64(logoFile) : undefined;
        const result = await virtualTryOn(
          jewelleryBase64, personBase64, file.type,
          (current, total, stage) => setProgress({ current, total, category: 'Virtual Try-On', angle: stage }),
          logoBase64,
          productType
        );
        setTryOnResult(result);
      } catch (err) {
        console.error(err); setError('Failed to process try-on. Please try again.');
      } finally { setIsGenerating(false); setProgress(null); }

    } else if (mode === 'video-ad') {
      if (!file) return;
      if (!hasApiKey && !customApiKey) { handleSelectKey(); return; }
      setIsGenerating(true); setError(null); setVideoAdResult(null);
      setProgress({ current: 0, total: 1, category: 'Cinematic Video', angle: 'Initializing…' });
      try {
        const base64Image = await readFileAsBase64(file);
        const logoBase64 = logoFile ? await readFileAsBase64(logoFile) : undefined;
        const result = await generateCinematicVideo(
          base64Image, file.type,
          stage => setProgress({ current: 0, total: 1, category: 'Cinematic Video', angle: stage }),
          logoBase64,
          productType
        );
        setVideoAdResult(result);
      } catch (err: any) {
        console.error(err);
        if (err.message?.includes('Requested entity was not found')) {
          setHasApiKey(false);
          setError('API Key session expired. Please select your API key again.');
        } else {
          setError('Failed to generate video ad. Please try again.');
        }
      } finally { setIsGenerating(false); setProgress(null); }

    } else if (mode === 'virtual-spin') {
      if (!file) return;
      setIsGenerating(true); setError(null); setSpinResult(null);
      setProgress({ current: 0, total: 12, category: '360° Virtual Spin', angle: 'Initializing…' });
      try {
        const base64Image = await readFileAsBase64(file);
        const logoBase64 = logoFile ? await readFileAsBase64(logoFile) : undefined;
        const result = await generate360SpinImages(
          base64Image, file.type,
          (current, total) => setProgress({ current, total, category: '360° Virtual Spin', angle: `Capturing Angle ${current}/${total}` }),
          logoBase64,
          productType
        );
        setSpinResult(result);
      } catch (err) {
        console.error(err); setError('Failed to generate 360 spin. Please try again.');
      } finally { setIsGenerating(false); setProgress(null); }
    }
  };

  const handleReset = () => {
    setFile(null); setPersonFile(null); setLogoFile(null);
    setResults(null); setTryOnResult(null); setVideoAdResult(null); setSpinResult(null); setCustomResult(null);
    setError(null); setProgress(null); setProductType(''); setCustomPrompt('');
  };

  const handleModeSwitch = (m: Mode) => { setMode(m); handleReset(); };

  const hasResult = !!(results || tryOnResult || videoAdResult || spinResult || customResult);
  const isDisabled = !file
    || (mode === 'campaign' && selectedCategories.length === 0)
    || (mode === 'custom' && !customPrompt.trim())
    || (mode === 'try-on' && !personFile);

  const currentModeInfo = MODES.find(m => m.id === mode)!;
  const generateLabel =
    mode === 'campaign' ? 'Generate Campaign'
    : mode === 'custom' ? 'Generate Vision'
    : mode === 'video-ad' ? 'Generate Video Ad'
    : mode === 'virtual-spin' ? 'Generate 360° Spin'
    : 'Start Virtual Try-On';

  return (
    <div className="min-h-screen text-pixora-dark">
      {/* ── Header ─────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-pixora-dark border-b border-white/5 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2 md:space-x-3 group cursor-pointer">
            <div className="relative">
              <div className="w-9 h-9 md:w-11 md:h-11 bg-pixora-primary rounded-xl flex items-center justify-center text-white shadow-xl shadow-pixora-primary/20 group-hover:scale-105 transition-all duration-500">
                <Sparkles className="w-4 h-4 md:w-[22px] md:h-[22px]" strokeWidth={1.5} />
              </div>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-lg md:text-xl font-display font-bold tracking-tight text-white">Pixora AI</span>
              <span className="text-[7px] md:text-[9px] font-bold uppercase tracking-[0.22em] text-white/40">
                Business Solutions
              </span>
            </div>
          </div>

          {/* Nav */}
          <nav className="hidden lg:flex items-center space-x-8 text-[12px] font-semibold uppercase tracking-widest text-white/50">
            {['Process', 'Showcase', 'Enterprise'].map(item => (
              <a key={item} href="#"
                className="relative hover:text-pixora-primary transition-colors duration-300 after:absolute after:-bottom-1 after:left-0 after:w-0 after:h-[1.5px] after:bg-pixora-primary after:transition-all after:duration-300 hover:after:w-full"
              >
                {item}
              </a>
            ))}
          </nav>

          {/* CTA */}
          <button
            onClick={() => setShowApiKeyModal(true)}
            className="btn-shimmer relative px-5 py-2.5 md:px-8 md:py-3 rounded-xl font-bold text-[10px] md:text-[11px] uppercase tracking-widest text-white transition-all duration-500 active:scale-95 bg-pixora-primary shadow-lg shadow-pixora-primary/20"
          >
            Settings
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-28">
        {/* ── Hero ───────────────────────────────────── */}
        <div className="text-center mb-20 relative">
          {/* Background orbs */}
          <div className="absolute top-[-40px] md:top-[-60px] left-1/2 -translate-x-1/2 w-full md:w-[600px] h-[300px] pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
            <div className="orb absolute top-0 -left-10 md:left-1/4 w-48 h-48 md:w-72 md:h-72 opacity-30"
              style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.3) 0%, transparent 70%)' }} />
            <div className="orb absolute top-10 -right-10 md:right-1/4 w-32 h-32 md:w-48 md:h-48 opacity-20"
              style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.25) 0%, transparent 70%)', animationDelay: '2s' }} />
          </div>

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full border border-pixora-primary/20 bg-pixora-primary/5 text-[10px] font-bold uppercase tracking-[0.22em] mb-10 shadow-sm"
            >
              <span className="w-2 h-2 rounded-full bg-pixora-primary animate-pulse" />
              <span className="text-pixora-primary">Business Professional AI</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-[2.2rem] leading-[1.1] md:text-6xl lg:text-8xl font-display font-bold text-pixora-dark mb-4 md:mb-6 md:leading-[1.02] text-balance"
            >
              Scale Your <br />
              <span className="text-pixora-primary">Product Growth</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="text-sm md:text-lg text-pixora-dark/45 max-w-xl mx-auto font-light leading-relaxed mb-8 md:mb-10 px-2"
            >
              Generate studio-quality marketing assets in seconds.
              Trusted by high-growth brands for professional commerce.
            </motion.p>


          </div>
        </div>

        {/* ── Custom API Key Input ───────────────────────────── */}
        <div className="flex justify-center mb-8">
          <div className="relative group w-full max-w-[320px]">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Key size={14} className="text-pixora-primary/70" />
            </div>
            <input
              type="password"
              placeholder="Paste your Gemini API Key (Optional)..."
              value={customApiKey}
              onChange={handleApiKeyChange}
              className="w-full bg-white/60 backdrop-blur-md border border-pixora-surface rounded-full py-2.5 pl-10 pr-4 text-[11px] md:text-[12px] font-mono text-pixora-dark placeholder:text-pixora-dark/40 focus:outline-none focus:ring-1 focus:ring-pixora-primary/40 focus:border-pixora-primary/40 transition-all duration-300 shadow-sm"
              title="Your API key is saved locally in your browser."
            />
          </div>
        </div>

        {/* ── Mode Switcher ───────────────────────────── */}
        <div className="flex justify-center mb-14">
          <div
            ref={modeTabsRef}
            className="relative flex items-center bg-white/70 backdrop-blur-md border border-pixora-surface rounded-2xl p-1 shadow-lg shadow-black/[0.04] overflow-x-auto max-w-full hide-scrollbar snap-x"
          >
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleModeSwitch(m.id)}
                  className={cn(
                    'relative flex items-center gap-2 md:gap-2.5 px-4 md:px-6 py-2.5 md:py-3 rounded-xl text-[10px] md:text-[11px] font-bold uppercase tracking-wider transition-all duration-400 whitespace-nowrap z-10 shrink-0',
                    active
                      ? 'text-pixora-primary'
                      : 'text-pixora-dark/40 hover:text-pixora-dark hover:bg-pixora-surface/60'
                  )}
                >
                  {active && (
                    <motion.div
                      layoutId="mode-tab-bg"
                      className="absolute inset-0 rounded-xl z-[-1]"
                      style={{
                        background: 'linear-gradient(135deg, #020617 60%, #1E1B4B 100%)',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.2), 0 0 0 1px rgba(124,58,237,0.15)',
                      }}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icon size={14} className="scale-90 md:scale-100" strokeWidth={active ? 2 : 1.5} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── API Key Warning ─────────────────────────── */}
        <AnimatePresence>
          {mode === 'video-ad' && !hasApiKey && !customApiKey && (
            <motion.div
              key="apikey-warning"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl mx-auto mb-10 p-5 glass rounded-2xl flex items-center justify-between border border-pixora-primary/20"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-pixora-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-pixora-primary/25 shrink-0">
                  <Key size={18} />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-pixora-dark">API Key Required for Video</p>
                  <p className="text-[11px] text-pixora-dark/50 mt-0.5">Cinematic generation requires a paid Google Cloud project key.</p>
                </div>
              </div>
              <button
                onClick={handleSelectKey}
                className="btn-shimmer px-5 py-2 bg-pixora-dark text-pixora-primary rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-pixora-primary hover:text-white transition-all duration-400 ml-4 shrink-0"
              >
                Select Key
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Action Section ──────────────────────────── */}
        <section className="mb-20">
          <AnimatePresence mode="wait">
            {!results && !tryOnResult && !videoAdResult && !spinResult && (
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-10"
              >
                {/* Upload boxes */}
                  <div className="space-y-4">
                    <p className="text-center text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">
                      {mode === 'try-on' ? 'Step 1 · Product Image' : mode === 'video-ad' ? 'Upload Product' : 'Upload Your Product'}
                    </p>
                    <UploadBox
                      selectedFile={file}
                      onFileSelect={handleMainFileSelect}
                      onClear={() => { setFile(null); setProductType(''); }}
                      title="Drop Your Product Here"
                    />
                    {/* Product type detection badge */}
                    {file && (
                      <div className="flex justify-center">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-pixora-surface rounded-full shadow-sm">
                          {productType ? (
                            <>
                              <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                              <span className="text-[10px] font-semibold text-pixora-dark/60 uppercase tracking-wider">
                                Detected: <span className="text-pixora-primary font-bold">{productType}</span>
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="w-1.5 h-1.5 bg-pixora-primary/50 rounded-full animate-pulse" />
                              <span className="text-[10px] font-medium text-pixora-dark/40">Identifying product…</span>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {mode === 'try-on' && (
                    <div className="space-y-3">
                      <p className="text-center text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">
                        Step 2 · Person / Model Photo
                      </p>
                      <UploadBox
                        selectedFile={personFile}
                        onFileSelect={setPersonFile}
                        onClear={() => setPersonFile(null)}
                        title="Your Model Portrait"
                      />
                    </div>
                  )}
                
                {/* Brand Logo section — compact */}
                <div className="max-w-2xl mx-auto">
                  <div
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 px-4 py-3 sm:px-5 sm:py-3.5 bg-white border border-pixora-surface rounded-2xl shadow-sm hover:border-pixora-primary/30 transition-all duration-300 cursor-pointer group"
                    onClick={() => !logoFile && (document.getElementById('logo-file-input') as HTMLInputElement)?.click()}
                  >
                    <input
                      id="logo-file-input"
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={e => { const f = e.target.files?.[0]; if (f) setLogoFile(f); }}
                    />
                    {/* Icon */}
                    <div className="w-9 h-9 rounded-xl bg-pixora-surface flex items-center justify-center text-pixora-primary shrink-0 group-hover:bg-pixora-primary/10 transition-colors duration-300">
                      <ImageIcon size={16} strokeWidth={1.5} />
                    </div>
                    {/* Label */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.22em]">
                        Optional · Brand Logo Watermark
                      </p>
                      {logoFile ? (
                        <p className="text-[12px] font-medium text-luxury-ink truncate mt-0.5">{logoFile.name}</p>
                      ) : (
                        <p className="text-[11px] text-luxury-ink/35 mt-0.5">
                          AI naturally integrates it as a watermark — <span className="text-pixora-primary font-semibold">browse</span>
                        </p>
                      )}
                    </div>
                    {/* Clear / upload badge */}
                    <div className="w-full sm:w-auto flex justify-end mt-1 sm:mt-0">
                      {logoFile ? (
                        <button
                          onClick={e => { e.stopPropagation(); setLogoFile(null); }}
                          className="shrink-0 w-7 h-7 rounded-full bg-pixora-surface hover:bg-red-50 hover:text-red-400 text-pixora-dark/40 flex items-center justify-center transition-all duration-200"
                        >
                          <X size={13} />
                        </button>
                      ) : (
                        <span className="shrink-0 px-3 py-1 bg-pixora-surface rounded-full text-[10px] font-bold text-pixora-dark/35 uppercase tracking-widest group-hover:bg-pixora-primary/10 group-hover:text-pixora-primary transition-all duration-300">
                          Upload
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Campaign Options */}
                <AnimatePresence>
                  {mode === 'campaign' && file && (
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -16 }}
                      className="max-w-4xl mx-auto space-y-6"
                    >
                      {/* Aspect Ratio */}
                      <div className="pixora-card p-5 md:p-8">
                        <p className="text-center text-[10px] font-bold text-pixora-primary uppercase tracking-[0.25em] mb-4 md:mb-6">
                          Aspect Ratio
                        </p>
                        <div className="flex overflow-x-auto pb-4 md:pb-0 snap-x hide-scrollbar justify-start md:justify-center gap-2.5 md:gap-3 px-1 md:px-0">
                          {ASPECT_RATIOS.map(ratio => (
                            <button
                              key={ratio.value}
                              onClick={() => setSelectedAspectRatio(ratio.value)}
                              className={cn(
                                'group flex flex-col items-center gap-1.5 px-6 py-4 rounded-2xl border transition-all duration-400',
                                selectedAspectRatio === ratio.value
                                  ? 'pixora-glow-card'
                                  : 'border-pixora-surface bg-white text-pixora-dark/40 hover:border-pixora-primary/30 hover:text-pixora-dark hover:-translate-y-0.5'
                              )}
                            >
                              <span className="text-xl">{ratio.icon}</span>
                              <span className="font-bold text-[11px] uppercase tracking-widest">
                                {ratio.label}
                              </span>
                              <span className={cn('text-[9px] font-medium', selectedAspectRatio === ratio.value ? 'text-pixora-primary/70' : 'text-pixora-dark/25')}>
                                {ratio.description}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Category Selection */}
                      <div className="pixora-card p-8">
                        <p className="text-center text-[10px] font-bold text-pixora-primary uppercase tracking-[0.25em] mb-6">
                          Campaign Style
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {CATEGORY_OPTIONS.map(cat => {
                            const selected = selectedCategories.includes(cat.id);
                            return (
                              <button
                                key={cat.id}
                                onClick={() => toggleCategory(cat.id)}
                                className={cn(
                                  'relative p-6 rounded-2xl border text-left group transition-all duration-400',
                                  selected
                                    ? 'pixora-glow-card'
                                    : 'border-pixora-surface bg-white hover:border-pixora-primary/30 hover:-translate-y-0.5'
                                )}
                              >
                                {/* Gradient top bar when selected */}
                                {selected && (
                                  <div className="absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl"
                                    style={{ background: 'linear-gradient(to right, #5B21B6, #7C3AED, #06B6D4)' }}
                                  />
                                )}
                                <div className="flex justify-between items-start mb-3">
                                  <span className={cn(
                                    'font-display font-bold text-lg leading-tight',
                                    selected ? 'text-pixora-dark' : 'text-pixora-dark/40'
                                  )}>
                                    {cat.label}
                                  </span>
                                  <div className={cn(
                                    'w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 shrink-0',
                                    selected
                                      ? 'bg-pixora-primary text-white shadow-lg shadow-pixora-primary/25'
                                      : 'border-2 border-pixora-surface'
                                  )}>
                                    {selected && <Check size={13} />}
                                  </div>
                                </div>
                                <p className="text-[11px] text-pixora-dark/40 font-light leading-relaxed">
                                  {cat.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Images per category */}
                      <div className="pixora-card p-8 flex flex-col items-center">
                        <p className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.25em] mb-6">
                          Images per Category
                        </p>
                        <div className="flex items-center gap-3 bg-pixora-surface/40 p-2 rounded-full border border-pixora-surface">
                          {[1, 2, 3].map(num => (
                            <button
                              key={num}
                              onClick={() => setImagesPerCategory(num)}
                              className={cn(
                                'w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg transition-all duration-400',
                                imagesPerCategory === num
                                  ? 'text-pixora-primary shadow-xl scale-105'
                                  : 'text-pixora-dark/30 hover:text-pixora-dark hover:bg-white'
                              )}
                              style={imagesPerCategory === num ? {
                                background: 'linear-gradient(135deg, #020617, #1E1B4B)',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.2), 0 0 0 1px rgba(124,58,237,0.15)',
                              } : {}}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                        <p className="mt-6 text-[11px] text-pixora-dark/30 font-bold uppercase tracking-widest">
                          Total Assets:{' '}
                          <span className="text-gradient-pixora ml-1 text-lg font-display">
                            {selectedCategories.length * imagesPerCategory}
                          </span>
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* ── Custom Prompt Textarea ── */}
                <AnimatePresence>
                  {mode === 'custom' && file && (
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -16 }}
                      className="max-w-4xl mx-auto space-y-6"
                    >
                      {/* Aspect Ratio */}
                      <div className="pixora-card p-5 md:p-8">
                        <p className="text-center text-[10px] font-bold text-pixora-primary uppercase tracking-[0.25em] mb-4 md:mb-6">
                          Aspect Ratio
                        </p>
                        <div className="flex overflow-x-auto pb-4 md:pb-0 snap-x hide-scrollbar justify-start md:justify-center gap-2.5 md:gap-3 px-1 md:px-0">
                          {ASPECT_RATIOS.map(ratio => (
                            <button
                              key={ratio.value}
                              onClick={() => setSelectedAspectRatio(ratio.value)}
                              className={cn(
                                'group flex flex-col items-center gap-1.5 px-6 py-4 rounded-2xl border transition-all duration-400',
                                selectedAspectRatio === ratio.value
                                  ? 'pixora-glow-card'
                                  : 'border-pixora-surface bg-white text-pixora-dark/40 hover:border-pixora-primary/30 hover:text-pixora-dark hover:-translate-y-0.5'
                              )}
                            >
                              <span className="text-xl">{ratio.icon}</span>
                              <span className="font-bold text-[11px] uppercase tracking-widest">
                                {ratio.label}
                              </span>
                              <span className={cn('text-[9px] font-medium', selectedAspectRatio === ratio.value ? 'text-pixora-primary/70' : 'text-pixora-dark/25')}>
                                {ratio.description}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="pixora-card p-5 md:p-8">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <p className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.25em]">Creative Vision</p>
                            <p className="text-[12px] text-pixora-dark/50 mt-1">Describe exactly how you want your product photographed.</p>
                          </div>
                          <Sparkles className="text-pixora-primary opacity-50" size={20} />
                        </div>
                        <textarea
                          value={customPrompt}
                          onChange={(e) => setCustomPrompt(e.target.value)}
                          placeholder="e.g. Floating in a zero-gravity environment surrounded by glowing neon pink rings and mist, highly detailed, 8k resolution, cinematic lighting..."
                          className="w-full bg-white/50 border border-pixora-surface rounded-2xl p-4 text-[13px] md:text-[15px] font-light text-pixora-dark placeholder:text-pixora-dark/25 focus:outline-none focus:ring-1 focus:ring-pixora-primary/50 focus:border-pixora-primary/50 transition-all duration-300 resize-none h-32"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Generate / Progress / Reset ──────────── */}
          <div className="mt-14 flex flex-col items-center gap-6">
            <AnimatePresence mode="wait">
              {/* Progress card */}
              {isGenerating && progress && (
                <motion.div
                  key="progress"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="w-full max-w-md pixora-card p-6 md:p-10 flex flex-col items-center text-center relative overflow-hidden mx-4 md:mx-0"
                >
                  {/* Top shimmer bar */}
                  <div className="absolute top-0 left-0 w-full h-1 bg-pixora-surface overflow-hidden rounded-t-[28px]">
                    <div
                      className="progress-shimmer h-full rounded-full transition-all duration-700"
                      style={{ width: progress.total > 0 ? `${(progress.current / progress.total) * 100}%` : '100%' }}
                    />
                  </div>

                  {/* Orbit loader */}
                  <div className="relative w-24 h-24 mb-8 flex items-center justify-center">
                    <div className="w-20 h-20 rounded-[22px] flex items-center justify-center text-pixora-primary shadow-2xl shadow-pixora-dark/20"
                      style={{ background: 'linear-gradient(135deg, #020617, #1E1B4B)' }}>
                      {mode === 'video-ad'
                        ? <Video className="animate-pulse" size={32} strokeWidth={1.5} />
                        : <Loader2 className="animate-spin" size={32} strokeWidth={1.5} />
                      }
                    </div>
                    <div className="absolute inset-0 orbit-loader" />
                    <div className="absolute -top-2 -right-2 px-2.5 py-1 bg-pixora-primary text-white text-[9px] font-bold rounded-full shadow-lg">
                      {mode === 'video-ad' ? 'VEO' : 'AI'}
                    </div>
                  </div>

                  <h3 className="text-2xl font-display font-bold text-pixora-dark mb-2">
                    {mode === 'video-ad' ? 'Directing Pixora' : 'Curating Excellence'}
                  </h3>
                  <p className="text-[13px] text-pixora-dark/40 mb-8 font-light max-w-xs leading-relaxed">
                    {mode === 'video-ad'
                      ? 'Our cinematic engine is rendering your Pixora video ad.'
                      : 'Our neural networks are rendering high-fidelity assets for your collection.'}
                  </p>

                  <div className="w-full space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="text-left">
                        <p className="text-[9px] font-bold text-pixora-primary uppercase tracking-[0.2em] mb-1.5">Current Stage</p>
                        <p className="text-[15px] font-bold text-pixora-dark">{progress.category}</p>
                      </div>
                      <p className="text-2xl font-display font-bold text-gradient-pixora">
                        {progress.total > 0 ? `${Math.round((progress.current / progress.total) * 100)}%` : '…'}
                      </p>
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-pixora-dark/25 uppercase tracking-widest border-t border-pixora-surface pt-4">
                      <span>{progress.angle}</span>
                      {mode === 'campaign' && <span>{progress.current} / {progress.total} Assets</span>}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Generate button */}
              {!results && !tryOnResult && !videoAdResult && !spinResult && !isGenerating && (
                <motion.button
                  key="generate-btn"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  onClick={handleGenerate}
                  disabled={isDisabled}
                  className={cn(
                    'btn-shimmer group relative px-8 py-4 md:px-14 md:py-5 rounded-full font-bold text-[10px] md:text-[12px] uppercase tracking-[0.2em] md:tracking-[0.28em] transition-all duration-600 flex items-center gap-3 md:gap-4',
                    isDisabled
                      ? 'bg-pixora-surface text-pixora-dark/20 cursor-not-allowed shadow-none'
                      : 'text-white active:scale-95'
                  )}
                  style={!isDisabled ? {
                    background: 'linear-gradient(135deg, #020617 0%, #1E1B4B 50%, #0F172A 100%)',
                    backgroundSize: '200% 100%',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(124,58,237,0.12)',
                  } : {}}
                  onMouseEnter={e => {
                    if (!isDisabled) {
                      (e.currentTarget as HTMLElement).style.boxShadow =
                        '0 8px 32px rgba(0,0,0,0.2), 0 0 40px rgba(124,58,237,0.28), 0 0 0 1px rgba(124,58,237,0.2)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isDisabled) {
                      (e.currentTarget as HTMLElement).style.boxShadow =
                        '0 8px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(124,58,237,0.12)';
                    }
                  }}
                >
                  {!isDisabled ? (
                    <>
                      <Sparkles size={16} className="text-pixora-primary" />
                      <span className="text-pixora-primary">{generateLabel}</span>
                      <ArrowRight size={16} className="text-pixora-primary group-hover:translate-x-1.5 transition-transform duration-400" />
                    </>
                  ) : (
                    <span>{generateLabel}</span>
                  )}
                </motion.button>
              )}

              {/* Reset button */}
              {hasResult && (
                <motion.button
                  key="reset-btn"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onClick={handleReset}
                  className="flex items-center gap-2.5 text-pixora-dark/35 hover:text-pixora-primary transition-all duration-300 font-bold text-[11px] uppercase tracking-widest group"
                >
                  <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
                  <span>New Collection</span>
                </motion.button>
              )}
            </AnimatePresence>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3 px-5 py-3 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-[13px] font-medium"
                >
                  <span className="w-2 h-2 bg-red-400 rounded-full shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* ── Video Ad Result ────────────────────────── */}
        <AnimatePresence>
          {videoAdResult && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-5xl mx-auto mb-28"
            >
              <div className="flex flex-col items-center text-center mb-12">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-5 h-px bg-pixora-primary/40" />
                  <span className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">Cinematic Pixora Video Ad</span>
                  <div className="w-5 h-px bg-pixora-primary/40" />
                </div>
                <h2 className="text-3xl md:text-5xl font-display font-bold text-pixora-dark mb-4">Cinematic Masterpiece</h2>
                <div className="w-12 md:w-16 h-[3px] rounded-full" style={{ background: 'linear-gradient(to right, #5B21B6, #7C3AED, #06B6D4)' }} />
              </div>
              <div className="space-y-6">
                <div className="pixora-card p-2 md:p-3 overflow-hidden group relative aspect-video bg-slate-900">
                  <video
                    src={videoAdResult.url}
                    controls autoPlay loop
                    className="w-full h-full object-contain rounded-[22px]"
                  />
                  <div className="absolute top-6 left-6">
                    <div className="glass-dark text-pixora-primary px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                      <Play size={11} fill="currentColor" />
                      <span>4K Cinematic Render</span>
                    </div>
                  </div>
                </div>
                <SocialMediaCard
                  caption={videoAdResult.caption} hashtags={videoAdResult.hashtags}
                  description={videoAdResult.description} category="Cinematic Video Ad"
                  angle="Pixora Motion" style="Cinematic advertisement"
                  onGenerated={content => setVideoAdResult(prev => prev ? { ...prev, ...content } : null)}
                  className="max-w-2xl mx-auto"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Try-On Result ──────────────────────────── */}
        <AnimatePresence>
          {tryOnResult && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl mx-auto mb-28"
            >
              <div className="flex flex-col items-center text-center mb-12">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-5 h-px bg-pixora-primary/40" />
                  <span className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">Personalized AI Rendering</span>
                  <div className="w-5 h-px bg-pixora-primary/40" />
                </div>
                <h2 className="text-3xl md:text-5xl font-display font-bold text-pixora-dark mb-4">Your Virtual Fit</h2>
                <div className="w-12 md:w-16 h-[3px] rounded-full" style={{ background: 'linear-gradient(to right, #5B21B6, #7C3AED, #06B6D4)' }} />
              </div>
              <div className="space-y-6">
                <div className="pixora-card p-4 md:p-10 overflow-hidden group">
                  <img
                    src={tryOnResult.url} alt="Virtual Try-On Result"
                    className="w-full h-auto rounded-[20px] shadow-2xl group-hover:scale-[1.015] transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <SocialMediaCard
                  caption={tryOnResult.caption} hashtags={tryOnResult.hashtags}
                  description={tryOnResult.description} category="Virtual Try-On"
                  angle="Personalized Fit" style="Real-life simulation"
                  onGenerated={content => setTryOnResult(prev => prev ? { ...prev, ...content } : null)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Spin Result ────────────────────────────── */}
        <AnimatePresence>
          {spinResult && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-5xl mx-auto mb-28"
            >
              <div className="flex flex-col items-center text-center mb-12">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-5 h-px bg-pixora-primary/40" />
                  <span className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">Interactive Product Experience</span>
                  <div className="w-5 h-px bg-pixora-primary/40" />
                </div>
                <h2 className="text-3xl md:text-5xl font-display font-bold text-pixora-dark mb-4">360° Interactive View</h2>
                <div className="w-12 md:w-16 h-[3px] rounded-full" style={{ background: 'linear-gradient(to right, #5B21B6, #7C3AED, #06B6D4)' }} />
              </div>
              <div className="space-y-6">
                <VirtualSpinViewer images={spinResult.images} />
                <SocialMediaCard
                  caption={spinResult.caption} hashtags={spinResult.hashtags}
                  description={spinResult.description} category="360° Virtual Spin"
                  angle="All Angles" style="Interactive 360-degree product view"
                  onGenerated={content => setSpinResult(prev => prev ? { ...prev, ...content } : null)}
                  className="max-w-2xl mx-auto"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Campaign Results ───────────────────────── */}
        <AnimatePresence>
          {results && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-20"
            >
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-px bg-pixora-primary/40" />
                  <span className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">
                    {Object.values(results as GenerationResults).reduce((a, c) => a + c.images.length, 0)} Assets Crafted
                  </span>
                  <div className="w-8 h-px bg-pixora-primary/40" />
                </div>
                <h2 className="text-4xl md:text-5xl font-display font-bold text-pixora-dark mb-4">Your Collection</h2>
                <div className="w-12 md:w-16 h-[3px] rounded-full" style={{ background: 'linear-gradient(to right, #5B21B6, #7C3AED, #06B6D4)' }} />
              </div>

              <div className="space-y-16 md:space-y-28">
                {selectedCategories.includes('studio') && (
                  <CategorySection
                    title="Studio Showcase"
                    description="Crisp, clean studio photography highlighting every detail."
                    style={CATEGORIES.find(c => c.id === 'studio')?.style || ''}
                    images={results.studio.images}
                    productType={productType}
                    onUpdateImage={(index, content) => {
                      setResults(prev => {
                        if (!prev) return null;
                        const newImages = [...prev.studio.images];
                        newImages[index] = { ...newImages[index], ...content };
                        return { ...prev, studio: { ...prev.studio, images: newImages } };
                      });
                    }}
                    error={results.studio.error}
                  />
                )}
                {selectedCategories.includes('lifestyle') && (
                  <CategorySection
                    title="Lifestyle Context"
                    description="Product placed in its natural, aspirational environment."
                    style={CATEGORIES.find(c => c.id === 'lifestyle')?.style || ''}
                    images={results.lifestyle.images}
                    productType={productType}
                    onUpdateImage={(index, content) => {
                      setResults(prev => {
                        if (!prev) return null;
                        const newImages = [...prev.lifestyle.images];
                        newImages[index] = { ...newImages[index], ...content };
                        return { ...prev, lifestyle: { ...prev.lifestyle, images: newImages } };
                      });
                    }}
                    error={results.lifestyle.error}
                  />
                )}
                {selectedCategories.includes('editorial') && (
                  <CategorySection
                    title="Creative Editorial"
                    description="High-end magazine-worthy composition and Pixora brand aesthetic."
                    style={CATEGORIES.find(c => c.id === 'editorial')?.style || ''}
                    images={results.editorial.images}
                    productType={productType}
                    onUpdateImage={(index, content) => {
                      setResults(prev => {
                        if (!prev) return null;
                        const newImages = [...prev.editorial.images];
                        newImages[index] = { ...newImages[index], ...content };
                        return { ...prev, editorial: { ...prev.editorial, images: newImages } };
                      });
                    }}
                    error={results.editorial.error}
                  />
                )}
              </div>
            </motion.div>
          )}

          {/* ── Custom Vision Results ──────────────────────── */}
          {customResult && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-20 max-w-4xl mx-auto"
            >
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-px bg-pixora-primary/40" />
                  <span className="text-[10px] font-bold text-pixora-primary uppercase tracking-[0.3em]">
                    Custom Generation Complete
                  </span>
                  <div className="w-8 h-px bg-pixora-primary/40" />
                </div>
                <h2 className="text-4xl md:text-5xl font-display font-bold text-pixora-dark mb-4">Your Vision</h2>
                <div className="w-12 md:w-16 h-[3px] rounded-full" style={{ background: 'linear-gradient(to right, #5B21B6, #7C3AED, #06B6D4)' }} />
              </div>

              <CategorySection
                title="Bespoke Asset"
                description={customPrompt}
                style="Custom User Vision"
                images={customResult.images}
                productType={productType}
                onUpdateImage={(index, content) => {
                  setCustomResult(prev => {
                    if (!prev) return null;
                    const newImages = [...prev.images];
                    newImages[index] = { ...newImages[index], ...content };
                    return { ...prev, images: newImages };
                  });
                }}
                error={customResult.error}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Footer ────────────────────────────────────── */}
      <footer
        className="mt-8 border-t border-pixora-surface/80"
        style={{ background: 'linear-gradient(to bottom, #1A1F1F, #2C3333)' }}
      >
        <div className="max-w-7xl mx-auto px-6 py-16">
          {/* Top row */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-10 mb-12 pb-12 border-b border-white/5">
            {/* Brand */}
            <div className="flex flex-col items-center md:items-start gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-pixora-primary rounded-lg flex items-center justify-center text-white">
                  <Sparkles size={18} strokeWidth={1.5} />
                </div>
                <span className="font-display font-bold text-2xl text-white">Pixora AI</span>
              </div>
              <p className="text-[11px] text-white/35 font-medium max-w-xs text-center md:text-left">
                Empowering businesses with studio-grade AI photography and cinematic marketing assets.
              </p>
            </div>

            {/* Feature tags */}
            <div className="flex flex-wrap justify-center gap-2">
              {['Campaign Mode', 'Virtual Fit', 'Cinematic Ads', '360° View'].map(t => (
                <span key={t}
                  className="px-3.5 py-1.5 text-[10px] font-semibold text-white/40 bg-white/5 rounded-full uppercase tracking-wider border border-white/5"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom row */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-col items-center md:items-start gap-1">
              <p className="text-[11px] text-white/25 font-medium uppercase tracking-[0.18em]">
                © 2026 Pixora AI · Business Solutions
              </p>
              <p className="text-[10px] text-pixora-primary/60 font-bold uppercase tracking-widest">
                Developed by Rakesh Nagpure · 7581982414
              </p>
            </div>
            <div className="flex gap-8 text-[11px] font-bold uppercase tracking-widest text-white/35">
              {['Privacy Policy', 'Terms of Service', 'Support'].map(l => (
                <a key={l} href="#" className="hover:text-pixora-primary transition-colors duration-300">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
      {/* ── API Key Modal ───────────────────────────────── */}
      <AnimatePresence>
        {showApiKeyModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowApiKeyModal(false)}
              className="absolute inset-0 bg-pixora-dark/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-pixora-surface"
            >
              <div className="bg-pixora-dark p-6 md:p-8 text-white relative">
                <button
                  onClick={() => setShowApiKeyModal(false)}
                  className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
                <div className="flex items-center gap-4 mb-2">
                  <div className="w-12 h-12 bg-pixora-primary rounded-xl flex items-center justify-center shadow-lg shadow-pixora-primary/20">
                    <Key size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-bold">System Settings</h3>
                    <p className="text-[11px] text-white/40 uppercase tracking-widest font-bold">Configuration Console</p>
                  </div>
                </div>
              </div>

              <div className="p-6 md:p-8 space-y-6">
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-pixora-dark/40 uppercase tracking-widest block ml-1">
                    Google Gemini API Key
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Key size={16} className="text-pixora-primary" />
                    </div>
                    <input
                      type="password"
                      placeholder="Paste your API key here..."
                      value={customApiKey}
                      onChange={handleApiKeyChange}
                      className="w-full bg-pixora-light border border-pixora-surface rounded-2xl py-4 pl-12 pr-4 text-sm font-mono text-pixora-dark focus:outline-none focus:ring-2 focus:ring-pixora-primary/20 focus:border-pixora-primary transition-all shadow-inner"
                    />
                  </div>
                  <p className="text-[11px] text-pixora-dark/35 leading-relaxed ml-1">
                    Your key is stored locally and used exclusively for your generation sessions.
                  </p>
                </div>

                <div className="flex items-center gap-3 p-4 bg-pixora-light rounded-2xl border border-pixora-surface">
                  <div className="w-8 h-8 bg-pixora-secondary/10 rounded-lg flex items-center justify-center text-pixora-secondary">
                    <Gem size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[12px] font-bold text-pixora-dark">Enterprise Access</p>
                    <p className="text-[10px] text-pixora-dark/40 font-medium">System is ready for high-volume processing.</p>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 rounded-full text-[9px] font-bold text-green-600 border border-green-100 uppercase tracking-wider">
                    <Check size={10} />
                    Active
                  </div>
                </div>

                <button
                  onClick={() => setShowApiKeyModal(false)}
                  className="w-full py-4 bg-pixora-primary text-white rounded-2xl font-bold text-[11px] uppercase tracking-[0.2em] shadow-lg shadow-pixora-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Save Configuration
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

