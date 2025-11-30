import { GoogleGenAI } from "@google/genai";
import { AspectRatio, Resolution } from "../types";

/**
 * Checks if the user needs to select a paid API key for HD/Pro models.
 */
export const checkAndRequestApiKey = async (): Promise<boolean> => {
  try {
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        if (window.aistudio.openSelectKey) {
          await window.aistudio.openSelectKey();
          return true; // Assume success after dialog interaction
        }
        return false; // Cannot open dialog
      }
      return true; // Already has key
    }
  } catch (e) {
    console.warn("AIStudio environment helper failed, falling back to process.env", e);
  }
  return true; // Fallback for environments without aistudio helper (dev/local)
};

/**
 * Generates a single image using the appropriate Gemini model.
 */
export const generateSingleImage = async (
  prompt: string,
  aspectRatio: AspectRatio,
  resolution: Resolution
): Promise<string> => {
  // Determine model based on resolution. 
  // 1K can use Flash (Standard) or Pro. 2K/4K MUST use Pro (HD).
  const isHighRes = resolution === '2K' || resolution === '4K';
  const modelName = isHighRes ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';

  try {
    // Important: For high res models (Veo/Imagen/Gemini 3 Pro Image), we must ensure a paid key is selected
    if (isHighRes) {
      await checkAndRequestApiKey();
    }

    // Safety check for API Key
    let apiKey;
    try {
        apiKey = process.env.API_KEY;
    } catch (e) {
        throw new Error("Environment variable process.env.API_KEY is not accessible.");
    }
    
    if (!apiKey) {
      throw new Error("API Key is missing. Please select a project to continue.");
    }

    // Create a NEW instance to pick up any potentially newly selected key.
    const ai = new GoogleGenAI({ apiKey: apiKey });

    const imageConfig: any = {
      aspectRatio: aspectRatio,
    };

    // Only set imageSize for Pro models. Flash Image does not support it (defaults to 1K).
    if (isHighRes) {
      imageConfig.imageSize = resolution;
    }

    // Prepend a directive to ensure the model generates an image and doesn't just chat.
    const enhancedPrompt = `Generate a high-quality, photorealistic image of: ${prompt}`;

    // Note: Image models do NOT support systemInstruction, temperature, or seed in the top-level config.
    // Including them causes INVALID_ARGUMENT (400) errors.
    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [{ text: enhancedPrompt }],
      },
      config: {
        imageConfig: imageConfig,
      },
    });

    // Validations
    if (!response || !response.candidates || response.candidates.length === 0) {
      throw new Error("The model returned no candidates. The prompt may have been blocked by safety filters.");
    }

    const candidate = response.candidates[0];
    
    // Check finish reason first
    if (candidate.finishReason && candidate.finishReason !== 'STOP') {
       throw new Error(`Generation stopped. Reason: ${candidate.finishReason}`);
    }

    // Extract content
    let base64String: string | null = null;
    let textResponse: string = '';
    
    // Safe access
    const content = candidate.content;
    const parts = content?.parts;

    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          base64String = part.inlineData.data;
        } else if (part.text) {
          textResponse += part.text;
        }
      }
    }

    if (!base64String) {
      // If we have text but no image, the model likely refused the request politely.
      if (textResponse) {
        const preview = textResponse.length > 100 ? textResponse.slice(0, 100) + "..." : textResponse;
        throw new Error(`Model Refused: "${preview}" (Try removing brand names or copyrighted terms)`);
      }
      
      throw new Error("No image data found in response. Please try again.");
    }

    return `data:image/png;base64,${base64String}`;

  } catch (error: any) {
    console.error("Gemini Image Gen Error Details:", error);
    
    // Enhance error message for rate limits
    if (error && typeof error === 'object' && error.status === 429) {
      throw new Error("Quota exceeded or rate limit reached. Please wait a moment before trying again.");
    }
    
    // Ensure we throw an Error object
    if (error instanceof Error) {
        throw error;
    } else {
        throw new Error(String(error) || "Unknown error occurred");
    }
  }
};