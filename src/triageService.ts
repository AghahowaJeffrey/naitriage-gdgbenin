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

export async function answerFollowUp(
  question: string, 
  originalSymptoms: string, 
  triageContext: TriageResponse,
  usePidgin: boolean = false
): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are answering a secondary question about a medical triage.
      Original Symptoms: "${originalSymptoms}"
      Previous Analysis: ${JSON.stringify(triageContext)}
      
      User Question: "${question}"`,
      config: {
        systemInstruction: `You are a professional medical assistant in Nigeria. 
        Provide a concise, helpful, and safe answer to the user's follow-up question based on the medical triage context provided.
        ${usePidgin ? "IMPORTANT: Respond in EXCELLENT NIGERIAN PIDGIN." : "Respond in professional English."}
        If the question is dangerous or out of scope, politely redirect them to go to a hospital.
        Keep answers under 100 words. Always include a short reminder that this is for information only.`,
      }
    });

    return response.text || "I am sorry, I could not generate an answer at this time.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "Something went wrong. Please try again later or consult a doctor.";
  }
}

export async function analyzeSymptoms(symptoms: string, usePidgin: boolean = false): Promise<TriageResponse> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following symptoms for a user in Nigeria: "${symptoms}". 
      Provide a structured triage analysis including possible conditions, severity, recommended actions, medications (common in Nigeria), red flags, and 3-4 critical follow-up questions to ask the patient to better understand their condition.`,
      config: {
        systemInstruction: `You are a professional medical triage assistant focused on low-resource settings in Nigeria. 
        Provide accurate, culturally relevant, and structured medical guidance based on symptoms. 
        ${usePidgin ? "CRITICAL: You MUST write ALL text fields (explanation, recommendedAction, generalExplanation, disclaimer, likelihood notes, and followUpQuestions) in NIGERIAN PIDGIN. Do NOT use standard English. Use common expressions like 'e fit be say', 'follow dis step', 'abeg sharp sharp', 'no delay', etc. to ensure a local person without formal education can understand perfectly." : "Use professional clinical English for all fields."}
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
            followUpQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3-4 direct questions to ask the patient or for the patient to consider to clarify the severity."
            },
            disclaimer: {
              type: Type.STRING,
              description: "Standard medical advice disclaimer."
            }
          },
          required: ["extractedSymptoms", "possibleConditions", "severity", "recommendedAction", "generalExplanation", "followUpQuestions", "disclaimer"]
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
