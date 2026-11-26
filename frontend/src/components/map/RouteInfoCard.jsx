import React from 'react';
import { X, Navigation, AlertTriangle, ExternalLink, Clock, Compass } from 'lucide-react';

export default function RouteInfoCard({ routeData, destination, hazards, onClose }) {
  if (!routeData || !destination) return null;

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;

  return (
    <div className="absolute top-20 left-3 right-3 md:top-4 md:right-4 md:left-auto md:w-96 z-[1001] bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 p-4 animate-in fade-in slide-in-from-top-4 duration-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <Compass className="w-3.5 h-3.5" /> Panduan Navigasi Rute
          </span>
          <h3 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">Menuju: {destination.name}</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full"
          title="Tutup Navigasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Metrics: Distance & Duration */}
      <div className="grid grid-cols-2 gap-2 my-3">
        <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 font-medium">Jarak Estimasi</div>
            <div className="text-sm font-bold text-slate-800">{routeData.distanceKm} km</div>
          </div>
        </div>

        <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 font-medium">Waktu Tempuh</div>
            <div className="text-sm font-bold text-slate-800">{routeData.durationMinutes} menit</div>
          </div>
        </div>
      </div>

      {/* Road Damage Hazard Warning Banner */}
      {hazards && hazards.length > 0 && (
        <div className="mb-3 p-3 bg-amber-50 rounded-xl border border-amber-200/80">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs mb-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Perhatian: {hazards.length} Titik Jalan Rusak Terdeteksi</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed mb-2">
            Terdapat kerusakan jalan terverifikasi dalam radius &lt; 50 meter dari jalur ini. Harap berkendara hati-hati.
          </p>
          <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
            {hazards.map((h, i) => (
              <div key={i} className="text-[10px] p-1.5 rounded-lg bg-white/80 border border-amber-200 flex items-center justify-between">
                <span className="font-medium text-slate-700 truncate max-w-[180px]">
                  {h.description || 'Jalan Rusak'}
                </span>
                <span className={`px-1.5 py-0.2 rounded font-semibold uppercase ${
                  h.severity === 'berat' ? 'bg-red-100 text-red-700' :
                  h.severity === 'sedang' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {h.severity}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-1">
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Buka di Google Maps
        </a>

        <button
          onClick={onClose}
          className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all"
        >
          Tutup Rute
        </button>
      </div>
    </div>
  );
}
