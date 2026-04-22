import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, 
  AlertCircle, 
  ChevronRight, 
  Clock, 
  Download,
  Heart, 
  Info, 
  MessageSquare, 
  ShieldAlert, 
  Stethoscope, 
  MapPin,
  Search,
  ExternalLink,
  Mic,
  MicOff,
  Square,
  Languages,
  Send
} from 'lucide-react';
import { analyzeSymptoms, findNearbyClinics, answerFollowUp } from './triageService';
import { generateTriagePDF } from './pdfUtils';
import type { TriageResponse, Clinic, ChatMessage } from './types';

// Speech Recognition Type Definitions
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export default function App() {
  const [symptoms, setSymptoms] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [usePidgin, setUsePidgin] = useState(false);
  const [isSearchingClinics, setIsSearchingClinics] = useState(false);
  const [result, setResult] = useState<TriageResponse | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<string>('Detecting location...');

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            // Using a free reverse geocoding approach
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`);
            const data = await response.json();
            const city = data.address.city || data.address.town || data.address.village || data.address.state || 'Nigeria';
            setUserLocation(`${city}, NG`);
          } catch (e) {
            setUserLocation('Nigeria');
          }
        },
        () => {
          setUserLocation('Lagos, NG'); // Fallback
        }
      );
    } else {
      setUserLocation('Nigeria');
    }
  }, []);

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-NG'; // Nigerian English context
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsRecording(true);
      setError(null);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSymptoms(prev => prev ? `${prev} ${transcript}` : transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech Recognition Error:", event.error);
      setIsRecording(false);
      if (event.error === 'not-allowed') {
        setError("Microphone access denied. Please check your browser permissions.");
      } else {
        setError("Failed to record. Please try typing instead.");
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  const handleDownloadReport = () => {
    if (!result) return;
    generateTriagePDF(result);
  };

  const handleFindClinicIntegrated = async () => {
    setIsSearchingClinics(true);
    setClinics([]); // Clear previous
    
    let locationString = 'Ibadan'; // default for context
    
    // Attempt to get context from symptoms if possible, or just use general Nigeria context
    if (symptoms.toLowerCase().includes('lagos')) locationString = 'Lagos';
    if (symptoms.toLowerCase().includes('abuja')) locationString = 'Abuja';
    if (symptoms.toLowerCase().includes('port harcourt')) locationString = 'Port Harcourt';

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const data = await findNearbyClinics(`coordinates ${latitude}, ${longitude}`);
          setClinics(data);
          setIsSearchingClinics(false);
        },
        async () => {
          const data = await findNearbyClinics(locationString);
          setClinics(data);
          setIsSearchingClinics(false);
        }
      );
    } else {
      const data = await findNearbyClinics(locationString);
      setClinics(data);
      setIsSearchingClinics(false);
    }
  };

  const handleTriage = async () => {
    if (!symptoms.trim()) return;

    setIsLoading(true);
    setError(null);
    setResult(null);
    setChatMessages([]); // Reset chat for new triage
    setChatInput('');

    try {
      const data = await analyzeSymptoms(symptoms, usePidgin);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || !result || isChatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatLoading(true);

    try {
      const aiResponse = await answerFollowUp(userMsg, symptoms, result, usePidgin);
      setChatMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);
    } catch (err) {
      console.error("Chat error:", err);
      setChatMessages(prev => [...prev, { role: 'ai', text: "Sorry, I couldn't process that question." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'emergency':
        return 'bg-red-100 text-red-700';
      case 'high':
        return 'bg-orange-100 text-orange-700';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-emerald-100 text-emerald-700';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 sm:px-8 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="bg-emerald-600 p-2 rounded-lg">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
              NiaTriage <span className="text-slate-400 font-normal hidden sm:inline">| AI Symptom Assistant</span>
            </h1>
          </div>
        </div>
        <div className="flex items-center space-x-4 text-xs font-medium text-slate-500">
          <span className="flex items-center">
            <span className="w-2 h-2 bg-emerald-500 rounded-full mr-2 animate-pulse"></span> 
            <span className="hidden sm:inline">System Active</span>
          </span>
          <span className="px-3 py-1 bg-slate-100 rounded-full">{userLocation}</span>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 max-w-[1440px] mx-auto w-full">
        {/* Input Section */}
        <div className="md:col-span-5 flex flex-col space-y-6 lg:h-[calc(100vh-140px)] lg:sticky lg:top-24">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex-1 flex flex-col">
            <div className="flex flex-col gap-4 mb-4">
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2 text-slate-700">
                  <MessageSquare className="w-4 h-4" />
                  <label className="block text-sm font-semibold">Describe Symptoms</label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setUsePidgin(!usePidgin)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all border ${
                      usePidgin 
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                    title="Toggle Language Mode"
                  >
                    <Languages className="w-3 h-3" />
                    {usePidgin ? "Pidgin" : "English"}
                  </button>
                  <button
                    onClick={startRecording}
                    disabled={isLoading}
                    className={`p-2 rounded-full transition-all flex items-center gap-2 ${
                      isRecording 
                        ? 'bg-red-100 text-red-600 animate-pulse ring-4 ring-red-50' 
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                    title="Voice Input"
                  >
                    {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
            
            <textarea 
              className="w-full flex-1 p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-600 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none outline-none transition-all"
              placeholder="e.g., 'My 5-year-old has had a high fever for 2 days, headache, and is vomiting in Lagos...'"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              disabled={isLoading}
            />

            <button 
              onClick={handleTriage}
              disabled={isLoading || !symptoms.trim()}
              className={`mt-6 w-full font-bold py-3 px-6 rounded-lg transition-all flex items-center justify-center space-x-2 ${
                isLoading || !symptoms.trim()
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-[0.98]'
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{usePidgin ? "Checking symptoms..." : "Analyzing..."}</span>
                </>
              ) : (
                <>
                  <span>{usePidgin ? "Start Triage for Pidgin" : "Start Triage Analysis"}</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl">
            <div className="flex items-start">
              <Info className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="text-xs text-blue-800 leading-relaxed">
                <p className="font-bold mb-1 uppercase tracking-wider">Note to User</p>
                This AI assistant provides a preliminary assessment based on standard Nigerian clinical guidelines. It is <strong>NOT</strong> a replacement for a professional doctor's visit.
              </div>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="md:col-span-7 space-y-6 min-h-[400px]">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm h-full flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Analysis Result</span>
              {result && (
                <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getSeverityBadge(result.severity)}`}>
                  Severity: {result.severity}
                </div>
              )}
            </div>

            <div className="flex-1 p-6 space-y-8">
              <AnimatePresence mode="wait">
                {result ? (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-8"
                  >
                    {/* Symptoms & Conditions Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-4">
                          <Activity className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Symptoms Extracted</h4>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {result.extractedSymptoms.map((sym, i) => (
                            <span key={i} className="bg-white px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 shadow-sm">
                              {sym}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-4">
                          <Stethoscope className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Possible Conditions</h4>
                        </div>
                        <ul className="space-y-2.5">
                          {result.possibleConditions.map((cond, i) => (
                            <li key={i} className="flex justify-between items-center text-xs border-b border-slate-200/50 pb-1.5 last:border-0 last:pb-0">
                              <span className="font-semibold text-slate-700">{cond.condition}</span>
                              <span className={`font-bold px-2 py-0.5 rounded ${
                                cond.likelihood === 'High' ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400'
                              }`}>
                                {cond.likelihood}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Main Recommendation */}
                    <div className="border-l-4 border-emerald-500 pl-5 py-2">
                      <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Recommended Action</h4>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        {result.recommendedAction}
                      </p>
                    </div>

                    {/* Follow-up Questions */}
                    <div className="bg-emerald-50/50 p-5 rounded-xl border border-emerald-100/50">
                      <h4 className="text-sm font-bold text-emerald-800 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Next Questions (Follow-up Analysis)
                      </h4>
                      <div className="mt-4 space-y-3">
                        {result.followUpQuestions.map((q, i) => (
                          <div key={i} className="flex gap-3 items-start">
                            <span className="flex-shrink-0 w-5 h-5 bg-emerald-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold">
                              {i + 1}
                            </span>
                            <p className="text-xs text-slate-700 font-medium leading-relaxed">{q}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Chat Layer */}
                    <div className="pt-6 border-t border-slate-100">
                      <div className="mb-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2 mb-4">
                          <MessageSquare className="w-3 h-3" />
                          Chat with Assistant
                        </h4>
                        
                        <div className="space-y-4 max-h-[300px] overflow-y-auto mb-4 bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                          {chatMessages.length === 0 ? (
                            <p className="text-[10px] text-slate-400 text-center italic py-4">
                              Got questions? Ask the assistant about these results.
                            </p>
                          ) : (
                            chatMessages.map((msg, i) => (
                              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs ${
                                  msg.role === 'user' 
                                    ? 'bg-emerald-600 text-white rounded-tr-none' 
                                    : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none'
                                }`}>
                                  {msg.text}
                                </div>
                              </div>
                            ))
                          )}
                          {isChatLoading && (
                            <div className="flex justify-start">
                              <div className="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-tl-none flex gap-1">
                                <span className="w-1 h-1 bg-slate-300 rounded-full animate-bounce" />
                                <span className="w-1 h-1 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                                <span className="w-1 h-1 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                            placeholder={usePidgin ? "Ask your question here..." : "Ask a follow-up question..."}
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
                            disabled={isChatLoading}
                          />
                          <button 
                            onClick={handleSendChat}
                            disabled={isChatLoading || !chatInput.trim()}
                            className="bg-emerald-600 text-white p-2 rounded-lg hover:bg-emerald-700 transition-all disabled:opacity-50"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Red Flags Alert */}
                    <div className="bg-red-50 p-5 rounded-xl border border-red-100 shadow-sm shadow-red-100/50">
                      <h4 className="text-sm font-bold text-red-700 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2" />
                        Red Flags (Seek Urgent Care If:)
                      </h4>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-red-800 mt-3">
                        {result.redFlags.map((flag, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 w-1 h-1 bg-red-400 rounded-full flex-shrink-0" />
                            {flag}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Meds & Explanation */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <Heart className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Supportive Meds</h4>
                        </div>
                        <ul className="text-xs text-slate-600 space-y-2">
                          {result.medications.map((med, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <div className="w-1 h-1 bg-slate-300 rounded-full" />
                              {med}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <Info className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contextual Notes</h4>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed italic">
                          {result.generalExplanation}
                        </p>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 text-[10px] text-slate-400 text-center italic">
                      {result.disclaimer}
                    </div>

                    {/* Integrated Clinic Discovery */}
                    <div className="pt-8 border-t border-slate-100">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-emerald-600" />
                            Nearest Health Facilities
                          </h4>
                          <p className="text-[10px] text-slate-400 font-medium">REAL-TIME IN-APP VERIFICATION</p>
                        </div>
                        <button 
                          onClick={handleFindClinicIntegrated}
                          disabled={isSearchingClinics}
                          className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors disabled:opacity-50"
                        >
                          {isSearchingClinics ? (
                            <div className="w-3 h-3 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin" />
                          ) : (
                            <Search className="w-3 h-3" />
                          )}
                          Scan My Area
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {clinics.length > 0 ? (
                          clinics.map((clinic, i) => (
                            <motion.div 
                              key={i}
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: i * 0.1 }}
                              className="bg-white border border-slate-200 p-4 rounded-xl hover:border-emerald-200 hover:shadow-md transition-all group"
                            >
                              <div className="flex justify-between items-start mb-2">
                                <h5 className="font-bold text-sm text-slate-800 group-hover:text-emerald-700 transition-colors">{clinic.name}</h5>
                                <span className="text-[9px] font-black bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full uppercase">
                                  {clinic.type}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mb-2 flex items-start gap-1">
                                <MapPin className="w-3 h-3 text-slate-300 mt-0.5 flex-shrink-0" />
                                {clinic.address}
                              </p>
                              {clinic.distinguishingFeatures && (
                                <p className="text-[10px] text-emerald-600 italic leading-snug">
                                  "{clinic.distinguishingFeatures}"
                                </p>
                              )}
                              <a 
                                href={`https://www.google.com/maps/search/${encodeURIComponent(clinic.name + ' ' + clinic.address)}`} 
                                target="_blank" 
                                rel="noreferrer"
                                className="mt-3 flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-emerald-600 transition-colors"
                              >
                                View Directions <ExternalLink className="w-2 h-2" />
                              </a>
                            </motion.div>
                          ))
                        ) : isSearchingClinics ? (
                          <div className="col-span-full py-12 flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-3 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                            <p className="text-xs font-bold text-slate-400 animate-pulse uppercase tracking-[0.2em]">Contacting local directory...</p>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 py-20">
                    <div className="bg-slate-50 p-6 rounded-full">
                      <Activity className="w-12 h-12 opacity-20" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold">Awaiting Assessment</p>
                      <p className="text-xs opacity-70">Complete the form on the left to begin analysis.</p>
                    </div>
                  </div>
                )}
              </AnimatePresence>
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
              <button 
                onClick={handleDownloadReport}
                className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest flex items-center gap-2"
              >
                <Download className="w-3 h-3" />
                Download Report
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center border-t border-slate-200 mt-auto bg-white">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
          NaijaHealth Triage Engine • Clinical v1.02 • Privacy Protected
        </p>
      </footer>
    </div>
  );
}
