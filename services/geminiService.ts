import { GoogleGenAI, Type } from "@google/genai";
import { Theme } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateTheme = async (prompt: string): Promise<Theme> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a color theme for a 3D Tetris game based on this concept: "${prompt}". 
      The colors should be hex codes. The grid color should contrast with the background. 
      Block colors should be an array of 7 distinct, vibrant colors suitable for game pieces.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            backgroundColor: { type: Type.STRING },
            gridColor: { type: Type.STRING },
            blockColors: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            ambientLight: { type: Type.NUMBER, description: "Between 0.1 and 1.0" },
            fogColor: { type: Type.STRING },
            description: { type: Type.STRING }
          },
          required: ["name", "backgroundColor", "gridColor", "blockColors", "ambientLight", "fogColor", "description"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as Theme;
  } catch (error) {
    console.error("Failed to generate theme:", error);
    throw error;
  }
};
