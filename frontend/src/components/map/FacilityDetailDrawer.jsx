import React from 'react';
import { X, Navigation, Phone, Clock, MapPin, CheckCircle2, MessageCircle, ExternalLink } from 'lucide-react';

export default function FacilityDetailDrawer({ facility, onClose, onNavigate }) {
  if (!facility) return null;

  // Format nomor WhatsApp (08xxx -> 628xxx)
  const getWhatsAppUrl = (phone) => {
    if (!phone) return null;
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.substring(1);
    }
    return `https://wa.me/${clean}?text=Halo%20${encodeURIComponent(facility.name)},%20saya%20ingin%20bertanya%20mengenai%20layanan%20kesehatan.`;
  };

  const waUrl = getWhatsAppUrl(facility.phone);

  return (
    <div className="hidden md:flex flex-col absolute top-4 left-4 bottom-4 w-96 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 z-[1001] overflow-hidden animate-in slide-in-from-left duration-200">
      {/* Header Image / Hero */}
      <div className="relative h-48 w-full bg-slate-100 shrink-0">
        <img
          src={facility.photo_url || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'}
          alt={facility.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-black/20" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors"
          title="Tutup Detail"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Category Pill & 24h Badge */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white shadow-sm">
            {facility.category?.name || 'Fasilitas Kesehatan'}
          </span>
          {facility.is_open_24_hours && (
            <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500 text-white shadow-sm flex items-center gap-1">
              <Clock className="w-3 h-3" /> 24 JAM
            </span>
          )}
        </div>
      </div>

      {/* Content Body (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 leading-snug">{facility.name}</h2>
          <p className="flex items-start gap-1.5 text-xs text-slate-600 mt-1.5 leading-relaxed">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            {facility.address || 'Desa Bondo, Bangsri, Jepara'}
          </p>
        </div>

        {/* Operating Hours */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold text-slate-700">Jam Operasional</div>
            <div className="text-xs text-slate-600 mt-0.5">{facility.operating_hours || 'Informasi jam buka hubungi pihak faskes'}</div>
          </div>
        </div>

        {/* Description */}
        {facility.description && (
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Tentang Fasilitas</h3>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50/50 p-3 rounded-xl border border-slate-100">
              {facility.description}
            </p>
          </div>
        )}

        {/* Services Badges */}
        {facility.services && facility.services.length > 0 && (
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Layanan & Fasilitas</h3>
            <div className="flex flex-wrap gap-1.5">
              {facility.services.map((svc, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/70"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                  {svc}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Actions */}
      <div className="p-3.5 bg-slate-50/90 border-t border-slate-200/80 flex items-center gap-2 shrink-0">
        <button
          onClick={() => onNavigate(facility)}
          className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition-all"
        >
          <Navigation className="w-4 h-4" />
          Rute ke Sini
        </button>

        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 bg-green-500 hover:bg-green-600 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-md shadow-green-500/20 flex items-center justify-center gap-1.5 transition-all"
            title="Chat via WhatsApp"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        )}
      </div>
    </div>
  );
}
