import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldBan,
  ShieldCheck,
  Smartphone,
  Search,
  Loader2,
  Calendar,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import {
  fetchBlockedDevices,
  blockDevice,
  unblockDevice,
} from '../../services/api';

export default function AdminBlockedDevicesPage() {
  const [devices, setDevices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadDevices = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const data = await fetchBlockedDevices();
      setDevices(data);
    } catch (err) {
      console.error('Failed to load blocked devices:', err);
      if (!silent) toast.error('Gagal memuat daftar perangkat yang diblokir.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  const filteredDevices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        (d.device_id && d.device_id.toLowerCase().includes(q)) ||
        (d.reason && d.reason.toLowerCase().includes(q))
    );
  }, [devices, searchQuery]);

  const handleManualBlock = async () => {
    const { value: formValues } = await Swal.fire({
      title: 'Blokir Perangkat Secara Manual',
      html: `
        <div class="text-left space-y-3 mt-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Device ID</label>
            <input id="swal-device-id" class="swal2-input !m-0 !w-full !text-xs" placeholder="Contoh: a1b2c3d4-..." />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Alasan Pemblokiran</label>
            <input id="swal-reason" class="swal2-input !m-0 !w-full !text-xs" placeholder="Contoh: Spam laporan berulang" />
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Blokir Perangkat',
      cancelButtonText: 'Batal',
      preConfirm: () => {
        const deviceId = document.getElementById('swal-device-id')?.value?.trim();
        const reason = document.getElementById('swal-reason')?.value?.trim();
        if (!deviceId) {
          Swal.showValidationMessage('Device ID wajib diisi.');
          return false;
        }
        return { deviceId, reason };
      },
    });

    if (formValues) {
      try {
        await blockDevice(formValues.deviceId, formValues.reason || 'Diblokir oleh admin');
        toast.success(`Perangkat ${formValues.deviceId} berhasil diblokir.`);
        loadDevices();
      } catch (err) {
        console.error('Manual block error:', err);
        toast.error(err.response?.data?.message || 'Gagal memblokir perangkat.');
      }
    }
  };

  const handleUnblock = async (device) => {
    const result = await Swal.fire({
      title: 'Buka Blokir Perangkat?',
      text: `Perangkat "${device.device_id}" akan diizinkan kembali untuk mengirim laporan jalan.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#059669',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Buka Blokir',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        await unblockDevice(device.device_id);
        toast.success(`Blokir untuk perangkat ${device.device_id} telah dibuka.`);
        loadDevices();
      } catch (err) {
        console.error('Unblock device error:', err);
        toast.error(err.response?.data?.message || 'Gagal membuka blokir perangkat.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldBan className="w-5 h-5 text-red-600" />
              Perangkat Diblokir
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar perangkat (Device ID) yang diblokir karena spam atau penyalahgunaan laporan jalan
            </p>
          </div>

          <button
            onClick={handleManualBlock}
            className="py-2.5 px-4 bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-xs font-bold rounded-2xl shadow-md shadow-red-600/20 flex items-center justify-center gap-1.5 transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Blokir Perangkat Manual
          </button>
        </div>

        {/* Search Filter */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari Device ID atau alasan pemblokiran..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-red-500 animate-spin mb-3" />
          <span className="text-xs font-semibold text-slate-600">Memuat daftar perangkat yang diblokir...</span>
        </div>
      ) : filteredDevices.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
          <ShieldCheck className="w-12 h-12 text-emerald-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">
            {searchQuery ? 'Perangkat Tidak Ditemukan' : 'Tidak Ada Perangkat yang Diblokir'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery
              ? 'Coba ubah kata kunci pencarian Anda.'
              : 'Saat ini belum ada perangkat yang masuk dalam daftar blokir.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Device ID</th>
                  <th className="py-3.5 px-4">Alasan Pemblokiran</th>
                  <th className="py-3.5 px-4">Tanggal Diblokir</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDevices.map((device) => (
                  <tr key={device.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-100">
                          <Smartphone className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {device.device_id}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {device.reason || <span className="text-slate-400 italic">Tidak ada catatan alasan</span>}
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {device.created_at
                          ? new Date(device.created_at).toLocaleString('id-ID', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : '-'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleUnblock(device)}
                        className="inline-flex items-center gap-1.5 py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl border border-emerald-200 transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Buka Blokir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View (< md) */}
          <div className="md:hidden space-y-3">
            {filteredDevices.map((device) => (
              <div
                key={device.id}
                className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-100 shrink-0">
                      <Smartphone className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900 truncate" title={device.device_id}>
                      {device.device_id}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {device.reason || <span className="text-slate-400 italic">Tidak ada catatan alasan</span>}
                </p>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {device.created_at
                      ? new Date(device.created_at).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : '-'}
                  </span>

                  <button
                    onClick={() => handleUnblock(device)}
                    className="py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl border border-emerald-200 flex items-center gap-1 shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Buka Blokir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
