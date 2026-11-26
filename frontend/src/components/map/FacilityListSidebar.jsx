import React from 'react';
import {
  X,
  MapPin,
  Building2,
  Clock,
  Navigation,
  Info,
  SearchX,
  ChevronRight,
} from 'lucide-react';

export default function FacilityListSidebar({
  isOpen,
  onClose,
  facilities = [],
  selectedFacilityId,
  onSelectFacility,
  onStartRoute,
  onOpenDetail,
}) {
  if (!isOpen) return null;

  return (
    <div className="absolute top-[124px] left-3 md:left-4 bottom-4 w-[calc(100%-24px)] sm:w-84 md:w-96 max-h-[calc(100dvh-140px)] bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 z-[1001] flex flex-col overflow-hidden animate-in slide-in-from-left duration-200 pointer-events-auto">
      {/* 1. Header Sidebar */}
      <div className="p-3.5 px-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-800 text-sm">Fasilitas Kesehatan</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                {facilities.length}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Desa Bondo, Jepara</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
          title="Tutup Sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Daftar List Faskes (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 divide-y-0">
        {facilities.length === 0 ? (
          <div className="py-12 px-4 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <SearchX className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-slate-700">Faskes tidak ditemukan</p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-[200px]">
              Coba gunakan kata kunci pencarian lain atau pilih kategori lain.
            </p>
          </div>
        ) : (
          facilities.map((faskes) => {
            const isSelected = selectedFacilityId === faskes.id;
            const photoUrl =
              faskes.photo_url ||
              'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=400&q=80';

            return (
              <div
                key={faskes.id}
                onClick={() => onSelectFacility(faskes)}
                className={`group relative p-2.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col gap-2.5 ${
                  isSelected
                    ? 'bg-emerald-50/80 border-emerald-500 shadow-md ring-1 ring-emerald-500/20'
                    : 'bg-white hover:bg-slate-50/80 border-slate-200/80 hover:border-slate-300 shadow-xs'
                }`}
              >
                {/* Highlight Indicator Bar on left when selected */}
                {isSelected && (
                  <div className="absolute left-0 top-3 bottom-3 w-1 bg-emerald-600 rounded-r-full" />
                )}

                <div className="flex items-start gap-3 pl-1">
                  {/* Photo Thumbnail */}
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100 shadow-xs">
                    <img
                      src={photoUrl}
                      alt={faskes.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.src =
                          'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=400&q=80';
                      }}
                    />
                  </div>

                  {/* Info Column */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/60">
                        {faskes.category?.name || 'Fasilitas Medis'}
                      </span>
                      {faskes.is_open_24_hours ? (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          24 Jam
                        </span>
                      ) : (
                        faskes.operating_hours && (
                          <span className="text-[9px] font-medium text-slate-500 truncate max-w-[120px] flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5 shrink-0" />
                            {faskes.operating_hours}
                          </span>
                        )
                      )}
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors truncate">
                      {faskes.name}
                    </h4>

                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                      {faskes.address || 'Desa Bondo, Jepara'}
                    </p>
                  </div>
                </div>

                {/* Quick Action Footer on Card */}
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100/80 gap-1.5">
                  <div className="flex items-center gap-1">
                    {onStartRoute && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartRoute(faskes);
                        }}
                        className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all shadow-xs"
                        title="Buka Navigasi Rute"
                      >
                        <Navigation className="w-2.5 h-2.5" />
                        Rute
                      </button>
                    )}

                    {onOpenDetail && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDetail(faskes);
                        }}
                        className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all"
                        title="Lihat Detail Lengkap"
                      >
                        <Info className="w-2.5 h-2.5" />
                        Detail
                      </button>
                    )}
                  </div>

                  <span className="text-[10px] font-medium text-slate-400 group-hover:text-emerald-600 flex items-center gap-0.5 transition-colors">
                    Zoom Peta <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 3. Footer info */}
      <div className="p-2.5 px-4 bg-slate-50/90 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
        <span>Klik faskes untuk fly-to lokasi</span>
        <span className="font-semibold text-emerald-600">Web GIS Bondo</span>
      </div>
    </div>
  );
}
