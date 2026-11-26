import React from 'react';
import { Crosshair, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function MapActionButtons({
  onCenterUserLocation,
  onOpenReportModal,
  isBottomCardActive,
}) {
  return (
    <div
      className={`fixed right-3 md:right-5 z-[999] flex flex-col items-end gap-2.5 transition-all duration-300 pointer-events-auto ${
        isBottomCardActive ? 'bottom-[34dvh] md:bottom-6' : 'bottom-6'
      }`}
    >
      {/* Tombol Re-center GPS */}
      <button
        onClick={onCenterUserLocation}
        title="Pusatkan ke Lokasi Saya"
        className="w-11 h-11 md:w-12 md:h-12 bg-white/95 backdrop-blur-md hover:bg-white text-slate-700 active:scale-95 rounded-2xl shadow-lg shadow-slate-900/10 border border-slate-200/80 flex items-center justify-center transition-all"
      >
        <Crosshair className="w-5 h-5 text-emerald-600" />
      </button>

      {/* Tombol Utama: Laporkan Jalan Rusak */}
      <button
        onClick={onOpenReportModal}
        className="py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-95 text-white text-xs md:text-sm font-bold rounded-2xl shadow-xl shadow-orange-500/25 flex items-center gap-2 transition-all border border-amber-300/30"
      >
        <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-white shrink-0" />
        <span>Laporkan Jalan Rusak</span>
      </button>

      {/* Tautan Halus Login Admin */}
      <Link
        to="/admin/login"
        className="py-1.5 px-2.5 bg-white/80 backdrop-blur-md hover:bg-white text-[11px] font-medium text-slate-600 hover:text-slate-900 rounded-xl shadow-sm border border-slate-200/60 flex items-center gap-1.5 transition-all"
        title="Masuk ke Panel Admin"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
        <span>Login Admin</span>
      </Link>
    </div>
  );
}
