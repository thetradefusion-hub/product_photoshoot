/// <reference types="vite/client" />
import { GoogleGenAI } from "@google/genai";

function getAiClient() {
  const localKey = typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') : null;
  const key = localKey || import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
  if (!key) {
    throw new Error("Gemini API key is missing. Please provide one in the UI or .env.local file.");
  }
  return new GoogleGenAI({ apiKey: key });
}

// ─── Cloudinary Configuration ──────────────────────────────────────────────
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "dnruynb8a";
const CLOUDINARY_API_KEY = import.meta.env.VITE_CLOUDINARY_API_KEY || "875785695974423";
const CLOUDINARY_API_SECRET = import.meta.env.VITE_CLOUDINARY_API_SECRET || "o7iO_Rf62uIahzV0JCvDbxg1nIc";

async function uploadToCloudinary(base64Image: string): Promise<string> {
  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signatureString = `timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    
    // Generate SHA-1
    const msgBuffer = new TextEncoder().encode(signatureString);
    const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    const formData = new FormData();
    formData.append("file", base64Image);
    formData.append("api_key", CLOUDINARY_API_KEY);
    formData.append("timestamp", timestamp);
    formData.append("signature", signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    if (data.secure_url) {
      return data.secure_url;
    }
    console.warn("Cloudinary upload failed, falling back to base64. Response:", data);
    return base64Image;
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    return base64Image;
  }
}

export interface GeneratedImage {
  url: string;
  category: string;
  angle: string;
  caption?: string;
  hashtags?: string[];
  description?: string;
}

export interface CategoryResult {
  images: GeneratedImage[];
  error?: string;
}

export interface GenerationResults {
  studio: CategoryResult;
  lifestyle: CategoryResult;
  editorial: CategoryResult;
}

export interface SocialMediaContent {
  caption: string;
  hashtags: string[];
  description: string;
}

// ─── Product Intelligence ──────────────────────────────────────────────────

/**
 * Analyses an uploaded product image and returns a one-line description of
 * the product type, so every subsequent prompt can be product-aware.
 * Example outputs: "healthcare supplement bottle", "wireless earbuds",
 * "premium timepiece", "skincare serum", "running sneakers"
 */
export async function detectProductType(
  base64Image: string,
  mimeType: string
): Promise<string> {
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(",")[1] || base64Image,
              mimeType,
            },
          },
          {
            text: `Identify the product in this image in 3-6 words (e.g. "healthcare supplement bottle", "premium timepiece", "wireless earbuds", "skincare serum bottle", "running sneakers"). Be precise and concise. Return ONLY the product description, nothing else.`,
          },
        ],
      },
    });
    const detected = (response.text || "").trim().replace(/^["']|["']$/g, "");
    return detected || "product";
  } catch {
    return "product";
  }
}

// ─── Social Media Content ──────────────────────────────────────────────────

export async function generateSocialMediaContent(
  category: string,
  angle: string,
  style: string,
  productType?: string
): Promise<SocialMediaContent> {
  const subject = productType || "product";
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Generate a premium social media post for a ${subject} photoshoot.
      Campaign Category: ${category}
      Shot Style: ${angle}
      Visual Style: ${style}
      
      Provide in JSON format:
      - caption: A compelling Instagram caption (premium, aspirational, brand-voice tone, 2-3 sentences).
      - hashtags: 6-8 relevant hashtags for this type of product.
      - description: A professional product description for a website (2-3 sentences).`,
      config: {
        responseMimeType: "application/json",
      },
    });

    const content = JSON.parse(response.text || "{}");
    return {
      caption: content.caption || `Crafted to perfection. Discover the ${subject} that redefines standards.`,
      hashtags: content.hashtags || [`#${subject.replace(/\s/g, "")}`, "#premium", "#productphotography", "#brand"],
      description: content.description || `A premium ${subject} designed for those who demand excellence and quality.`,
    };
  } catch (error) {
    console.error("Error generating social media content:", error);
    return {
      caption: `Crafted to perfection. Discover the ${subject} that redefines standards.`,
      hashtags: [`#${subject.replace(/\s/g, "")}`, "#premium", "#productphotography", "#brand"],
      description: `A premium ${subject} designed for those who demand excellence and quality.`,
    };
  }
}

// ─── Categories ────────────────────────────────────────────────────────────

/**
 * Three universal photoshoot styles that work for ANY product type.
 * The actual AI prompt is dynamically built using the detected product type.
 */
