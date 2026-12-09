import React from 'react';
import {
  X,
  ClipboardList,
  Clock,
  CheckCircle2,
  Wrench,
  XCircle,
  MapPin,
  RefreshCw,
  MessageSquare,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

const STATUS_CONFIG = {
  pending: {
    label: 'Menunggu Verifikasi',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Clock,
  },
  verified: {
    label: 'Terverifikasi',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  repaired: {
    label: 'Sudah Diperbaiki',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: Wrench,
  },
  rejected: {
    label: 'Ditolak',
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircle,
  },
};

export default function MyRoadReportsModal({
  isOpen,
  onClose,
  reports = [],
  isLoading = false,
  onRefresh,
  onLocateReport,
  onOpenNewReport,
  highlightedIds = [],
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4">
      <div className="w-full h-full md:h-auto md:max-h-[88vh] md:max-w-2xl bg-white md:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600 rounded-xl">
              <ClipboardList className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">Riwayat Laporan Saya</h2>
              <p className="text-[11px] text-slate-400">
                Pantau status tindak lanjut laporan kerusakan jalan dari perangkat ini
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                title="Perbarui status laporan"
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-full transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50">
          {isLoading && reports.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 flex flex-col items-center">
              <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mb-2" />
              <span className="text-xs font-semibold text-slate-600">
                Memuat riwayat laporan Anda...
              </span>
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3">
              <ClipboardList className="w-11 h-11 text-slate-300 mx-auto" />
              <div>
                <h3 className="text-sm font-bold text-slate-800">Belum Ada Laporan</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Anda belum pernah mengirim laporan kerusakan jalan dari perangkat ini.
                </p>
              </div>
              {onOpenNewReport && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNewReport();
                  }}
                  className="py-2 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-xl shadow-md inline-flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Laporkan Jalan Rusak
                </button>
              )}
            </div>
          ) : (
            reports.map((report) => {
              const statusInfo = STATUS_CONFIG[report.status] || STATUS_CONFIG.pending;
              const StatusIcon = statusInfo.icon;
              const isHighlighted = highlightedIds.includes(report.id);

              return (
                <div
                  key={report.id}
                  className={`bg-white rounded-2xl p-4 border shadow-sm transition-all space-y-3 ${
                    isHighlighted
                      ? 'border-emerald-400 ring-2 ring-emerald-500/20'
                      : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {report.photo_url && (
                      <img
                        src={report.photo_url}
                        alt="Bukti laporan"
                        className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${statusInfo.badgeClass}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusInfo.label}
                        </span>

                        <span className="text-[10px] font-mono text-slate-400">
                          ID #{report.id}
                        </span>
                      </div>

                      <p className="text-xs text-slate-800 leading-relaxed line-clamp-3">
                        {report.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="capitalize font-semibold text-slate-600">
                          Kerusakan {report.severity}
                        </span>
                        <span>•</span>
                        <span>
                          {report.created_at
                            ? new Date(report.created_at).toLocaleString('id-ID', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })
                            : '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {report.admin_note && (
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-xs">
                      <span className="font-bold text-[11px] text-slate-700 flex items-center gap-1 mb-0.5">
                        <MessageSquare className="w-3 h-3 text-emerald-600" />
                        Catatan Perangkat Desa:
                      </span>
                      <p className="text-slate-600 text-[11px] italic">{report.admin_note}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="font-mono text-[10px] text-slate-400">
                      {parseFloat(report.latitude).toFixed(4)},{' '}
                      {parseFloat(report.longitude).toFixed(4)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onLocateReport(report)}
                      className="py-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Lihat di Peta
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
