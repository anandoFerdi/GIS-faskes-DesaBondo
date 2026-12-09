import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Wrench,
  XCircle,
  ShieldBan,
  Calendar,
  Smartphone,
  MapPin,
  Loader2,
  MessageSquare,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import {
  fetchAdminRoadReports,
  updateAdminRoadReportStatus,
  deleteAdminRoadReport,
  blockDevice,
} from '../../services/api';
import { useMapRealtime } from '../../hooks/useMapRealtime';

export default function AdminRoadReportsPage() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const { items, meta } = await fetchAdminRoadReports(statusFilter, page);
      if (items.length === 0 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
        return;
      }
      setReports(items);
      setPaginationMeta(meta);
    } catch (err) {
      console.error('Failed to load road reports:', err);
      if (!silent) toast.error('Gagal memuat daftar laporan jalan.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useMapRealtime(
    {
      road_report: () => loadReports(true),
    },
    () => loadReports(true)
  );

  // Update Status Laporan (Verifikasi / Perbaiki / Tolak)
  const handleUpdateStatus = async (report, newStatus) => {
    const statusLabels = {
      verified: 'Verifikasi Laporan',
      repaired: 'Tandai Selesai Diperbaiki',
      rejected: 'Tolak Laporan',
    };

    const { value: adminNote } = await Swal.fire({
      title: statusLabels[newStatus] || 'Ubah Status',
      input: 'textarea',
      inputLabel: 'Catatan Admin (Opsional)',
      inputPlaceholder: 'Tuliskan catatan tindak lanjut atau alasan penolakan...',
      showCancelButton: true,
      confirmButtonColor: newStatus === 'rejected' ? '#dc2626' : '#059669',
      confirmButtonText: 'Simpan Status',
      cancelButtonText: 'Batal',
    });

    if (adminNote !== undefined) {
      try {
        await updateAdminRoadReportStatus(report.id, {
          status: newStatus,
          admin_note: adminNote,
        });
        toast.success(`Laporan #${report.id} berhasil diubah ke status: ${newStatus}`);
        loadReports();
      } catch (err) {
        console.error('Update status error:', err);
        toast.error('Gagal memperbarui status laporan.');
      }
    }
  };

  // Blokir Perangkat Spam
  const handleBlockDevice = async (report) => {
    if (!report.device_id) {
      toast.error('Device ID tidak tersedia.');
      return;
    }

    const { value: reason } = await Swal.fire({
      title: 'Blokir Perangkat?',
      text: `Perangkat dengan ID "${report.device_id}" tidak akan bisa mengirim laporan lagi.`,
      icon: 'warning',
      input: 'text',
      inputLabel: 'Alasan Pemblokiran',
      inputPlaceholder: 'Contoh: Spam foto palsu / vandalisme laporan',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Ya, Blokir Perangkat',
      cancelButtonText: 'Batal',
    });

    if (reason !== undefined) {
      try {
        await blockDevice(report.device_id, reason || 'Spam laporan');
        toast.success(`Perangkat ${report.device_id} telah diblokir.`);
        loadReports();
      } catch (err) {
        console.error('Block device error:', err);
        toast.error('Gagal memblokir perangkat.');
      }
    }
  };

  // Hapus Laporan Jalan Permanen
  const handleDeleteReport = async (report) => {
    const result = await Swal.fire({
      title: 'Hapus Laporan Jalan?',
      text: `Laporan #${report.id} beserta foto buktinya akan dihapus permanen.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus Permanen',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        await deleteAdminRoadReport(report.id);
        toast.success(`Laporan #${report.id} berhasil dihapus.`);
        loadReports();
      } catch (err) {
        console.error('Delete road report error:', err);
        toast.error(err.response?.data?.message || 'Gagal menghapus laporan jalan.');
      }
    }
  };

  const statusTabs = [
    { key: 'pending', label: 'Menunggu Verifikasi', icon: AlertTriangle, color: 'text-amber-600' },
    { key: 'verified', label: 'Terverifikasi', icon: CheckCircle, color: 'text-emerald-600' },
    { key: 'repaired', label: 'Selesai Diperbaiki', icon: Wrench, color: 'text-blue-600' },
    { key: 'rejected', label: 'Ditolak', icon: XCircle, color: 'text-slate-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80">
        <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          Moderasi Laporan Kerusakan Jalan
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Tinjau laporan warga dari lapangan, verifikasi titik jalan, atau blokir perangkat spam
        </p>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pt-4 border-t border-slate-100 mt-4">
          {statusTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : tab.color}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Grid */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin mb-3" />
          <span className="text-xs font-semibold text-slate-600">Memuat laporan kerusakan jalan...</span>
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
          <CheckCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">Tidak Ada Laporan</h3>
          <p className="text-xs text-slate-400 mt-1">
            Saat ini tidak ada laporan jalan dengan status &quot;{statusFilter}&quot;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {reports.map((report) => (
            <div
              key={report.id}
              className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col transition-all hover:shadow-md"
            >
              {/* Proof Image */}
              <div className="relative h-48 w-full bg-slate-100">
                <img
                  src={
                    report.photo_url ||
                    'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=600&q=80'
                  }
                  alt="Bukti Laporan"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                {/* Severity Badge */}
                <span
                  className={`absolute top-3 left-3 px-2.5 py-1 rounded-xl text-xs font-extrabold uppercase shadow-sm text-white ${
                    report.severity === 'berat'
                      ? 'bg-red-600'
                      : report.severity === 'sedang'
                      ? 'bg-orange-500'
                      : 'bg-yellow-500'
                  }`}
                >
                  Kerusakan {report.severity}
                </span>

                {/* ID & Date Pill */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-white">
                  <span className="font-mono bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded-lg">
                    ID #{report.id}
                  </span>
                  <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded-lg">
                    <Calendar className="w-3 h-3" />
                    {report.created_at
                      ? new Date(report.created_at).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : '-'}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col space-y-3">
                {/* Description */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Deskripsi Kerusakan
                  </h4>
                  <p className="text-xs text-slate-800 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {report.description}
                  </p>
                </div>

                {/* Metadata Pelapor & Perangkat */}
                <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50/60 p-2.5 rounded-xl border border-slate-200/60">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Pelapor:</span>
                    <span className="font-semibold text-slate-800">
                      {report.reporter_name || 'Anonim'}
                      {report.reporter_phone && ` (${report.reporter_phone})`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Koordinat:</span>
                    <a
                      href={`https://www.google.com/maps?q=${report.latitude},${report.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[11px] text-emerald-700 hover:underline flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" />
                      {parseFloat(report.latitude).toFixed(4)}, {parseFloat(report.longitude).toFixed(4)} ↗
                    </a>
                  </div>

                  {report.device_id && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Smartphone className="w-3 h-3" /> Device:
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 truncate max-w-[140px]" title={report.device_id}>
                        {report.device_id}
                      </span>
                    </div>
                  )}

                  {report.admin_note && (
                    <div className="pt-1.5 border-t border-slate-200 text-slate-700">
                      <span className="font-bold text-[10px] text-amber-700 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> Catatan Admin:
                      </span>
                      <p className="text-[11px] italic mt-0.5">{report.admin_note}</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-100 mt-auto space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {report.status !== 'verified' && (
                      <button
                        onClick={() => handleUpdateStatus(report, 'verified')}
                        className="py-2 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Verifikasi
                      </button>
                    )}

                    {report.status !== 'repaired' && (
                      <button
                        onClick={() => handleUpdateStatus(report, 'repaired')}
                        className="py-2 px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Wrench className="w-3.5 h-3.5" /> Diperbaiki
                      </button>
                    )}

                    {report.status !== 'rejected' && (
                      <button
                        onClick={() => handleUpdateStatus(report, 'rejected')}
                        className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5 text-red-500" /> Tolak
                      </button>
                    )}
                  </div>

                  {/* Tombol Blokir Perangkat & Hapus Laporan */}
                  <div className={`grid gap-2 ${report.device_id ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {report.device_id && (
                      <button
                        onClick={() => handleBlockDevice(report)}
                        className="w-full py-1.5 px-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors border border-red-200/60"
                      >
                        <ShieldBan className="w-3.5 h-3.5 text-red-600" />
                        Blokir Perangkat
                      </button>
                    )}

                    <button
                      onClick={() => handleDeleteReport(report)}
                      className="w-full py-1.5 px-2 bg-slate-50 hover:bg-red-50 text-slate-600 hover:text-red-700 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors border border-slate-200 hover:border-red-200/60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Laporan
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {!isLoading && paginationMeta && paginationMeta.last_page > 1 && (
        <div className="bg-white px-5 py-3.5 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Halaman <strong className="text-slate-800">{paginationMeta.current_page}</strong> dari{' '}
            <strong className="text-slate-800">{paginationMeta.last_page}</strong> (Total{' '}
            <strong className="text-slate-800">{paginationMeta.total}</strong> laporan)
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={paginationMeta.current_page <= 1}
              className="py-1.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(paginationMeta.last_page, p + 1))}
              disabled={paginationMeta.current_page >= paginationMeta.last_page}
              className="py-1.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Berikutnya <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
