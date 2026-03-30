import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../utils/api";
import { io, Socket } from "socket.io-client";
import { Mic, MicOff, Users, Play, Square, Zap, Globe, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface Student { name: string; socketId: string; joinTime: number; confusionCount: number; lastActive: number; }
interface TranscriptEntry { text: string; timestamp: number; }
interface ConfusionAlert { name: string; time: number; message?: string; }

export default function LiveControl() {
  const { user } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [translation, setTranslation] = useState<TranscriptEntry[]>([]);
  const [confusion, setConfusion] = useState<ConfusionAlert[]>([]);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const roomCode = user?.roomCode;

  useEffect(() => {
    if (!user || !roomCode) return;
    const socket = io(import.meta.env.VITE_SOCKET_URL || "", { path: "/socket.io" });
    socketRef.current = socket;
    socket.on("connect", () => socket.emit("join_room", { roomCode, name: user.name, role: "teacher" }));
    socket.on("student_joined", (data) => toast.success(`${data.name} joined`));
    socket.on("attendance_update", ({ students: s }) => setStudents(s || []));
    socket.on("confusion_alert", (data) => {
      setConfusion(prev => [data, ...prev].slice(0, 20));
      toast.warning(`${data.name} is confused`);
    });
    socket.on("student_question", (data) => {
      setConfusion(prev => [{ ...data, isQuestion: true }, ...prev].slice(0, 20));
      toast.info(`Question from ${data.name}: ${data.message}`);
    });
    return () => { socket.disconnect(); };
  }, [user?.id, roomCode]);

  useEffect(() => { transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [transcript]);

  const startRecording = useCallback(async () => {
    if (!navigator.mediaDevices) { toast.error("Microphone not supported"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = async (e) => {
        if (e.data.size < 500 || !user) return;
        try {
          const result = await api.transcribeAudio(e.data, user.sessionId || "", "auto", user.token);
          if (result.text?.trim()) {
            const entry = { text: result.text, timestamp: Date.now() };
            setTranscript(prev => [...prev, entry]);
            socketRef.current?.emit("transcript_chunk", { roomCode, text: result.text, timestamp: Date.now() });
            // Auto-translate if session has target langs
            try {
              const tr = await api.translate([result.text], "English", "Hindi", user.token);
              if (tr.translations[0]) {
                const tEntry = { text: tr.translations[0], timestamp: Date.now() };
                setTranslation(prev => [...prev, tEntry]);
                socketRef.current?.emit("translation_update", { roomCode, text: tr.translations[0], language: "Hindi", timestamp: Date.now() });
              }
            } catch { /* translation optional */ }
          }
        } catch (err) { console.error("Transcription:", err); }
      };
      mr.start(8000); // chunk every 8 seconds
      setIsRecording(true);
      setIsLive(true);
      socketRef.current?.emit("lecture_started", { roomCode, time: Date.now() });
      toast.success("Recording started");
    } catch { toast.error("Could not access microphone"); }
  }, [user, roomCode]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current?.stream.getTracks().forEach(t => t.stop());
    setIsRecording(false);
    socketRef.current?.emit("lecture_stopped", { roomCode, time: Date.now() });
    toast.info("Recording stopped");
  }, [roomCode]);

  const handleGenerateSummary = async () => {
    if (!user?.sessionId) { toast.error("No active session"); return; }
    setGeneratingSummary(true);
    try {
      const result = await api.generateSummary(user.sessionId, user.token);
      socketRef.current?.emit("push_summary", { roomCode, summary: result.summary, chapters: result.chapters });
      toast.success("Summary generated and pushed to students");
    } catch { toast.error("Failed to generate summary"); }
    finally { setGeneratingSummary(false); }
  };

  const handlePushQuiz = async () => {
    if (!user?.sessionId) { toast.error("No active session"); return; }
    try {
      const result = await api.generateQuiz(user.sessionId, 5, user.token);
      socketRef.current?.emit("push_quiz", { roomCode, quizId: result.quizId, questions: result.questions });
      toast.success("Quiz pushed to students");
    } catch { toast.error("Failed to generate quiz"); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Control</h1>
          {roomCode && <p className="text-slate-500 text-sm">Room: <span className="font-mono font-bold text-indigo-700">{roomCode}</span></p>}
        </div>
        {isLive && <span className="flex items-center gap-1.5 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /> LIVE</span>}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Transcript */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100 flex items-center gap-2">
            <Mic size={16} className="text-indigo-500" />
            <span className="font-semibold text-slate-700 text-sm">Live Transcript</span>
          </div>
          <div className="h-48 overflow-y-auto p-3 space-y-2">
            {transcript.length === 0 ? (
              <p className="text-slate-400 text-sm text-center mt-8">Start recording to see transcript here</p>
            ) : transcript.map((t, i) => (
              <div key={i} className="text-sm text-slate-700 leading-relaxed">
                <span className="text-xs text-slate-400 mr-2">{new Date(t.timestamp).toLocaleTimeString()}</span>
                {t.text}
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        </div>

        {/* Translation */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100 flex items-center gap-2">
            <Globe size={16} className="text-cyan-500" />
            <span className="font-semibold text-slate-700 text-sm">Translation (Hindi)</span>
          </div>
          <div className="h-48 overflow-y-auto p-3 space-y-2">
            {translation.length === 0 ? (
              <p className="text-slate-400 text-sm text-center mt-8">Translation will appear here</p>
            ) : translation.map((t, i) => (
              <div key={i} className="text-sm text-slate-700 leading-relaxed">
                <span className="text-xs text-slate-400 mr-2">{new Date(t.timestamp).toLocaleTimeString()}</span>
                {t.text}
              </div>
            ))}
          </div>
        </div>

        {/* Attendance */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2"><Users size={16} className="text-green-500" /><span className="font-semibold text-slate-700 text-sm">Attendance</span></div>
            <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">{students.length} joined</span>
          </div>
          <div className="h-48 overflow-y-auto">
            {students.length === 0 ? (
              <p className="text-slate-400 text-sm text-center mt-8">Students will appear here when they join</p>
            ) : students.map(s => (
              <div key={s.socketId} className="flex items-center justify-between px-3 py-2 border-b border-slate-50 hover:bg-slate-50">
                <div>
                  <span className="text-sm font-medium text-slate-800">{s.name}</span>
                  <span className="text-xs text-slate-400 ml-2">{new Date(s.joinTime).toLocaleTimeString()}</span>
                </div>
                {s.confusionCount > 0 && (
                  <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{s.confusionCount} confused</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-3 border-b border-slate-100 flex items-center gap-2">
            <Zap size={16} className="text-amber-500" />
            <span className="font-semibold text-slate-700 text-sm">Controls</span>
          </div>
          <div className="p-4 space-y-3">
            {!isRecording ? (
              <button onClick={startRecording}
                className="w-full bg-green-600 hover:bg-green-700 text-white rounded-lg px-4 py-2.5 font-medium flex items-center justify-center gap-2 transition-all">
                <Play size={16} /> Start Recording
              </button>
            ) : (
              <button onClick={stopRecording}
                className="w-full bg-red-500 hover:bg-red-600 text-white rounded-lg px-4 py-2.5 font-medium flex items-center justify-center gap-2 transition-all animate-pulse">
                <Square size={16} /> Stop Recording
              </button>
            )}
            <button onClick={handleGenerateSummary} disabled={generatingSummary}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2.5 font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-60">
              {generatingSummary ? "Generating..." : "Generate & Push Summary"}
            </button>
            <button onClick={handlePushQuiz}
              className="w-full bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg px-4 py-2.5 font-medium flex items-center justify-center gap-2 transition-all">
              <Zap size={16} /> Push Quiz to Students
            </button>
          </div>
        </div>
      </div>

      {/* Confusion feed */}
      {confusion.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200 shadow-sm">
          <div className="p-3 border-b border-amber-100 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" />
            <span className="font-semibold text-slate-700 text-sm">Confusion & Questions</span>
          </div>
          <div className="divide-y divide-slate-50 max-h-40 overflow-y-auto">
            {confusion.map((c, i) => (
              <div key={i} className="px-3 py-2 flex items-start gap-2">
                <span className="w-2 h-2 mt-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                <div>
                  <span className="text-sm font-medium text-slate-800">{c.name}</span>
                  {c.message && <span className="text-sm text-slate-600 ml-2">"{c.message}"</span>}
                  <span className="text-xs text-slate-400 ml-2">{new Date(c.time).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
