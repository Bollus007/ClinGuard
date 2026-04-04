import { GoogleGenAI, Type, ThinkingLevel, Modality } from "@google/genai";
import { DrugInteraction } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DiagnosticResult {
  diagnosis: string;
  confidence: number;
  recommendations: string[];
  urgency: 'low' | 'medium' | 'high';
  sources?: { title: string; uri: string }[];
}

export const analyzePatientData = async (
  data: {
    symptoms: string;
    history: string;
    labs?: string;
    images?: string[]; // base64
    providerType: 'human' | 'animal';
    species?: string;
  }
): Promise<DiagnosticResult> => {
  const prompt = `
    As a professional medical diagnostic assistant for ${data.providerType === 'human' ? 'human' : `veterinary (${data.species})`} medicine, 
    analyze the following patient data and provide a structured diagnostic insight.
    
    Patient History: ${data.history}
    Current Symptoms: ${data.symptoms}
    ${data.labs ? `Laboratory Results: ${data.labs}` : ''}
    
    Please provide:
    1. Potential Diagnosis
    2. Confidence Level (0-1)
    3. Immediate Recommendations
    4. Urgency Level (low, medium, high)
  `;

  const parts: any[] = [{ text: prompt }];
  
  if (data.images && data.images.length > 0) {
    data.images.forEach((img, index) => {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: img.split(',')[1] || img
        }
      });
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          diagnosis: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          urgency: { type: Type.STRING, enum: ['low', 'medium', 'high'] }
        },
        required: ["diagnosis", "confidence", "recommendations", "urgency"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const quickSymptomCheck = async (symptoms: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Quickly evaluate these symptoms and suggest possible causes: ${symptoms}`,
  });
  return response.text;
};

export const searchMedicalKnowledge = async (query: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: query,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });
  
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map(chunk => ({
    title: chunk.web?.title || 'Source',
    uri: chunk.web?.uri || ''
  })).filter(s => s.uri) || [];

  return {
    text: response.text,
    sources
  };
};

export const findNearbyClinics = async (lat: number, lng: number, type: 'human' | 'animal') => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Find the nearest ${type === 'human' ? 'hospitals and specialist clinics' : 'veterinary clinics and animal hospitals'} near my location.`,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: { latitude: lat, longitude: lng }
        }
      }
    }
  });

  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map(chunk => ({
    title: chunk.maps?.title || 'Location',
    uri: chunk.maps?.uri || ''
  })).filter(s => s.uri) || [];

  return {
    text: response.text,
    locations: sources
  };
};

export const chatWithAI = async (message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) => {
  const chat = ai.chats.create({
    model: "gemini-3.1-pro-preview",
    config: {
      systemInstruction: "You are a medical diagnostic assistant. Provide helpful, accurate, and professional advice based on medical knowledge. Always include a disclaimer that you are an AI and not a replacement for a human doctor."
    }
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};

export const analyzeVideo = async (videoBase64: string, prompt: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType: "video/mp4",
            data: videoBase64.split(',')[1] || videoBase64
          }
        }
      ]
    }
  });
  return response.text;
};

export const transcribeAudio = async (audioBase64: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: "Transcribe this medical recording accurately." },
        {
          inlineData: {
            mimeType: "audio/wav",
            data: audioBase64.split(',')[1] || audioBase64
          }
        }
      ]
    }
  });
  return response.text;
};

export const checkDrugInteractionsWithAI = async (drugNames: string[]): Promise<DrugInteraction[]> => {
  const prompt = `
    As a clinical pharmacist, check for potential drug-drug interactions between the following medications: ${drugNames.join(', ')}.
    
    For each interaction found, provide:
    1. The names of the drugs involved.
    2. The severity level (Minor, Moderate, Severe).
    3. A brief clinical description of the interaction.
    
    If no interactions are found, return an empty list.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          interactions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                drugs: { type: Type.ARRAY, items: { type: Type.STRING } },
                severity: { type: Type.STRING, enum: ['Minor', 'Moderate', 'Severe'] },
                description: { type: Type.STRING }
              },
              required: ["drugs", "severity", "description"]
            }
          }
        },
        required: ["interactions"]
      }
    }
  });

  const data = JSON.parse(response.text || '{"interactions": []}');
  return data.interactions;
};

export const startLiveSession = (callbacks: any) => {
  return ai.live.connect({
    model: "gemini-3.1-flash-live-preview",
    callbacks,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } }
      },
      systemInstruction: "You are a helpful medical assistant. You can hear and speak to the user. Provide diagnostic support and answer medical questions."
    }
  });
};
