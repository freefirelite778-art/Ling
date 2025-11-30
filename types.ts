export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
export type Resolution = '1K' | '2K' | '4K';
export type ModelTier = 'standard' | 'hd'; // standard = flash, hd = pro

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  timestamp: number;
}

export interface GenerationConfig {
  aspectRatio: AspectRatio;
  resolution: Resolution;
  batchSize: 1 | 4;
}

export interface GenerationResult {
  success: boolean;
  imageUrl?: string;
  error?: string;
}

// Augment window for the specialized API Key selection provided in the environment
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}