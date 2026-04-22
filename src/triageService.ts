import { GoogleGenAI, Type } from "@google/genai";
import type { TriageResponse, Clinic } from "./types";

// The platform injects GEMINI_API_KEY into the process.env object via Vite's define plugin
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function findNearbyClinics(locationInfo: string): Promise<Clinic[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find 5 real medical clinics or hospitals near ${locationInfo} in Nigeria. Provide their names, addresses, types (e.g. Primary Health Center, General Hospital), and any distinguishing features.`,
      config: {
        systemInstruction: "You are a helpful medical concierge and directory for Nigeria. Use Google Search to find real, verifiable clinics and hospitals based on the user's provided location. Return the results in a structured JSON format.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              address: { type: Type.STRING },
              contact: { type: Type.STRING },
              type: { type: Type.STRING },
              distinguishingFeatures: { type: Type.STRING }
            },
            required: ["name", "address", "type"]
          }
        },
        tools: [
          { googleSearch: {} }
        ],
      }
    });

    if (!response.text) return [];
    return JSON.parse(response.text) as Clinic[];
  } catch (error) {
    console.error("Clinic Search Error:", error);
    return [];
  }
}

export async function analyzeSymptoms(symptoms: string, usePidgin: boolean = false): Promise<TriageResponse> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following symptoms for a user in Nigeria: "${symptoms}". 
      Provide a structured triage analysis including possible conditions, severity, recommended actions, medications (common in Nigeria), and red flags.`,
      config: {
        systemInstruction: `You are a professional medical triage assistant focused on low-resource settings in Nigeria. 
        Provide accurate, culturally relevant, and structured medical guidance based on symptoms. 
        ${usePidgin ? "CRITICAL: You MUST write ALL text fields (explanation, recommendedAction, generalExplanation, disclaimer, and likelihood notes) in NIGERIAN PIDGIN. Do NOT use standard English. Use common expressions like 'e fit be say', 'follow dis step', 'abeg sharp sharp', 'no delay', etc. to ensure a local person without formal education can understand perfectly." : "Use professional clinical English for all fields."}
        Always include a disclaimer that this is not a substitute for professional medical advice.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extractedSymptoms: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "The core symptoms identified from user input."
            },
            possibleConditions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  condition: { type: Type.STRING },
                  likelihood: { type: Type.STRING, description: "e.g., Low, Moderate, High" },
                  explanation: { type: Type.STRING }
                },
                required: ["condition", "likelihood", "explanation"]
              }
            },
            severity: {
              type: Type.STRING,
              description: "Low, Moderate, High, or Emergency"
            },
            recommendedAction: {
              type: Type.STRING,
              description: "Clear next step for the user."
            },
            medications: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Over-the-counter medications common in Nigeria or specific treatments."
            },
            redFlags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Danger signs that require immediate hospital visit."
            },
            generalExplanation: {
              type: Type.STRING,
              description: "Overall summary of the situation."
            },
            disclaimer: {
              type: Type.STRING,
              description: "Standard medical advice disclaimer."
            }
          },
          required: ["extractedSymptoms", "possibleConditions", "severity", "recommendedAction", "generalExplanation", "disclaimer"]
        }
      }
    });

    if (!response.text) {
      throw new Error("Empty response from AI");
    }

    return JSON.parse(response.text) as TriageResponse;
  } catch (error) {
    console.error("Triage Analysis Error:", error);
    throw new Error("Failed to analyze symptoms. Please check your connection and try again.");
  }
}
