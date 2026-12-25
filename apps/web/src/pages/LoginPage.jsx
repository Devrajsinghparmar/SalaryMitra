import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Wallet, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

function formatCountdown(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('dev@example.com');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retrySeconds, setRetrySeconds] = useState(0);

  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = setInterval(() => {
      setRetrySeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retrySeconds]);

  if (user) return <Navigate to="/" replace />;

  const toggleMode = () => {
    const nextMode = !isRegister;
    setIsRegister(nextMode);
    setError('');
    setShowPassword(false);
    if (nextMode) {
      setName('');
      setEmail('');
      setPassword('');
    } else {
      setEmail('dev@example.com');
      setPassword('Password123!');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (retrySeconds > 0) return;
    setBusy(true);
    setError('');
    try {
      if (isRegister) {
        await api.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
        });
      }
      await login(email.trim(), password);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429) {
        const headerVal =
          err?.response?.headers?.['retry-after'] ||
          err?.response?.headers?.['ratelimit-reset'];
        const parsedSeconds = Number(headerVal);
        const waitSeconds = !Number.isNaN(parsedSeconds) && parsedSeconds > 0 ? parsedSeconds : 60;
        setRetrySeconds(waitSeconds);
        setError('');
        return;
      }

      const data = err?.response?.data;
      const detailMsg = Array.isArray(data?.details)
        ? data.details.map((d) => d.message || d).join(', ')
        : data?.errors
          ? Object.values(data.errors).flat().join(', ')
          : null;
      setError(detailMsg || data?.message || err?.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
            <Wallet size={24} />
          </div>
          <h1 className="text-2xl font-bold text-white">Salary Mitra</h1>
          <p className="text-sm text-slate-400 mt-1">
            {isRegister ? 'Create your personal finance workspace' : 'Sign in to manage salary, EMIs & savings'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#0b101d] border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl"
        >
          {retrySeconds > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs px-3.5 py-2.5 rounded-xl">
              Too many authentication attempts. Try again in{' '}
              <span className="font-bold tabular-nums text-amber-300">
                {formatCountdown(retrySeconds)}
              </span>
              .
            </div>
          )}

          {error && retrySeconds === 0 && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs px-3.5 py-2.5 rounded-xl">
              {error}
            </div>
          )}

          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                className="w-full bg-[#060913] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                placeholder="Devraj Singh"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Email</label>
            <input
              type="email"
              required
              className="w-full bg-[#060913] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                className="w-full bg-[#060913] border border-slate-800 rounded-xl pl-4 pr-11 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                placeholder="Min 8 chars (e.g., Password123!)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {isRegister && (
              <p className="text-[11px] text-slate-500 mt-1.5">
                Use at least 8 characters with uppercase, lowercase, a number, and a symbol.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy || retrySeconds > 0}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
          >
            {retrySeconds > 0
              ? `Locked (${formatCountdown(retrySeconds)})`
              : busy
                ? 'Please wait...'
                : isRegister
                  ? 'Create Account'
                  : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400">
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            onClick={toggleMode}
            className="text-emerald-400 hover:underline font-semibold cursor-pointer"
          >
            {isRegister ? 'Sign In' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
}