export const CATEGORIES = [
  {
    id: "studio",
    name: "Studio Showcase",
    style: "clean white studio background, professional product photography, soft box lighting, sharp focus, high detail, isolated product",
    angles: ["front hero shot", "45° angle shot", "top-down flat lay"],
    description: "Crisp, clean studio photography that highlights every detail — works for any product category.",
  },
  {
    id: "lifestyle",
    name: "Lifestyle Context",
    style: "lifestyle product photography, real-world environment, natural lighting, aspirational setting, editorial quality",
    angles: ["in-use contextual scene", "aspirational lifestyle setting", "close-up detail with ambient"],
    description: "Product placed in its natural, aspirational environment to connect with your audience emotionally.",
  },
  {
    id: "editorial",
    name: "Creative Editorial",
    style: "high-end editorial photography, magazine-worthy composition, dramatic lighting, Pixora brand aesthetic, bold creative direction",
    angles: ["dramatic editorial hero", "artistic composition", "brand story shot"],
    description: "Magazine-grade editorial photography with bold creative direction and premium Pixora brand feel.",
  },
];

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

// ─── Campaign Generation ───────────────────────────────────────────────────

export async function generateProductPhotos(
  base64Image: string,
  mimeType: string,
  aspectRatio: AspectRatio = "1:1",
  selectedCategoryIds: string[] = ["studio", "lifestyle", "editorial"],
  imagesPerCategory: number = 3,
  onProgress?: (current: number, total: number, category: string, angle: string) => void,
  logoBase64?: string,
  productType?: string
): Promise<GenerationResults> {
  const results: GenerationResults = {
    studio: { images: [] },
    lifestyle: { images: [] },
    editorial: { images: [] },
  };

  const subject = productType || "product";
  const categoriesToProcess = CATEGORIES.filter((cat) => selectedCategoryIds.includes(cat.id));
  const totalImages = categoriesToProcess.length * imagesPerCategory;
  let currentCount = 0;

  for (const category of categoriesToProcess) {
    const categoryResult = (results as any)[category.id] as CategoryResult;
    const anglesToUse = category.angles.slice(0, imagesPerCategory);

    for (const angle of anglesToUse) {
      currentCount++;
      if (onProgress) {
        onProgress(currentCount, totalImages, category.name, angle);
      }

      let prompt = `Professional product photography of a ${subject}.
Style: ${category.style}.
Shot type: ${angle}.
The product must be EXACTLY as shown in the reference image — same shape, color, label, and design.
Ultra-realistic, commercial-grade photography, professional lighting, high resolution.
Do NOT add people unless the angle specifically calls for it.
Aspect ratio: ${aspectRatio}.`;

      if (logoBase64) {
        prompt += ` Subtly incorporate the brand logo from the second image as a watermark in the bottom corner or on any packaging visible in the scene.`;
      }

      try {
        const parts: any[] = [
          {
            inlineData: {
              data: base64Image.split(",")[1] || base64Image,
              mimeType,
            },
          },
        ];

        if (logoBase64) {
          parts.push({
            inlineData: {
              data: logoBase64.split(",")[1] || logoBase64,
              mimeType: "image/png",
            },
          });
        }

        parts.push({ text: prompt });

        const ai = getAiClient();
        const imageResponse = await ai.models.generateContent({
          model: "gemini-2.5-flash-image",
          contents: { parts },
          config: {
            imageConfig: {
              aspectRatio,
            },
          },
        });

        let imageUrl = "";
        for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
            if (onProgress) onProgress(currentCount, totalImages, category.name, "Saving to Cloudinary…");
            imageUrl = await uploadToCloudinary(rawBase64);
            break;
          }
        }

        if (imageUrl) {
          categoryResult.images.push({
            url: imageUrl,
            category: category.name,
            angle,
          });
        } else {
          console.warn(`No image data returned for ${category.id} - ${angle}`);
        }
      } catch (error: any) {
        console.error(`Error generating image for ${category.id} - ${angle}:`, error);
        if (categoryResult.images.length === 0) {
          categoryResult.error = error.message || "Failed to generate images for this category.";
        }
      }
    }

    if (categoryResult.images.length === 0 && !categoryResult.error) {
      categoryResult.error = "No images could be generated for this category.";
    }
  }

  return results;
}

// ─── Custom Prompt Generation ──────────────────────────────────────────────

