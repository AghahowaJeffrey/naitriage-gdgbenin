/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Condition {
  condition: string;
  likelihood: string;
  explanation: string;
}

export interface TriageResponse {
  extractedSymptoms: string[];
  possibleConditions: Condition[];
  severity: 'Low' | 'Moderate' | 'High' | 'Emergency';
  recommendedAction: string;
  medications: string[];
  redFlags: string[];
  generalExplanation: string;
  followUpQuestions: string[];
  disclaimer: string;
}

export interface Clinic {
  name: string;
  address: string;
  contact?: string;
  type: string;
  distinguishingFeatures: string;
}

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}
