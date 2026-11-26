import React, { useState } from 'react';
import { X, Navigation, Phone, Clock, MapPin, CheckCircle2, ChevronUp, ChevronDown, MessageCircle } from 'lucide-react';

export default function MobileFacilityCard({ facility, onClose, onNavigate }) {
  const [isExpanded, setIsExpanded] = useState(false);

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
    <div
      className={`md:hidden fixed inset-x-0 bottom-0 z-[1002] bg-white rounded-t-3xl shadow-2xl border-t border-slate-200/90 transition-all duration-300 ease-in-out flex flex-col ${
        isExpanded ? 'h-[82dvh]' : 'max-h-[36dvh]'
      }`}
    >
      {/* Swipe/Drag Indicator & Toggle */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full pt-2.5 pb-1 flex flex-col items-center justify-center cursor-pointer select-none"
      >
        <div className="w-12 h-1.5 bg-slate-300 rounded-full mb-1" />
      </div>

      {/* Header Info (Level 1 Compact) */}
      <div className="px-4 pb-3 flex items-start gap-3 relative shrink-0">
        <img
          src={facility.photo_url || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=400&q=80'}
          alt={facility.name}
          className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-200"
        />

        <div className="flex-1 min-w-0 pr-7">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {facility.category?.name || 'Faskes'}
            </span>
            {facility.is_open_24_hours && (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500 text-white">
                24 JAM
              </span>
            )}
          </div>
          <h2 className="text-sm font-bold text-slate-900 truncate leading-tight">{facility.name}</h2>
          <p className="text-xs text-slate-500 truncate mt-0.5 flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            {facility.operating_hours || 'Buka setiap hari'}
          </p>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-0 right-3 p-1.5 text-slate-400 hover:text-slate-600 rounded-full"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Action Buttons (Level 1) */}
      <div className="px-4 pb-3 pt-1 flex items-center gap-2 shrink-0 border-b border-slate-100">
        <button
          onClick={() => onNavigate(facility)}
          className="flex-1 py-2 px-3 bg-emerald-600 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition-all"
        >
          <Navigation className="w-4 h-4" />
          Rute ke Sini
        </button>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="py-2 px-3 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1 transition-all"
        >
          {isExpanded ? (
            <>
              Tutup <ChevronDown className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Detail <ChevronUp className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Level 2: Expanded Body (Visible when isExpanded = true) */}
      {isExpanded && (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* Address */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Alamat</h3>
            <p className="text-xs text-slate-700 leading-relaxed flex items-start gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              {facility.address || 'Desa Bondo, Kecamatan Bangsri, Kabupaten Jepara'}
            </p>
          </div>

          {/* Description */}
          {facility.description && (
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Deskripsi</h3>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                {facility.description}
              </p>
            </div>
          )}

          {/* Services */}
          {facility.services && facility.services.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Layanan Tersedia</h3>
              <div className="flex flex-wrap gap-1.5">
                {facility.services.map((svc, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    {svc}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sticky WhatsApp / Call at the bottom of expanded sheet */}
          {waUrl && (
            <div className="pt-2 pb-4">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 bg-green-500 hover:bg-green-600 text-white text-xs font-bold rounded-xl shadow-md shadow-green-500/20 flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                Hubungi via WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
