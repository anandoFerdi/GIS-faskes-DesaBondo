import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Tags,
  AlertTriangle,
  ShieldBan,
  CheckCircle2,
  Wrench,
  XCircle,
  Clock,
  RefreshCw,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchAdminStats } from '../../services/api';
import { useMapRealtime } from '../../hooks/useMapRealtime';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadStats = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      else setIsRefreshing(true);

      const data = await fetchAdminStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
      if (!silent) toast.error('Gagal memuat statistik dashboard.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats(false);
  }, [loadStats]);

  useMapRealtime(
    {
      faskes: () => loadStats(true),
      category: () => loadStats(true),
      road_report: () => loadStats(true),
    },
    () => loadStats(true)
  );

  const facilities = stats?.facilities || { total: 0, active: 0, inactive: 0 };
  const categories = stats?.categories || { total: 0 };
  const reports = stats?.road_reports || {
    total: 0,
    pending: 0,
    verified: 0,
    repaired: 0,
    rejected: 0,
  };
  const blocked = stats?.blocked_devices || { total: 0 };

  const reportBreakdown = [
    {
      key: 'pending',
      label: 'Menunggu Verifikasi',
      count: reports.pending,
      icon: Clock,
      barColor: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      key: 'verified',
      label: 'Terverifikasi di Peta',
      count: reports.verified,
      icon: CheckCircle2,
      barColor: 'bg-emerald-500',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      key: 'repaired',
      label: 'Sudah Diperbaiki',
      count: reports.repaired,
      icon: Wrench,
      barColor: 'bg-blue-500',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      key: 'rejected',
      label: 'Ditolak',
      count: reports.rejected,
      icon: XCircle,
      barColor: 'bg-red-500',
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
    },
  ];

  const handledCount = reports.verified + reports.repaired + reports.rejected;
  const handledPercent =
    reports.total > 0 ? Math.round((handledCount / reports.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-emerald-600" />
            Ringkasan Statistik Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantau kondisi data fasilitas kesehatan dan laporan infrastruktur Desa Bondo secara langsung
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadStats(true)}
          disabled={isLoading || isRefreshing}
          className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 transition-all self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Perbarui Statistik
        </button>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
          <span className="text-xs font-semibold text-slate-600">
            Memuat ringkasan statistik...
          </span>
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Link
              to="/admin/faskes"
              className="group bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Building2 className="w-5 h-5" />
                </span>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  Fasilitas Kesehatan
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {facilities.total}
                </div>
                <div className="flex items-center gap-2 mt-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                    {facilities.active} Aktif
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-semibold">
                    {facilities.inactive} Non-Aktif
                  </span>
                </div>
              </div>
            </Link>

            <Link
              to="/admin/kategori"
              className="group bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Tags className="w-5 h-5" />
                </span>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  Kategori Faskes
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {categories.total}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Pengelompokan ikon marker di peta
                </p>
              </div>
            </Link>

            <Link
              to="/admin/laporan-jalan"
              className="group bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                {reports.pending > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                    Perlu Ditinjau
                  </span>
                ) : (
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all" />
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  Laporan Jalan Menunggu
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {reports.pending}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Dari total {reports.total} laporan masuk
                </p>
              </div>
            </Link>

            <Link
              to="/admin/perangkat-diblokir"
              className="group bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 hover:border-red-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-2xl bg-red-50 text-red-600 border border-red-100">
                  <ShieldBan className="w-5 h-5" />
                </span>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  Perangkat Diblokir
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">
                  {blocked.total}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Daftar hitam perangkat pelaku spam
                </p>
              </div>
            </Link>
          </div>

          {/* Breakdown Penanganan Laporan Jalan */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Distribusi Status Laporan Jalan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Progres moderasi dari total {reports.total} laporan kerusakan jalan
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold self-start sm:self-auto">
                {handledPercent}% Sudah Dimoderasi
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reportBreakdown.map((item) => {
                const Icon = item.icon;
                const percent =
                  reports.total > 0
                    ? Math.round((item.count / reports.total) * 100)
                    : 0;

                return (
                  <div
                    key={item.key}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${item.badgeClass}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {item.label}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {item.count}{' '}
                        <span className="text-[11px] font-semibold text-slate-400">
                          ({percent}%)
                        </span>
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
