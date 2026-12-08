import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Tags, Loader2, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import CategoryFormModal from '../../components/admin/CategoryFormModal';
import { fetchAdminCategories, deleteAdminCategory } from '../../services/api';
import { useMapRealtime } from '../../hooks/useMapRealtime';

export default function AdminCategoryListPage() {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const data = await fetchAdminCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
      if (!silent) toast.error('Gagal memuat daftar kategori fasilitas.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useMapRealtime(
    {
      category: () => loadData(true),
      faskes: () => loadData(true),
    },
    () => loadData(true)
  );

  const handleCreate = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const handleDelete = async (category) => {
    const result = await Swal.fire({
      title: 'Hapus Kategori?',
      text: `Apakah Anda yakin ingin menghapus kategori "${category.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      try {
        await deleteAdminCategory(category.id);
        toast.success(`Kategori "${category.name}" berhasil dihapus.`);
        loadData();
      } catch (err) {
        console.error('Delete category error:', err);
        toast.error(err.response?.data?.message || 'Gagal menghapus kategori.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Tags className="w-5 h-5 text-emerald-600" />
            Manajemen Kategori Fasilitas
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola kategori untuk pengelompokan dan filter fasilitas kesehatan di peta
          </p>
        </div>

        <button
          onClick={handleCreate}
          className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Tambah Kategori Baru
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
          <span className="text-xs font-semibold text-slate-600">Memuat daftar kategori...</span>
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
          <Tags className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">Belum Ada Kategori</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Klik tombol tambah di atas untuk membuat kategori fasilitas baru.
          </p>
          <button
            onClick={handleCreate}
            className="py-2 px-4 bg-emerald-600 text-white text-xs font-bold rounded-xl"
          >
            Tambah Kategori
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Nama Kategori</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Ikon Marker</th>
                  <th className="py-3.5 px-4">Jumlah Faskes</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{cat.name}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">{cat.slug}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {cat.icon_marker || <span className="text-slate-300 italic">-</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Building2 className="w-3 h-3" />
                        {cat.facilities_count ?? 0} Faskes
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleEdit(cat)}
                          className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
                          title="Edit Kategori"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(cat)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                          title="Hapus Kategori"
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
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{cat.name}</h3>
                    <p className="font-mono text-[11px] text-slate-400 mt-0.5">{cat.slug}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <Building2 className="w-3 h-3" />
                    {cat.facilities_count ?? 0}
                  </span>
                </div>

                {cat.icon_marker && (
                  <div className="text-[11px] font-mono text-slate-500">
                    Marker: {cat.icon_marker}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-1">
                  <button
                    onClick={() => handleEdit(cat)}
                    className="py-1.5 px-3 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-xl"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <CategoryFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        category={editingCategory}
        onSuccess={loadData}
      />
    </div>
  );
}
