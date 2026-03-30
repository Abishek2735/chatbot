import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { io, Socket } from "socket.io-client";
import { Frown, Globe, Volume2, MessageSquare, Mic } from "lucide-react";
import { toast } from "sonner";

interface TranscriptEntry { text: string; timestamp: number; keywords?: string[]; }
interface TranslationEntry { text: string; timestamp: number; language: string; }

const KEYWORDS = ["important", "note", "remember", "definition", "formula", "theorem", "example"];

function highlightKeywords(text: string) {
  const words = text.split(/(\s+)/);
  return words.map((word, i) => {
    const clean = word.toLowerCase().replace(/[^a-z]/g, "");
    if (KEYWORDS.includes(clean)) {
      return <mark key={i} className="bg-yellow-200 text-yellow-900 rounded px-0.5">{word}</mark>;
    }
    return word;
  });
}

export default function LiveLecture() {
  const { user } = useAuth();
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [translation, setTranslation] = useState<TranslationEntry[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [confusedSent, setConfusedSent] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [question, setQuestion] = useState("");
  const [selectedLang, setSelectedLang] = useState("Hindi");
  const socketRef = useRef<Socket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const roomCode = user?.roomCode;

  useEffect(() => {
    if (!user || !roomCode) return;
    const socket = io(import.meta.env.VITE_SOCKET_URL || "", { path: "/socket.io" });
    socketRef.current = socket;
    socket.on("connect", () => {
      socket.emit("join_room", { roomCode, name: user.name, role: "student" });
    });
    socket.on("transcript_update", (data) => {
      setTranscript(prev => [...prev, { text: data.text, timestamp: data.timestamp || Date.now() }]);
      setIsLive(true);
    });
    socket.on("translation_update", (data) => {
      setTranslation(prev => [...prev, { text: data.text, timestamp: data.timestamp || Date.now(), language: data.language }]);
    });
    socket.on("lecture_started", () => { setIsLive(true); toast.success("Lecture started!"); });
    socket.on("lecture_stopped", () => { setIsLive(false); toast.info("Lecture ended"); });
    socket.on("quiz_pushed", () => { toast.success("New quiz available! Go to Quiz tab."); });
    socket.on("summary_ready", () => { toast.success("Summary available in Notes tab!"); });
    return () => { socket.disconnect(); };
  }, [user?.id, roomCode]);

  useEffect(() => { transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [transcript]);

  const sendConfused = useCallback(() => {
    if (!roomCode) return;
    socketRef.current?.emit("student_confused", { roomCode, name: user?.name, timestamp: Date.now() });
    setConfusedSent(true);
    toast.info("Sent confused signal to teacher");
    setTimeout(() => setConfusedSent(false), 5000);
  }, [roomCode, user?.name]);

  const sendQuestion = useCallback(() => {
    if (!question.trim() || !roomCode) return;
    socketRef.current?.emit("student_question", { roomCode, name: user?.name, message: question, timestamp: Date.now() });
    toast.success("Question sent to teacher");
    setQuestion(""); setShowQuestionModal(false);
  }, [question, roomCode, user?.name]);

  const speakTranslation = useCallback(() => {
    const last = translation[translation.length - 1];
    if (!last) { toast.info("No translation to speak yet"); return; }
    const utterance = new SpeechSynthesisUtterance(last.text);
    utterance.lang = selectedLang === "Hindi" ? "hi-IN" : selectedLang === "Tamil" ? "ta-IN" : selectedLang === "Telugu" ? "te-IN" : "en-US";
    speechSynthesis.speak(utterance);
  }, [translation, selectedLang]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Live Lecture</h1>
          {roomCode && <p className="text-slate-500 text-sm">Room: <span className="font-mono font-bold text-cyan-700">{roomCode}</span></p>}
        </div>
        {isLive
          ? <span className="flex items-center gap-1.5 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /> LIVE</span>
          : <span className="flex items-center gap-1.5 bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-sm">Waiting for lecture...</span>
        }
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Live Transcript */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100 flex items-center gap-2">
            <Mic size={15} className="text-indigo-500" />
            <span className="font-semibold text-slate-700 text-sm">Live Transcript</span>
          </div>
          <div className="h-64 overflow-y-auto p-3 space-y-2" aria-live="polite">
            {transcript.length === 0 ? (
              <p className="text-slate-400 text-sm text-center mt-8">Transcript will appear here when teacher starts recording</p>
            ) : transcript.map((t, i) => (
              <div key={i} className="text-sm text-slate-700 leading-relaxed">
                <span className="text-xs text-slate-400 block mb-0.5">{new Date(t.timestamp).toLocaleTimeString()}</span>
                <span>{highlightKeywords(t.text)}</span>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        </div>

        {/* Translation */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2"><Globe size={15} className="text-cyan-500" /><span className="font-semibold text-slate-700 text-sm">Translation</span></div>
            <select value={selectedLang} onChange={e => setSelectedLang(e.target.value)}
              className="text-xs border border-slate-200 rounded px-2 py-1 bg-white focus:outline-none">
              {["Hindi", "Tamil", "Telugu", "Bengali", "Kannada"].map(l => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div className="h-64 overflow-y-auto p-3 space-y-2">
            {translation.length === 0 ? (
              <p className="text-slate-400 text-sm text-center mt-8">Translation will appear here</p>
            ) : translation.map((t, i) => (
              <div key={i} className="text-sm text-slate-700 leading-relaxed">
                <span className="text-xs text-slate-400 block mb-0.5">{new Date(t.timestamp).toLocaleTimeString()}</span>
                {t.text}
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-slate-100">
            <button onClick={speakTranslation} className="flex items-center gap-1.5 text-xs text-cyan-600 hover:text-cyan-700 font-medium">
              <Volume2 size={14} /> Speak Last Translation
            </button>
          </div>
        </div>

        {/* Interaction panel */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100">
            <span className="font-semibold text-slate-700 text-sm">Interaction</span>
          </div>
          <div className="p-4 space-y-3">
            <button
              onClick={sendConfused} disabled={confusedSent}
              className={`w-full rounded-lg px-4 py-3 font-medium flex items-center justify-center gap-2 transition-all ${confusedSent ? "bg-amber-100 text-amber-600 cursor-default" : "bg-amber-500 hover:bg-amber-600 text-white"}`}
            >
              <Frown size={18} /> {confusedSent ? "Signal Sent!" : "I'm Confused"}
            </button>
            <button onClick={() => setShowQuestionModal(true)}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg px-4 py-3 font-medium flex items-center justify-center gap-2 transition-all">
              <MessageSquare size={18} /> Ask a Question
            </button>
            <button onClick={speakTranslation}
              className="w-full bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-lg px-4 py-3 font-medium flex items-center justify-center gap-2 transition-all">
              <Volume2 size={18} /> Playback Translation
            </button>
            <p className="text-xs text-slate-400 text-center">Yellow highlights = important keywords</p>
          </div>
        </div>
      </div>

      {/* Question modal */}
      {showQuestionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h3 className="font-bold text-slate-900 mb-3">Ask a Question</h3>
            <textarea
              value={question} onChange={e => setQuestion(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 h-24 resize-none"
              placeholder="Type your question..."
            />
            <div className="flex gap-2 mt-3">
              <button onClick={sendQuestion} className="flex-1 bg-cyan-600 text-white rounded-lg px-4 py-2 font-medium text-sm hover:bg-cyan-700">Send</button>
              <button onClick={() => setShowQuestionModal(false)} className="flex-1 border border-slate-300 rounded-lg px-4 py-2 font-medium text-sm hover:bg-slate-50">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
