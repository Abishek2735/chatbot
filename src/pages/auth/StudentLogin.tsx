import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../utils/api";
import { Users, Hash, User, Loader2 } from "lucide-react";

export default function StudentLogin() {
  const { login, updateSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", roomCode: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.roomCode.length !== 6) { setError("Room code must be 6 characters"); return; }
    setLoading(true);
    try {
      // First verify the room exists
      const sessionInfo = await api.joinSession(form.roomCode.toUpperCase(), form.name);
      // Then get a student token
      const authData = await api.studentLogin(form.name, form.roomCode.toUpperCase());
      login({ id: authData.userId, role: "student", name: form.name, token: authData.token, roomCode: form.roomCode.toUpperCase() });
      updateSession(sessionInfo.sessionId, form.roomCode.toUpperCase());
      navigate("/student/lecture");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to join session");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-white flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md border border-slate-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-cyan-100 p-2 rounded-xl">
            <Users className="text-cyan-600" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Join a Lecture</h1>
            <p className="text-sm text-slate-500">Enter your room code to connect</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Your Name</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Your display name" required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Room Code</label>
            <div className="relative">
              <Hash className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text" value={form.roomCode}
                onChange={e => setForm({ ...form, roomCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) })}
                className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-sm font-mono uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="XK9P2M" required maxLength={6}
              />
            </div>
            <p className="text-xs text-slate-400 mt-1">6-character code from your teacher</p>
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg px-4 py-2.5 font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            Join Lecture
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-400">
          Don't have a room code? Ask your teacher.
        </p>
        <div className="mt-3 text-center">
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-600">← Back to home</Link>
        </div>
      </div>
    </div>
  );
}
