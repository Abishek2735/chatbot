import { useNavigate } from "react-router";
import { GraduationCap, Users, Mic, Globe, Zap, Shield } from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 flex flex-col">
      <header className="p-6 flex items-center gap-2">
        <GraduationCap className="text-indigo-600" size={28} />
        <span className="text-xl font-bold text-slate-800">EduSense</span>
        <span className="text-xs text-slate-500 ml-1">Multilingual Lecture Assistant</span>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-4 text-center">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4">
            Real-Time Multilingual<br />
            <span className="text-indigo-600">Lecture Assistant</span>
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            AI-powered speech-to-text, live translation in 9+ languages, automatic summaries,
            smart quizzes, and real-time student engagement tracking.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-lg">
          <button
            onClick={() => navigate("/auth/teacher-login")}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl p-6 flex flex-col items-center gap-3 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
          >
            <div className="bg-indigo-500 p-3 rounded-full">
              <GraduationCap size={28} />
            </div>
            <div>
              <div className="font-bold text-lg">I'm a Teacher</div>
              <div className="text-indigo-200 text-sm">Start & manage lectures</div>
            </div>
          </button>

          <button
            onClick={() => navigate("/auth/student-login")}
            className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl p-6 flex flex-col items-center gap-3 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
          >
            <div className="bg-cyan-500 p-3 rounded-full">
              <Users size={28} />
            </div>
            <div>
              <div className="font-bold text-lg">I'm a Student</div>
              <div className="text-cyan-200 text-sm">Join a live lecture</div>
            </div>
          </button>
        </div>

        <div className="mt-16 grid grid-cols-2 md:grid-cols-3 gap-4 max-w-3xl w-full">
          {[
            { icon: Mic, label: "Live Transcription", desc: "Whisper AI speech-to-text" },
            { icon: Globe, label: "9+ Languages", desc: "IndicTrans2 translation" },
            { icon: Zap, label: "Real-Time", desc: "WebSocket-powered" },
            { icon: Shield, label: "RBAC Auth", desc: "Teacher & student roles" },
            { icon: GraduationCap, label: "AI Summaries", desc: "Auto chapter generation" },
            { icon: Users, label: "Attendance", desc: "Live student tracking" },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="bg-white rounded-xl p-4 border border-slate-200 text-left shadow-sm">
              <Icon className="text-indigo-500 mb-2" size={20} />
              <div className="font-semibold text-slate-800 text-sm">{label}</div>
              <div className="text-xs text-slate-400">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
