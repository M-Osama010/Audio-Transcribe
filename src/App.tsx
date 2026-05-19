/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileAudio, 
  FileVideo, 
  MessageSquare, 
  Sparkles, 
  ListRestart, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  ChevronRight,
  Send,
  Loader2,
  Quote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ProcessState = 'idle' | 'uploading' | 'processing' | 'done' | 'error';

interface AnalysisResult {
  transcript: string;
  summary: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [state, setState] = useState<ProcessState>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'chat'>('summary');
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setState('uploading');
    const formData = new FormData();
    formData.append('file', file);

    try {
      setState('processing');
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to process file');
      }

      const data = await response.json();
      setResult(data);
      setState('done');
      setActiveTab('summary');
    } catch (err: any) {
      setError(err.message);
      setState('error');
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !result || isChatLoading) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          transcript: result.transcript
        }),
      });

      if (!response.ok) throw new Error('Chat failed');

      const data = await response.json();
      setChatHistory(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't process that question." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setState('idle');
    setChatHistory([]);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-slate-700 px-8 flex items-center justify-between bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-600 rounded flex items-center justify-center font-bold text-xl text-white">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="font-semibold tracking-tight text-lg text-slate-100 uppercase">AuraTranscribe AI</h1>
            <p className="technical-label !text-[8px] mt-0.5">Call Intelligence v3.4</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center bg-slate-800 rounded-full px-4 py-1.5 border border-slate-700">
            <span className="text-[10px] text-slate-500 mr-2 uppercase tracking-widest font-bold">Status</span>
            <span className={`text-xs font-medium uppercase ${state === 'done' ? 'text-emerald-400' : 'text-amber-400 animate-pulse'}`}>
              {state === 'done' ? 'Analysis Complete' : state === 'idle' ? 'Ready' : 'In Progress'}
            </span>
          </div>

          {state === 'done' && (
            <button 
              onClick={reset}
              className="bg-indigo-900/40 hover:bg-indigo-900/60 border border-indigo-500/30 text-indigo-300 px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all"
            >
              New Session
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {state === 'idle' || state === 'uploading' || state === 'processing' ? (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="h-full flex flex-col items-center justify-center min-h-[70vh]"
            >
              <div className="w-full max-w-2xl text-center">
                <div className="inline-block mb-6 px-4 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                   <p className="technical-label !text-indigo-400">Secure Audio & Video Transcoding</p>
                </div>
                <h2 className="text-5xl font-bold mb-6 tracking-tight text-white leading-tight">Transcription & <span className="text-indigo-500">Semantic</span> Analysis</h2>
                <p className="text-slate-400 mb-12 text-lg max-w-xl mx-auto leading-relaxed">
                  Enterprise-grade processing for calls up to 30 minutes. Gemini extracts intelligence with verbatim accuracy and sentiment mapping.
                </p>

                <div 
                  onClick={() => state === 'idle' && fileInputRef.current?.click()}
                  className={`relative group cursor-pointer bg-slate-800/20 border-2 border-dashed border-slate-700 rounded-2xl p-16 transition-all ${state !== 'idle' ? 'pointer-events-none opacity-50' : 'hover:border-indigo-500/50 hover:bg-slate-800/40'}`}
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept="audio/*,video/*"
                  />
                  
                  <div className="flex flex-col items-center gap-6">
                    {state === 'idle' ? (
                      <>
                        <div className="w-20 h-20 bg-indigo-600/10 rounded-2xl flex items-center justify-center mb-2 group-hover:scale-110 transition-transform border border-indigo-500/20">
                          <Upload className="text-indigo-500" size={32} />
                        </div>
                        {file ? (
                          <div className="flex items-center gap-3 text-indigo-400 font-medium bg-slate-800 px-6 py-3 rounded-lg border border-slate-700">
                            {file.type.startsWith('video') ? <FileVideo size={20} /> : <FileAudio size={20} />}
                            <span className="text-sm">{file.name}</span>
                          </div>
                        ) : (
                          <div className="text-center">
                            <p className="text-lg font-semibold text-slate-200 mb-1">Upload call record</p>
                            <p className="text-sm text-slate-500">Drag and drop or click to browse</p>
                          </div>
                        )}
                        <p className="technical-label !opacity-30 mt-4">MP3, WAV, MP4 & MORE (UP TO 100MB)</p>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-8">
                        <div className="relative">
                          <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 animate-pulse"></div>
                          <Loader2 className="animate-spin text-indigo-500 relative" size={64} strokeWidth={1.5} />
                        </div>
                        <div className="text-center">
                          <p className="font-mono text-sm uppercase tracking-[0.3em] text-indigo-400 animate-pulse">
                            {state === 'uploading' ? 'Transmitting Data' : 'AI Analysis Engine Active'}
                          </p>
                          <p className="technical-label !text-[10px] mt-4">NEURAL PROCESSING IN PROGRESS</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {file && state === 'idle' && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    onClick={handleUpload}
                    className="mt-10 bg-indigo-600 text-white px-10 py-4 rounded-lg font-bold text-sm uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 flex items-center gap-3 mx-auto"
                  >
                    Start Extraction
                    <ChevronRight size={18} />
                  </motion.button>
                )}
                
                {error && (
                  <div className="mt-8 p-4 bg-red-950/20 border border-red-500/30 rounded-lg flex items-start gap-3 text-red-400 text-sm text-left">
                    <AlertCircle size={18} className="shrink-0" />
                    <div>
                      <p className="font-bold uppercase text-[10px] mb-1 tracking-widest">System Error</p>
                      <p>{error}</p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full min-h-[75vh]"
            >
              {/* Left Column: Metadata & Sidebar */}
              <div className="lg:col-span-3 space-y-6">
                <div className="p-6 bg-slate-800/40 border border-slate-700/50 rounded-xl backdrop-blur-sm">
                  <p className="technical-label mb-5 border-b border-slate-700/50 pb-2 uppercase tracking-widest font-bold !text-slate-400">Analysis Intelligence</p>
                  <div className="space-y-5">
                    <div>
                      <p className="technical-label !text-[8px] opacity-40 mb-1 uppercase tracking-widest font-bold !text-slate-500">Precision Class</p>
                      <div className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                        Gemini 3.0 Flash
                      </div>
                    </div>
                    <div>
                      <p className="technical-label !text-[8px] opacity-40 mb-1 uppercase tracking-widest font-bold !text-slate-500">Source Identifier</p>
                      <p className="technical-value truncate !text-indigo-400 font-mono text-xs">{file?.name}</p>
                    </div>
                    <div>
                      <p className="technical-label !text-[8px] opacity-40 mb-1 uppercase tracking-widest font-bold !text-slate-500">Processing Depth</p>
                      <p className="text-sm text-slate-400 font-mono">Semantic Path: Full</p>
                    </div>
                  </div>
                </div>

                <nav className="flex flex-col gap-3">
                  <button 
                    onClick={() => setActiveTab('summary')}
                    className={`flex items-center justify-between p-4 rounded-lg font-bold text-[10px] uppercase tracking-[0.15em] transition-all border ${activeTab === 'summary' ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:bg-slate-700/40'}`}
                  >
                    <span className="flex items-center gap-3">
                      <Sparkles size={16} />
                      Summary
                    </span>
                    <ChevronRight size={14} className={activeTab === 'summary' ? 'opacity-100' : 'opacity-20'} />
                  </button>
                  <button 
                    onClick={() => setActiveTab('transcript')}
                    className={`flex items-center justify-between p-4 rounded-lg font-bold text-[10px] uppercase tracking-[0.15em] transition-all border ${activeTab === 'transcript' ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:bg-slate-700/40'}`}
                  >
                    <span className="flex items-center gap-3">
                      <FileText size={16} />
                      Transcript
                    </span>
                    <ChevronRight size={14} className={activeTab === 'transcript' ? 'opacity-100' : 'opacity-20'} />
                  </button>
                  <button 
                    onClick={() => setActiveTab('chat')}
                    className={`flex items-center justify-between p-4 rounded-lg font-bold text-[10px] uppercase tracking-[0.15em] transition-all border ${activeTab === 'chat' ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:bg-slate-700/40'}`}
                  >
                    <span className="flex items-center gap-3">
                      <MessageSquare size={16} />
                      AI Analyst
                    </span>
                    <ChevronRight size={14} className={activeTab === 'chat' ? 'opacity-100' : 'opacity-20'} />
                  </button>
                </nav>
              </div>

              {/* Main Content Area */}
              <div className="lg:col-span-9 bg-slate-800/30 border border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col backdrop-blur-sm">
                <div className="px-8 py-5 border-b border-slate-700/50 flex items-center justify-between bg-slate-900/40">
                  <h3 className="technical-label !text-slate-300 uppercase tracking-widest font-bold">Active Module: <span className="text-indigo-400">{activeTab.toUpperCase()}</span></h3>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <span className="text-[10px] font-mono text-emerald-500 uppercase font-bold">Encrypted Stream</span>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-10 relative">
                  {activeTab === 'summary' && (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="max-w-3xl"
                    >
                      <div className="whitespace-pre-wrap leading-relaxed space-y-6">
                        {result?.summary.split('\n').map((line, i) => (
                           line.match(/^\d\./) || line.includes(':') 
                            ? <h3 key={i} className="font-bold text-indigo-400 mt-8 mb-4 uppercase tracking-[0.1em] text-xs flex items-center gap-3 bg-indigo-500/5 px-4 py-2 rounded border-l-2 border-indigo-500">
                                {line}
                              </h3>
                            : <p key={i} className="text-slate-300 mb-2 leading-relaxed pl-7 border-l border-slate-700/30">{line}</p>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'transcript' && (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="space-y-6 max-w-3xl"
                    >
                      <div className="bg-slate-900/40 border border-slate-700/50 p-8 rounded-xl relative">
                        <Quote className="absolute -top-3 -left-3 text-indigo-500 bg-slate-800 rounded-full p-2" size={32} />
                        <p className="whitespace-pre-wrap text-slate-300 leading-loose">
                          {result?.transcript}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'chat' && (
                    <div className="h-full flex flex-col">
                      <div className="flex-1 space-y-6 pb-24">
                        {chatHistory.length === 0 && (
                          <div className="h-full flex flex-col items-center justify-center text-center py-24">
                            <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mb-6 border border-indigo-500/20">
                              <Sparkles size={32} className="text-indigo-400" />
                            </div>
                            <h4 className="text-slate-100 font-bold mb-2 tracking-tight">Interrogate the Content</h4>
                            <p className="text-sm text-slate-500 max-w-xs leading-relaxed">Ask specific questions about dates, speakers, action items or sentiment mentioned in the call.</p>
                          </div>
                        )}
                        {chatHistory.map((msg, i) => (
                          <div 
                            key={i} 
                            className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`max-w-[85%] rounded-2xl px-6 py-4 text-sm border ${
                              msg.role === 'user' 
                                ? 'bg-indigo-600 border-indigo-400 text-white' 
                                : 'bg-slate-900/60 border-slate-700 text-slate-200'
                            }`}>
                              <p className="technical-label !text-[8px] mb-2 !text-white/50 font-bold opacity-100 uppercase tracking-widest">
                                {msg.role === 'user' ? 'OPERATOR COMMAND' : 'AURA AI RESPONSE'}
                              </p>
                              <div className="leading-relaxed">{msg.content}</div>
                            </div>
                          </div>
                        ))}
                        {isChatLoading && (
                          <div className="flex justify-start">
                             <div className="bg-slate-900/60 border border-slate-700 rounded-2xl px-6 py-4">
                               <div className="flex items-center gap-2">
                                <Loader2 size={16} className="animate-spin text-indigo-400" />
                                <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest font-bold">Synthesizing...</span>
                               </div>
                             </div>
                          </div>
                        )}
                        <div ref={chatEndRef} />
                      </div>
                      
                      <div className="absolute bottom-10 left-10 right-10">
                        <form 
                          onSubmit={handleChat}
                          className="relative flex items-center"
                        >
                          <input 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            placeholder="Type a question about this call..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-6 pr-16 py-4 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all text-slate-100 shadow-2xl"
                          />
                          <button 
                            type="submit"
                            disabled={!chatInput.trim() || isChatLoading}
                            className="absolute right-2 px-4 h-10 bg-indigo-600 rounded-lg flex items-center justify-center hover:bg-indigo-500 transition-colors disabled:opacity-50"
                          >
                            <Send size={18} className="text-white" />
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Status Bar */}
      <footer className="h-16 border-t border-slate-700 px-8 bg-slate-900/80 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${state === 'processing' ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]'}`} />
            <span className="technical-label !text-slate-400">ENGINE: {state === 'processing' ? 'ANALYZING' : 'IDLE'}</span>
          </div>
          <div className="w-[1px] h-4 bg-slate-700"></div>
          <div className="flex items-center gap-3">
            <span className="technical-label !text-slate-500">LATENCY: 24MS</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="technical-label !text-slate-500">SECURITY: AES-256</span>
          </div>
        </div>
        <div className="hidden md:block">
          <p className="text-[10px] font-mono text-slate-600 uppercase tracking-[0.4em]">
            AuraTranscribe // Geometric Intelligence Node v3.4.2
          </p>
        </div>
      </footer>
    </div>
  );
}
