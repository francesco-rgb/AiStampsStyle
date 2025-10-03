import { GoogleGenAI, Modality } from "@google/genai";
import type { StampStyle } from "../types";

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to remove data URL prefix if it exists
function cleanBase64(base64String: string): string {
    if (base64String.includes(',')) {
        return base64String.split(',')[1];
    }
    return base64String;
}

/**
 * Fetches an image from a URL and converts it to a base64 string.
 * This uses a CORS proxy to prevent cross-origin issues with external URLs.
 * @param url The URL of the image to fetch.
 * @returns A promise that resolves to an object containing the base64 string and its MIME type.
 */
async function fetchImageAsBase64(url: string): Promise<{ base64: string, mimeType: string }> {
    // Local assets (like those in /public) don't need a CORS proxy.
    const isExternal = url.startsWith('http');
    const fetchUrl = isExternal ? `https://corsproxy.io/?${encodeURIComponent(url)}` : url;

    const response = await fetch(fetchUrl);
    if (!response.ok) {
        throw new Error(`Failed to fetch image from ${url}${isExternal ? ' via proxy' : ''}: ${response.statusText}`);
    }
    const blob = await response.blob();
    let mimeType = blob.type;
    
    // Fallback for development servers that might not set the Content-Type header for static assets.
    if (!mimeType) {
        if (url.toLowerCase().endsWith('.jpg') || url.toLowerCase().endsWith('.jpeg')) {
            mimeType = 'image/jpeg';
        } else if (url.toLowerCase().endsWith('.png')) {
            mimeType = 'image/png';
        }
    }

    return new Promise((resolve, reject) => {
        if (!mimeType) {
            return reject(new Error(`Could not determine MIME type for image: ${url}`));
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            // The result includes the data URL prefix, which we clean off.
            const base64 = cleanBase64(reader.result as string);
            resolve({ base64, mimeType });
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

/**
 * Generates a stylized image by combining a user's photo with a template image using an AI model.
 * @param userImageBase64 The base64 encoded user image (from webcam).
 * @param stampStyle The stamp style object containing the template URL and prompt.
 * @returns A promise that resolves to the base64 string of the generated image.
 */
export async function stylizeImageWithTemplate(userImageBase64: string, stampStyle: StampStyle): Promise<string> {
    try {
        // 1. Fetch and prepare a random stamp template image from the style's variations
        const randomIndex = Math.floor(Math.random() * stampStyle.baseImageUrls.length);
        const randomImageUrl = stampStyle.baseImageUrls[randomIndex];
        const { base64: templateBase64, mimeType: templateMimeType } = await fetchImageAsBase64(randomImageUrl);

        const templateImagePart = {
            inlineData: {
                data: templateBase64,
                mimeType: templateMimeType,
            },
        };

        // 2. Prepare the user's captured image
        const userImagePart = {
            inlineData: {
                mimeType: 'image/jpeg',
                data: cleanBase64(userImageBase64),
            },
        };

        // 3. Prepare the text prompt
        const textPart = {
            text: stampStyle.prompt,
        };

        // 4. Call the Gemini API for image editing
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [templateImagePart, userImagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        // 5. Process the response to find and return the generated image
        const candidate = response.candidates?.[0];
        const blockReason = response.promptFeedback?.blockReason;

        if (blockReason) {
            throw new Error(`Image generation was blocked. Reason: ${blockReason}. Please try a different image.`);
        }

        if (!candidate || !candidate.content?.parts || candidate.content.parts.length === 0) {
            throw new Error("AI did not return a valid response. This can happen due to safety filters or an internal error. Please try a different photo.");
        }

        let generatedImageBase64: string | null = null;
        let responseText = '';

        for (const part of candidate.content.parts) {
            if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
                generatedImageBase64 = part.inlineData.data;
                break; 
            }
            if (part.text) {
                responseText += part.text + ' ';
            }
        }

        if (generatedImageBase64) {
            return generatedImageBase64;
        }
        
        let errorMessage = "The AI did not return an image.";
        if (responseText.trim()) {
            errorMessage += ` The model responded with: "${responseText.trim()}"`;
        } else {
            errorMessage += " The request may have been blocked or the response format was unexpected.";
        }
        throw new Error(errorMessage);

    } catch (error) {
        console.error("Error stylizing image:", error);
        if (error instanceof Error) {
            // Re-throw our custom, more specific errors from the try block
            throw error;
        }
        // For all other unknown errors, throw a generic message
        throw new Error("Could not generate the stylized image. The prompt may be unsafe or the service is unavailable.");
    }
}