export async function generateCustomPhoto(
  base64Image: string,
  mimeType: string,
  customPrompt: string,
  aspectRatio: string,
  onProgress?: (stage: string) => void,
  logoBase64?: string,
  productType?: string
): Promise<CategoryResult> {
  const subject = productType || "product";
  const categoryResult: CategoryResult = { images: [] };

  if (onProgress) onProgress("Drafting Vision…");

  let prompt = `Professional product photography of a ${subject}.
User's creative direction: "${customPrompt}"
The product must be EXACTLY as shown in the reference image — same shape, color, label, and design.
Ensure high realism, professional lighting, and perfect integration of the product into the scene.
Aspect ratio: ${aspectRatio}.`;

  if (logoBase64) {
    prompt += ` Subtly incorporate the brand logo from the second image in the scene or bottom corner.`;
  }

  try {
    const parts: any[] = [
      {
        inlineData: {
          data: base64Image.split(",")[1] || base64Image,
          mimeType,
        },
      },
    ];

    if (logoBase64) {
      parts.push({
        inlineData: {
          data: logoBase64.split(",")[1] || logoBase64,
          mimeType: "image/png",
        },
      });
    }

    parts.push({ text: prompt });

    if (onProgress) onProgress("Running AI Engine…");

    const ai = getAiClient();
    const imageResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts },
      config: { imageConfig: { aspectRatio } },
    });

    let imageUrl = "";
    for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
        if (onProgress) onProgress("Saving to Cloudinary…");
        imageUrl = await uploadToCloudinary(rawBase64);
        break;
      }
    }

    if (imageUrl) {
      categoryResult.images.push({
        url: imageUrl,
        category: "Custom Vision",
        angle: "Bespoke",
      });
    } else {
      categoryResult.error = "No image data returned from AI.";
    }
  } catch (error: any) {
    console.error("Custom Prompt Error:", error);
    categoryResult.error = error.message || "Failed to generate custom image.";
  }

  return categoryResult;
}

// ─── Keep old function alias for backwards compatibility ───────────────────
export const generateJewelleryPhotos = generateProductPhotos;

// ─── Virtual Try-On / Product Placement ───────────────────────────────────

export async function virtualTryOn(
  productBase64: string,
  personBase64: string,
  mimeType: string,
  onProgress?: (current: number, total: number, stage: string) => void,
  logoBase64?: string,
  productType?: string
): Promise<GeneratedImage> {
  if (onProgress) onProgress(0, 1, "Analysing product & person…");

  const subject = productType || "product";

  let prompt = `Product try-on / placement scene.
The product in the first image is a ${subject}.
Intelligently determine if this is a wearable item (jewellery, watch, clothing, glasses, shoes, etc.) or a handheld / lifestyle item (bottle, gadget, bag, etc.).

If WEARABLE: realistically place it on the appropriate body part of the person in the second image (neck for necklaces, wrist for watches, ears for earrings, etc.). Scale correctly, match body contours and lighting.

If HANDHELD / LIFESTYLE: place the product naturally in the person's hand or beside them in the scene, as if they are about to use or showcase it. Match the lighting and environment seamlessly.

The result must look like a real professional photograph. High detail, professional post-processing, seamless integration. Preserve the person's likeness exactly.`;

  if (logoBase64) {
    prompt += ` Add the brand logo from the third image as a subtle watermark in the bottom-right corner.`;
  }

  try {
    const parts: any[] = [
      {
        inlineData: {
          data: productBase64.split(",")[1] || productBase64,
          mimeType,
        },
      },
      {
        inlineData: {
          data: personBase64.split(",")[1] || personBase64,
          mimeType,
        },
      },
    ];

    if (logoBase64) {
      parts.push({
        inlineData: {
          data: logoBase64.split(",")[1] || logoBase64,
          mimeType: "image/png",
        },
      });
    }

    parts.push({ text: prompt });

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts },
    });

    if (onProgress) onProgress(1, 1, "Finalising…");

    let imageUrl = "";
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        if (onProgress) onProgress(1, 1, "Saving to Cloudinary…");
        const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
        imageUrl = await uploadToCloudinary(rawBase64);
        break;
      }
    }

    if (!imageUrl) throw new Error("AI failed to generate the placement image.");

    return {
      url: imageUrl,
      category: "Product Placement",
      angle: "Contextual Fit",
    };
  } catch (error: any) {
    console.error("Product Placement Error:", error);
    throw error;
  }
}

// ─── 360° Spin ────────────────────────────────────────────────────────────

export interface SpinResult {
  images: string[];
  caption?: string;
  hashtags?: string[];
  description?: string;
}

