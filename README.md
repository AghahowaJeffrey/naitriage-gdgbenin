# NiaTriage: AI Health Symptom Assistant (Nigeria)

NiaTriage is a professional, AI-powered medical triage assistant specifically designed for low-resource settings in Nigeria. It allows health workers and community members to input symptoms and receive instant, structured medical guidance, severity analysis, and facility referrals.

![NiaTriage Screenshot](https://raw.githubusercontent.com/lucide-react/lucide/main/icons/shield-alert.svg)

## 🚀 Key Features

- **AI Triage Engine:** Leverages Google Gemini to analyze symptoms and provide structured medical assessments (conditions, likelihood, next steps).
- **Nigerian Pidgin Mode:** A dedicated toggle to switch AI responses into localized Nigerian Pidgin for better community understanding.
- **Integrated Clinic Discovery:** Real-time search for nearby hospitals and Primary Health Centers (PHCs) using Gemini's Google Search tool.
- **Professional PDF Reports:** Generate and download high-fidelity medical reports for patient records or doctor referrals.
- **Voice-Enabled Input:** Optimized for Nigerian English accents, allowing users to dictate symptoms in the field.
- **Severity Index:** Visual color-coded indicators for Emergency, High, Moderate, and Low-risk cases.

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS (Modern "Professional Polish" theme)
- **AI Integration:** Google Gemini API (`@google/genai`)
- **PDF Generation:** jsPDF & jspdf-autotable
- **Icons:** Lucide React
- **Animations:** Framer Motion (motion/react)

## 📋 Prerequisites

To run this application locally or in production, you will need:

- **Node.js:** v18 or higher
- **Gemini API Key:** Obtainable from [Google AI Studio](https://aistudio.google.com/)

## ⚙️ Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd niatriage
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory (refer to `.env.example`):
   ```env
   GEMINI_API_KEY="your_api_key_here"
   ```

4. **Run in Development Mode:**
   ```bash
   npm run dev
   ```

5. **Build for Production:**
   ```bash
   npm run build
   ```

## 🛡️ Medical Disclaimer

NiaTriage is an AI-powered guidance tool and **not** a substitute for professional medical advice, diagnosis, or treatment. It is intended to assist in triage and navigation to physical healthcare facilities. Always seek the advice of a qualified healthcare provider with any questions regarding a medical condition.

## 🇳🇬 Local Impact

By providing localized language support (Pidgin) and bridging the gap between symptoms and verified local clinics, NiaTriage aims to improve health outcomes in Nigerian communities where professional triage may not be immediately accessible.

---
*Developed for the Nigeria Community Health Initiative.*
