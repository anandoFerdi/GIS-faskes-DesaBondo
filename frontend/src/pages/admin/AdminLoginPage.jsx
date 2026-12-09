import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Loader2, ArrowLeft, Eye, EyeOff, Clock, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminLogin } from '../../services/api';

const COOLDOWN_STORAGE_KEY = 'admin_login_cooldown';

function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    const hh = String(hours).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  return `${mm}:${ss}`;
}

function formatCooldownText(totalSeconds) {
  const safeSeconds = Math.max(1, Math.ceil(totalSeconds));
  if (safeSeconds >= 3600) {
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    return minutes > 0 ? `${hours} jam ${minutes} menit` : `${hours} jam`;
  }
  if (safeSeconds >= 60) {
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return seconds > 0 ? `${minutes} menit ${seconds} detik` : `${minutes} menit`;
  }
  return `${safeSeconds} detik`;
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [cooldownStage, setCooldownStage] = useState(null);
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const navigate = useNavigate();

  // Pulihkan status cooldown saat halaman dimuat ulang
  useEffect(() => {
    try {
      const saved = localStorage.getItem(COOLDOWN_STORAGE_KEY);
      if (!saved) return;

      const parsed = JSON.parse(saved);
      if (parsed?.lockedUntil && parsed.lockedUntil > Date.now()) {
        setLockedUntil(parsed.lockedUntil);
        setCooldownStage(parsed.stage || null);
        setCooldownRemaining(Math.ceil((parsed.lockedUntil - Date.now()) / 1000));
        if (parsed.email) {
          setEmail((prev) => prev || parsed.email);
        }
      } else {
        localStorage.removeItem(COOLDOWN_STORAGE_KEY);
      }
    } catch {
      localStorage.removeItem(COOLDOWN_STORAGE_KEY);
    }
  }, []);

  // Hitung mundur akurat berbasis timestamp agar tidak meleset saat tab di-background
  useEffect(() => {
    if (!lockedUntil) {
      setCooldownRemaining(0);
      return;
    }

    const updateTimer = () => {
      const diffSeconds = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (diffSeconds <= 0) {
        setLockedUntil(null);
        setCooldownRemaining(0);
        setCooldownStage(null);
        localStorage.removeItem(COOLDOWN_STORAGE_KEY);
      } else {
        setCooldownRemaining(diffSeconds);
      }
    };

    updateTimer();
    const intervalId = setInterval(updateTimer, 1000);

    return () => clearInterval(intervalId);
  }, [lockedUntil]);

  const activateCooldown = (retryAfterSeconds, stage, targetEmail) => {
    const safeSeconds = Math.max(1, Number(retryAfterSeconds) || 60);
    const targetLockedUntil = Date.now() + safeSeconds * 1000;

    setLockedUntil(targetLockedUntil);
    setCooldownRemaining(safeSeconds);
    setCooldownStage(stage || null);
    setRemainingAttempts(null);

    try {
      localStorage.setItem(
        COOLDOWN_STORAGE_KEY,
        JSON.stringify({
          email: targetEmail,
          lockedUntil: targetLockedUntil,
          stage: stage || null,
        })
      );
    } catch {
      // Abaikan jika storage penuh/dibatasi
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (cooldownRemaining > 0) return;

    if (!email || !password) {
      toast.error('Email dan kata sandi wajib diisi.');
      return;
    }

    if (!email.includes('@')) {
      toast.error('Alamat email harus mengandung karakter "@".');
      return;
    }

    try {
      setIsLoading(true);
      await adminLogin(email, password);
      localStorage.removeItem(COOLDOWN_STORAGE_KEY);
      setLockedUntil(null);
      setCooldownRemaining(0);
      setCooldownStage(null);
      setRemainingAttempts(null);
      toast.success('Login berhasil! Selamat datang.');
      navigate('/admin/dashboard');
    } catch (err) {
      console.error('Login error:', err);
      const status = err.response?.status;
      const data = err.response?.data || {};

      if (status === 429) {
        const retryAfter = data.retry_after || 60;
        activateCooldown(retryAfter, data.cooldown_stage, email);
        toast.error(
          `Terlalu banyak percobaan. Tunggu ${formatCooldownText(retryAfter)} lagi.`
        );
      } else if (status === 401 && data.retry_after) {
        activateCooldown(data.retry_after, data.cooldown_stage, email);
        toast.error(
          `Email atau password salah. Login dikunci sementara selama ${formatCooldownText(data.retry_after)}.`
        );
      } else if (status === 401 && typeof data.remaining_attempts === 'number') {
        setRemainingAttempts(data.remaining_attempts);
        toast.error(
          `Email atau password salah. Sisa ${data.remaining_attempts} percobaan.`
        );
      } else {
        toast.error(data.message || 'Email atau password salah.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const isLocked = cooldownRemaining > 0;

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Subtle Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Return link */}
      <Link
        to="/"
        className="absolute top-6 left-6 text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Peta Publik
      </Link>

      {/* Card Login */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 p-8 z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-emerald-50 text-emerald-600 rounded-2xl mb-3 border border-emerald-100">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Portal Admin GIS</h1>
          <p className="text-xs text-slate-500 mt-1">
            Pemerintah Desa Bondo, Kec. Bangsri, Kab. Jepara
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Alamat Email
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@desabondo.id"
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Kata Sandi
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
                title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Info Sisa Percobaan */}
          {!isLocked && remainingAttempts !== null && remainingAttempts > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                Email atau kata sandi salah. Tersisa <strong>{remainingAttempts}x</strong> percobaan sebelum jeda pengamanan aktif.
              </span>
            </div>
          )}

          {/* Banner Cooldown Bertahap */}
          {isLocked && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-800">
                  <Clock className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    Login Dibatasi Sementara{cooldownStage ? ` (Tahap ${cooldownStage}/5)` : ''}
                  </span>
                </div>
                <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-red-100 text-red-700 border border-red-200">
                  {formatClock(cooldownRemaining)}
                </span>
              </div>
              <p className="text-[11px] text-red-700 leading-relaxed">
                Terlalu banyak percobaan login gagal. Silakan tunggu{' '}
                <strong>{formatCooldownText(cooldownRemaining)}</strong> sebelum mencoba lagi.
              </p>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || isLocked}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Memverifikasi...
                </>
              ) : isLocked ? (
                <>
                  <Clock className="w-4 h-4" />
                  Tunggu {formatClock(cooldownRemaining)}
                </>
              ) : (
                'Masuk ke Dashboard'
              )}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400">
            Hanya petugas berwenang yang memiliki hak akses sistem ini.
          </p>
        </div>
      </div>
    </div>
  );
}
