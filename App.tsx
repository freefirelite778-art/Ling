import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Sparkles, Image as ImageIcon, Loader2, X, Trash2, Download, Eraser, Grid2X2 } from 'lucide-react';

import ControlBar from './components/ControlBar';
import ImageCard from './components/ImageCard';
import { GeneratedImage, GenerationConfig } from './types';
import { generateSingleImage } from './services/geminiService';

// Simple ID generator to avoid external dependency issues
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

function App() {
  const [prompt, setPrompt] = useState('');
  const [config, setConfig] = useState<GenerationConfig>({
    aspectRatio: '1:1',
    resolution: '1K',
    batchSize: 4, 
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [previewImage, setPreviewImage] = useState<GeneratedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentBatchCount, setCurrentBatchCount] = useState<number>(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isMounted = useRef(true);

  // Track component mount status to prevent state updates on unmount
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  // Load history from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lumina_history');
      if (saved) {
        setGeneratedImages(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  // Save history to local storage
  useEffect(() => {
    try {
      localStorage.setItem('lumina_history', JSON.stringify(generatedImages));
    } catch (e) {
      console.error("Failed to save history", e);
    }
  }, [generatedImages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [prompt]);

  const handleDeleteImage = (id: string) => {
    setGeneratedImages(prev => prev.filter(img => img.id !== id));
    if (previewImage?.id === id) setPreviewImage(null);
  };

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to delete all generated images from your history? This cannot be undone.")) {
      setGeneratedImages([]);
    }
  };

  const handleClearPrompt = () => {
    setPrompt('');
    if (textareaRef.current) {
       textareaRef.current.style.height = 'auto';
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    // Always generate 4 images
    const count = 4;
    
    setIsGenerating(true);
    setCurrentBatchCount(count);
    setError(null);

    try {
      const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
      
      const promises = Array.from({ length: count }).map(async (_, index) => {
        // Stagger requests to avoid rate limits (1.5s delay between requests)
        if (index > 0) await delay(index * 1500);

        if (!isMounted.current) return;

        try {
          // Generate ID locally
          const id = generateId();
          
          // Add subtle whitespace variation to prompt to ensure uniqueness since we can't use seed
          // The model should ignore trailing spaces but the hash will be different
          const variatedPrompt = prompt + ' '.repeat(index);

          const resultUrl = await generateSingleImage(variatedPrompt, config.aspectRatio, config.resolution);
          
          if (!isMounted.current) return;

          const newImage: GeneratedImage = {
            id,
            url: resultUrl,
            prompt,
            aspectRatio: config.aspectRatio,
            resolution: config.resolution,
            timestamp: Date.now(),
          };

          setGeneratedImages(prev => [newImage, ...prev]);
        } catch (e) {
          console.error(`Image generation ${index + 1} failed`, e);
          throw e; // Re-throw so Promise.allSettled records it as rejected
        } finally {
          if (isMounted.current) {
            // Decrease skeleton count as items finish (success or fail)
            setCurrentBatchCount(prev => Math.max(0, prev - 1));
          }
        }
      });

      const results = await Promise.allSettled(promises);
      
      if (!isMounted.current) return;

      const rejected = results.filter(r => r.status === 'rejected');
      if (rejected.length === count) {
        // If all failed, show the first error message if available
        const firstError = (rejected[0] as PromiseRejectedResult).reason;
        let errorMessage = "All image generations failed.";
        if (firstError instanceof Error) errorMessage = firstError.message;
        else if (typeof firstError === 'string') errorMessage = firstError;
        
        throw new Error(errorMessage);
      }

    } catch (err: any) {
      console.error("Batch generation error:", err);
      if (isMounted.current) {
        // Safe error message extraction
        let msg = "Something went wrong during generation.";
        if (err instanceof Error) {
            msg = err.message;
        } else if (typeof err === 'string') {
            msg = err;
        }
        
        if (msg.includes("429")) msg = "Rate limit exceeded. Please wait a moment.";
        setError(msg);
      }
    } finally {
      if (isMounted.current) {
        setIsGenerating(false);
        setCurrentBatchCount(0);
      }
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-dark-900 text-gray-200 overflow-hidden font-sans">
      
      {/* Sidebar Controls */}
      <ControlBar 
        config={config} 
        setConfig={setConfig} 
        disabled={isGenerating} 
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        
        {/* Header */}
        <header className="h-16 border-b border-white/5 bg-dark-900/80 backdrop-blur-md flex items-center justify-between px-6 z-20 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-display font-bold text-white tracking-tight">Lumina Studio</h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="text-xs font-medium px-3 py-1 bg-dark-800 rounded-full border border-dark-700 text-gray-400">
                v1.9 • Gemini 2.5/3.0
             </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 scroll-smooth">
          <div className="max-w-7xl mx-auto space-y-8 pb-24">
            
            {/* Input Section */}
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 rounded-2xl opacity-30 group-hover:opacity-100 transition duration-500 blur"></div>
              <div className="relative bg-dark-800 rounded-2xl p-4 lg:p-6 shadow-2xl border border-dark-700">
                <textarea
                  ref={textareaRef}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your imagination... (e.g., A futuristic cyberpunk city with neon rain, cinematic lighting, 8k)"
                  className="w-full bg-transparent border-none text-lg lg:text-xl text-white placeholder-gray-500 focus:ring-0 resize-none min-h-[80px]"
                  rows={2}
                  disabled={isGenerating}
                />
                
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5 flex-wrap gap-4">
                   <div className="flex gap-2">
                      <span className="text-xs font-medium text-indigo-400 bg-indigo-900/20 px-2 py-1 rounded border border-indigo-500/20">
                        {config.resolution}
                      </span>
                      <span className="text-xs font-medium text-purple-400 bg-purple-900/20 px-2 py-1 rounded border border-purple-500/20">
                        {config.aspectRatio}
                      </span>
                   </div>

                   <div className="flex items-center gap-2">
                      {prompt && !isGenerating && (
                        <button
                          onClick={handleClearPrompt}
                          className="px-4 py-2.5 rounded-xl font-medium text-sm text-gray-400 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10 transition-all flex items-center gap-2"
                          title="Clear Prompt"
                        >
                          <Eraser className="w-4 h-4" />
                          Clear
                        </button>
                      )}
                      
                      {/* Unified Generate 4x Button */}
                      <button
                        onClick={handleGenerate}
                        disabled={!prompt.trim() || isGenerating}
                        className={`
                          flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg
                          ${!prompt.trim() || isGenerating 
                            ? 'bg-dark-700 text-gray-500 cursor-not-allowed shadow-none' 
                            : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-[length:200%_auto] hover:bg-right text-white hover:shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98]'}
                        `}
                      >
                         {isGenerating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Creating 4 Variations...
                          </>
                        ) : (
                          <>
                            <Grid2X2 className="w-4 h-4" />
                            Generate 4 Variations
                          </>
                        )}
                      </button>
                   </div>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 rounded-xl bg-red-900/20 border border-red-500/30 text-red-200 text-sm flex items-start gap-3 animate-in slide-in-from-top-2">
                <div className="p-1 bg-red-500/20 rounded-full mt-0.5">
                  <X className="w-4 h-4 text-red-400" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-red-300">Generation Issue</p>
                  <p className="opacity-90 break-words">{error}</p>
                </div>
                <button onClick={() => setError(null)} className="text-red-400 hover:text-white"><X className="w-4 h-4"/></button>
              </div>
            )}

            {/* Gallery Grid */}
            <div className="space-y-6">
               {generatedImages.length > 0 && (
                 <div className="flex items-center justify-between pb-2 border-b border-white/5">
                   <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                     <ImageIcon className="w-5 h-5 text-gray-400" />
                     History
                   </h2>
                   
                   <div className="flex items-center gap-4">
                     <span className="text-sm text-gray-500">{generatedImages.length} images</span>
                     <button 
                        onClick={handleClearHistory}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3 h-3" />
                        Clear All
                      </button>
                   </div>
                 </div>
               )}
               
               {generatedImages.length === 0 && !isGenerating && (
                 <div className="flex flex-col items-center justify-center py-24 text-gray-500 opacity-50 select-none">
                    <div className="w-20 h-20 rounded-full bg-dark-800 mb-6 flex items-center justify-center border border-dark-700">
                      <Sparkles className="w-10 h-10 text-gray-600" />
                    </div>
                    <p className="text-xl font-display font-bold text-gray-400 mb-2">Create something amazing</p>
                    <p className="text-sm max-w-sm text-center">Enter a prompt above and click generate to create 4 unique variations.</p>
                 </div>
               )}

               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                 {/* Loading Skeletons */}
                 {isGenerating && Array.from({ length: currentBatchCount }).map((_, i) => (
                   <div key={`skel-${i}`} className="aspect-[4/5] rounded-xl bg-dark-800 animate-pulse border border-dark-700 flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                      <span className="text-xs text-indigo-400 font-medium tracking-wide">GENERATING {i+1}...</span>
                   </div>
                 ))}
                 
                 {/* Images */}
                 {generatedImages.map((img) => (
                   <ImageCard 
                    key={img.id} 
                    image={img} 
                    onPreview={setPreviewImage} 
                    onDelete={handleDeleteImage}
                   />
                 ))}
               </div>
            </div>
            
          </div>
        </div>
      </main>

      {/* Lightbox Preview */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 lg:p-8 animate-in fade-in duration-200">
          <button 
            onClick={() => setPreviewImage(null)}
            className="absolute top-6 right-6 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors z-50"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="max-w-6xl w-full h-full flex flex-col gap-6 relative">
            <div className="relative w-full flex-1 flex items-center justify-center min-h-0">
               <img 
                src={previewImage.url} 
                alt={previewImage.prompt} 
                className="max-h-full max-w-full object-contain rounded-lg shadow-2xl shadow-indigo-500/10"
              />
            </div>
            
            <div className="w-full flex flex-col items-center gap-6 shrink-0 pb-4">
               <div className="bg-dark-800/80 backdrop-blur rounded-2xl p-4 border border-white/10 max-w-3xl w-full text-center">
                  <p className="text-gray-200 text-sm lg:text-base font-medium">
                    "{previewImage.prompt}"
                  </p>
               </div>
               
               <div className="flex gap-4">
                 <button 
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = previewImage.url;
                      link.download = `lumina-full-${previewImage.id}.png`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="flex items-center gap-2 px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 hover:scale-105"
                 >
                   <Download className="w-4 h-4" />
                   Download Image
                 </button>
                 <button
                   onClick={() => handleDeleteImage(previewImage.id)}
                   className="flex items-center gap-2 px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-sm font-bold transition-all hover:scale-105"
                 >
                   <Trash2 className="w-4 h-4" />
                   Delete
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;