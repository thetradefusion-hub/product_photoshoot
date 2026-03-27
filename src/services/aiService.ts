import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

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
  bridal: CategoryResult;
  fashion: CategoryResult;
  luxury: CategoryResult;
}

export interface SocialMediaContent {
  caption: string;
  hashtags: string[];
  description: string;
}

export async function generateSocialMediaContent(
  category: string,
  angle: string,
  style: string
): Promise<SocialMediaContent> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a luxury social media post for a piece of jewellery.
      Category: ${category}
      Angle: ${angle}
      Style: ${style}
      
      Provide the following in JSON format:
      - caption: A compelling Instagram caption (luxury, elegant, emotional).
      - hashtags: A list of 5-8 relevant luxury jewellery hashtags.
      - description: A professional product description for a website.`,
      config: {
        responseMimeType: "application/json",
      }
    });

    const content = JSON.parse(response.text || "{}");
    return {
      caption: content.caption || "Elegance redefined. Discover the timeless beauty of our latest collection.",
      hashtags: content.hashtags || ["#luxuryjewellery", "#finejewelry", "#elegance", "#timeless", "#jewellerydesign"],
      description: content.description || "A masterpiece of craftsmanship, this piece embodies luxury and sophistication."
    };
  } catch (error) {
    console.error("Error generating social media content:", error);
    return {
      caption: "Elegance redefined. Discover the timeless beauty of our latest collection.",
      hashtags: ["#luxuryjewellery", "#finejewelry", "#elegance", "#timeless", "#jewellerydesign"],
      description: "A masterpiece of craftsmanship, this piece embodies luxury and sophistication."
    };
  }
}

export const CATEGORIES = [
  {
    id: 'bridal',
    name: 'Indian Bridal Look',
    style: 'luxury Indian bridal photoshoot, warm lighting, traditional Indian attire, studio photography',
    angles: ['full portrait shot', 'medium shot', 'close-up jewellery shot'],
    description: 'Ethereal Indian bridal aesthetics with cinematic lighting and traditional opulence.'
  },
  {
    id: 'fashion',
    name: 'Modern Fashion Model',
    style: 'fashion magazine photoshoot, clean studio background, professional lighting, luxury jewellery advertisement',
    angles: ['full model shot', 'shoulder portrait', 'jewellery close-up'],
    description: 'Sleek, contemporary fashion photography for the modern jewellery connoisseur.'
  },
  {
    id: 'luxury',
    name: 'Minimal Luxury Product Shoot',
    style: 'dark luxury background, premium brand photography, high detail jewellery reflections',
    angles: ['product focus shot', 'side angle', 'macro jewellery detail'],
    description: 'Minimalist product studies focusing on the raw beauty and craftsmanship of your pieces.'
  }
];

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export async function generateJewelleryPhotos(
  base64Image: string, 
  mimeType: string, 
  aspectRatio: AspectRatio = "1:1",
  selectedCategoryIds: string[] = ['bridal', 'fashion', 'luxury'],
  imagesPerCategory: number = 3,
  onProgress?: (current: number, total: number, category: string, angle: string) => void,
  logoBase64?: string
): Promise<GenerationResults> {
  const results: GenerationResults = {
    bridal: { images: [] },
    fashion: { images: [] },
    luxury: { images: [] }
  };

  const categoriesToProcess = CATEGORIES.filter(cat => selectedCategoryIds.includes(cat.id));
  const totalImages = categoriesToProcess.length * imagesPerCategory;
  let currentCount = 0;

  for (const category of categoriesToProcess) {
    const categoryResult = (results as any)[category.id];
    
    // Use only the requested number of angles/images
    const anglesToUse = category.angles.slice(0, imagesPerCategory);
    
    for (const angle of anglesToUse) {
      currentCount++;
      if (onProgress) {
        onProgress(currentCount, totalImages, category.name, angle);
      }
      
      let prompt = `Luxury jewelry photoshoot, ultra realistic photography, professional lighting, model wearing elegant jewelry, fashion photography, high detail, studio lighting. 
      Style: ${category.style}. 
      Angle: ${angle}. 
      The model should be wearing the jewelry provided in the image. 
      Ensure the jewelry from the original image is clearly visible and integrated naturally into the scene. 
      Aspect Ratio: ${aspectRatio}.`;

      if (logoBase64) {
        prompt += ` Also, naturally incorporate the brand logo provided in the second image. Place it subtly as a watermark in the bottom corner or elegantly on any product packaging visible in the scene. The logo should look like a natural part of the brand's identity.`;
      }

      try {
        const parts: any[] = [
          {
            inlineData: {
              data: base64Image.split(',')[1] || base64Image,
              mimeType: mimeType,
            },
          },
        ];

        if (logoBase64) {
          parts.push({
            inlineData: {
              data: logoBase64.split(',')[1] || logoBase64,
              mimeType: "image/png", // Assume PNG for logos
            },
          });
        }

        parts.push({ text: prompt });

        // Generate image
        const imageResponse = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: { parts },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio,
            }
          }
        });

        let imageUrl = '';
        for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }

        if (imageUrl) {
          categoryResult.images.push({
            url: imageUrl,
            category: category.name,
            angle: angle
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

export async function virtualTryOn(
  jewelleryBase64: string,
  personBase64: string,
  mimeType: string,
  onProgress?: (current: number, total: number, stage: string) => void,
  logoBase64?: string
): Promise<GeneratedImage> {
  if (onProgress) onProgress(0, 1, "Analyzing features...");

  let prompt = `Virtual jewellery try-on. 
  Take the jewellery from the first image and realistically place it on the person in the second image. 
  Ensure the jewellery is scaled correctly, follows the contours of the person's body (e.g., neck for necklaces, ears for earrings), and matches the lighting of the person's photo. 
  The result should look like a real photograph of the person wearing that specific jewellery. 
  High detail, professional retouching, seamless integration.`;

  if (logoBase64) {
    prompt += ` Include the brand logo from the third image as a subtle, elegant watermark in the bottom right corner of the final image.`;
  }

  try {
    const parts: any[] = [
      {
        inlineData: {
          data: jewelleryBase64.split(',')[1] || jewelleryBase64,
          mimeType: mimeType,
        },
      },
      {
        inlineData: {
          data: personBase64.split(',')[1] || personBase64,
          mimeType: mimeType,
        },
      },
    ];

    if (logoBase64) {
      parts.push({
        inlineData: {
          data: logoBase64.split(',')[1] || logoBase64,
          mimeType: "image/png",
        },
      });
    }

    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
    });

    if (onProgress) onProgress(1, 1, "Finalizing...");

    let imageUrl = '';
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) throw new Error("AI failed to generate the try-on image.");

    return {
      url: imageUrl,
      category: "Virtual Try-On",
      angle: "Personalized Fit"
    };
  } catch (error: any) {
    console.error("Virtual Try-On Error:", error);
    throw error;
  }
}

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
  logoBase64?: string
): Promise<SpinResult> {
  const totalAngles = 12;
  const angles = [
    "front view",
    "30 degree right view",
    "60 degree right view",
    "90 degree right side view",
    "120 degree back-right view",
    "150 degree back-right view",
    "180 degree back view",
    "210 degree back-left view",
    "240 degree back-left view",
    "270 degree left side view",
    "300 degree front-left view",
    "330 degree front-left view"
  ];

  const generatedImages: string[] = [];

  for (let i = 0; i < angles.length; i++) {
    if (onProgress) onProgress(i + 1, totalAngles);

    let prompt = `Luxury jewelry product photography. A single piece of jewelry isolated on a clean, minimal white studio background. 
    Angle: ${angles[i]}. 
    The jewelry should be exactly the same as provided in the first image. 
    High detail, professional lighting, sharp focus, macro photography.`;

    if (logoBase64) {
      prompt += ` Include the brand logo from the second image as a subtle watermark in the bottom corner.`;
    }

    try {
      const parts: any[] = [
        {
          inlineData: {
            data: base64Image.split(',')[1] || base64Image,
            mimeType: mimeType,
          },
        },
      ];

      if (logoBase64) {
        parts.push({
          inlineData: {
            data: logoBase64.split(',')[1] || logoBase64,
            mimeType: "image/png",
          },
        });
      }

      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts },
      });

      let imageUrl = '';
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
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

  return {
    images: generatedImages,
  };
}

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
  logoBase64?: string
): Promise<GeneratedVideo> {
  if (onProgress) onProgress("Initializing Cinematic Engine...");

  let prompt = "A cinematic luxury jewelry advertisement. The jewelry from the image is showcased with elegant camera movements, soft lighting, and high-end aesthetic. 4k resolution, professional color grading, slow motion.";

  if (logoBase64) {
    prompt += " The brand logo should be naturally integrated, perhaps appearing as a subtle watermark or elegantly displayed on a luxury gift box in the scene.";
  }

  // Create a fresh instance right before the call as per VEO guidelines
  const apiKey = process.env.GEMINI_API_KEY || "";
  const veoAi = new GoogleGenAI({ apiKey });

  try {
    const referenceImages: any[] = [
      {
        image: {
          imageBytes: base64Image.split(',')[1] || base64Image,
          mimeType: mimeType,
        },
        referenceType: "ASSET",
      }
    ];

    if (logoBase64) {
      referenceImages.push({
        image: {
          imageBytes: logoBase64.split(',')[1] || logoBase64,
          mimeType: "image/png",
        },
        referenceType: "ASSET",
      });
    }

    // Generate video
    const operationResult = await veoAi.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: {
        imageBytes: base64Image.split(',')[1] || base64Image,
        mimeType: mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: '16:9',
        // Note: referenceImages is not directly in generateVideos config for all models, 
        // but we can pass the logo as a starting image or just rely on the prompt if the model supports it.
        // For now, we'll stick to the prompt for the logo in Video mode as referenceImages has specific constraints.
      }
    });

    let operation = operationResult;

    if (onProgress) onProgress("Generating Cinematic Sequence (this may take 1-2 minutes)...");

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      if (onProgress) onProgress("Refining Visuals & Motion...");
      operation = await veoAi.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed - no download link received.");

    // Fetch the video with the latest API key header
    const response = await fetch(downloadLink, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
      },
    });

    if (!response.ok) throw new Error("Failed to download generated video.");

    const blob = await response.blob();
    const videoUrl = URL.createObjectURL(blob);

    return {
      url: videoUrl,
      prompt: prompt
    };
  } catch (error: any) {
    console.error("Video Generation Error:", error);
    throw error;
  }
}