export async function generate360SpinImages(
  base64Image: string,
  mimeType: string,
  onProgress?: (current: number, total: number) => void,
  logoBase64?: string,
  productType?: string
): Promise<SpinResult> {
  const subject = productType || "product";
  const totalAngles = 12;
  const angles = [
    "front view, 0 degrees",
    "30 degrees to the right",
    "60 degrees to the right",
    "90 degrees right side view",
    "120 degrees back-right",
    "150 degrees back-right",
    "180 degrees back view",
    "210 degrees back-left",
    "240 degrees back-left",
    "270 degrees left side view",
    "300 degrees front-left",
    "330 degrees front-left",
  ];

  const generatedImages: string[] = [];

  for (let i = 0; i < angles.length; i++) {
    if (onProgress) onProgress(i + 1, totalAngles);

    let prompt = `Professional 360° product photography of a ${subject}.
Angle: ${angles[i]}.
The product must be IDENTICAL to the reference image — exact shape, color, labels, materials.
Clean white or dark gradient studio background, professional multi-point lighting, sharp focus, high detail.
Keep consistent lighting and scale across all angles.`;

    if (logoBase64) {
      prompt += ` Include a subtle brand logo watermark from the second image in the bottom corner.`;
    }

    try {
      const parts: any[] = [
        {
          inlineData: {
            data: base64Image.split(",")[1] || base64Image,
            mimeType,
          },
        },
      ];

      if (logoBase64) {
        parts.push({
          inlineData: {
            data: logoBase64.split(",")[1] || logoBase64,
            mimeType: "image/png",
          },
        });
      }

      parts.push({ text: prompt });

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: { parts },
      });

      let imageUrl = "";
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
          if (onProgress) onProgress(i + 1, totalAngles); // Visual tick for saving
          imageUrl = await uploadToCloudinary(rawBase64);
          break;
        }
      }

      if (imageUrl) {
        generatedImages.push(imageUrl);
      }
    } catch (error) {
      console.error(`Error generating spin image for angle ${angles[i]}:`, error);
    }
  }

  if (generatedImages.length === 0) {
    throw new Error("Failed to generate any 360° spin images. Please try again.");
  }

  return { images: generatedImages };
}

// ─── Cinematic Video ──────────────────────────────────────────────────────

export interface GeneratedVideo {
  url: string;
  prompt: string;
  caption?: string;
  hashtags?: string[];
  description?: string;
}

export async function generateCinematicVideo(
  base64Image: string,
  mimeType: string,
  onProgress?: (stage: string) => void,
  logoBase64?: string,
  productType?: string
): Promise<GeneratedVideo> {
  if (onProgress) onProgress("Initialising Cinematic Engine…");

  const subject = productType || "product";

  let prompt = `A cinematic premium product advertisement video for a ${subject}.
The product from the image is the hero of the video.
Elegant camera movements, professional lighting, high-end aesthetic.
4K resolution, premium colour grading, slow motion reveals, Pixora brand feel.
The video should feel like a global brand TV commercial.`;

  if (logoBase64) {
    prompt += " Brand logo appears subtly as an end-card watermark.";
  }

  const localKey = typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') : null;
  const apiKey = localKey || import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
  
  if (!apiKey) {
    throw new Error("Gemini API key is missing for video generation.");
  }

  const veoAi = new GoogleGenAI({ apiKey });

  try {
    if (onProgress) onProgress("Generating Cinematic Sequence (this may take 1–2 minutes)…");

    const operationResult = await veoAi.models.generateVideos({
      model: "veo-3.1-fast-generate-preview",
      prompt,
      image: {
        imageBytes: base64Image.split(",")[1] || base64Image,
        mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: "1080p",
        aspectRatio: "16:9",
      },
    });

    let operation = operationResult;

    while (!operation.done) {
      await new Promise((resolve) => setTimeout(resolve, 10000));
      if (onProgress) onProgress("Refining Visuals & Motion…");
      operation = await veoAi.operations.getVideosOperation({ operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed — no download link received.");

    const response = await fetch(downloadLink, {
      method: "GET",
      headers: { "x-goog-api-key": apiKey },
    });

    if (!response.ok) throw new Error("Failed to download generated video.");

    const blob = await response.blob();
    const videoUrl = URL.createObjectURL(blob);

    return { url: videoUrl, prompt };
  } catch (error: any) {
    console.error("Video Generation Error:", error);
    throw error;
  }
}
