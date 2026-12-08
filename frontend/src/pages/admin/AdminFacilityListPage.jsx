import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Building2,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import FacilityFormModal from '../../components/admin/FacilityFormModal';
import {
  fetchAdminFaskes,
  fetchCategories,
  deleteAdminFaskes,
} from '../../services/api';
import { useMapRealtime } from '../../hooks/useMapRealtime';

export default function AdminFacilityListPage() {
  const [facilities, setFacilities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState(null);

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const [faskesData, catsData] = await Promise.all([
        fetchAdminFaskes(),
        fetchCategories(),
      ]);
      setFacilities(faskesData);
      setCategories(catsData);
    } catch (err) {
      console.error('Failed to load facilities:', err);
      if (!silent) toast.error('Gagal memuat daftar fasilitas kesehatan.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useMapRealtime(
    {
      faskes: () => loadData(true),
      category: () => loadData(true),
    },
    () => loadData(true)
  );

  const handleCreate = () => {
    setEditingFacility(null);
    setIsModalOpen(true);
  };

  const handleEdit = (facility) => {
    setEditingFacility(facility);
    setIsModalOpen(true);
  };

  const handleDelete = async (facility) => {
    const result = await Swal.fire({
      title: 'Hapus Fasilitas?',
      text: `Apakah Anda yakin ingin menghapus "${facility.name}"? Data yang dihapus tidak dapat dipulihkan.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus Data',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        await deleteAdminFaskes(facility.id);
        toast.success(`"${facility.name}" berhasil dihapus.`);
        loadData();
      } catch (err) {
        console.error('Delete error:', err);
        toast.error('Gagal menghapus fasilitas kesehatan.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600" />
            Manajemen Fasilitas Kesehatan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola data faskes, jam operasional, dan lokasi koordinat di Desa Bondo
          </p>
        </div>

        <button
          onClick={handleCreate}
          className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Faskes Baru
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
          <span className="text-xs font-semibold text-slate-600">Memuat data fasilitas kesehatan...</span>
        </div>
      ) : facilities.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">Belum Ada Fasilitas Kesehatan</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Klik tombol tambah di atas untuk mendaftarkan faskes baru.
          </p>
          <button
            onClick={handleCreate}
            className="py-2 px-4 bg-emerald-600 text-white text-xs font-bold rounded-xl"
          >
            Tambah Faskes
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Faskes</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Jam Operasional</th>
                  <th className="py-3.5 px-4">Koordinat</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facilities.map((facility) => (
                  <tr key={facility.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            facility.photo_url ||
                            'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=200&q=80'
                          }
                          alt={facility.name}
                          className="w-12 h-12 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{facility.name}</div>
                          <div className="text-[11px] text-slate-400 line-clamp-1 max-w-[220px]">
                            {facility.address}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {facility.category?.name || 'Faskes'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800">{facility.operating_hours}</div>
                      {facility.is_open_24_hours && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500 text-white">
                          24 JAM
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {parseFloat(facility.latitude).toFixed(4)},{' '}
                      {parseFloat(facility.longitude).toFixed(4)}
                    </td>
                    <td className="py-3.5 px-4">
                      {facility.is_active ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400 font-semibold text-[11px]">
                          <XCircle className="w-3.5 h-3.5 text-slate-400" />
                          Non-Aktif
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleEdit(facility)}
                          className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
                          title="Edit Faskes"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(facility)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                          title="Hapus Faskes"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View (< md) */}
          <div className="md:hidden space-y-3">
            {facilities.map((facility) => (
              <div
                key={facility.id}
                className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={
                      facility.photo_url ||
                      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=200&q=80'
                    }
                    alt={facility.name}
                    className="w-14 h-14 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {facility.category?.name || 'Faskes'}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 mt-1 truncate">
                      {facility.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      {facility.operating_hours}
                      {facility.is_open_24_hours && (
                        <span className="ml-1 text-[10px] font-bold text-amber-600">
                          (24 Jam)
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-600 flex items-start gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{facility.address}</span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    {facility.is_active ? (
                      <span className="text-emerald-700 font-bold text-xs flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                      </span>
                    ) : (
                      <span className="text-slate-400 font-bold text-xs flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Non-Aktif
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEdit(facility)}
                      className="py-1.5 px-3 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl flex items-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(facility)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Modal Form Tambah / Edit */}
      <FacilityFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        facility={editingFacility}
        categories={categories}
        onSuccess={loadData}
      />
    </div>
  );
}
