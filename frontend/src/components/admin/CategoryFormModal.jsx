import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createAdminCategory, updateAdminCategory } from '../../services/api';

function toSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const ICON_PRESETS = [
  'icon-apotek.png',
  'icon-klinik.png',
  'icon-praktik.png',
  'icon-pustu.png',
];

export default function CategoryFormModal({ isOpen, onClose, category, onSuccess }) {
  const isEdit = Boolean(category);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [iconMarker, setIconMarker] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (category) {
      setName(category.name || '');
      setSlug(category.slug || '');
      setSlugEdited(true);
      setIconMarker(category.icon_marker || '');
    } else {
      setName('');
      setSlug('');
      setSlugEdited(false);
      setIconMarker('');
    }
  }, [category, isOpen]);

  if (!isOpen) return null;

  const handleNameChange = (value) => {
    setName(value);
    if (!slugEdited) {
      setSlug(toSlug(value));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Nama kategori wajib diisi.');

    try {
      setIsSubmitting(true);
      const payload = {
        name: name.trim(),
        slug: slug.trim() || null,
        icon_marker: iconMarker.trim() || null,
      };

      if (isEdit) {
        await updateAdminCategory(category.id, payload);
        toast.success('Kategori berhasil diperbarui.');
      } else {
        await createAdminCategory(payload);
        toast.success('Kategori baru berhasil ditambahkan.');
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error('Save category error:', err);
      const errors = err.response?.data?.errors;
      const firstErr = errors ? Object.values(errors).flat()[0] : null;
      toast.error(firstErr || err.response?.data?.message || 'Gagal menyimpan kategori.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-6">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">
              {isEdit ? 'Edit Kategori Fasilitas' : 'Tambah Kategori Baru'}
            </h2>
            <p className="text-xs text-slate-400">
              Kelola pengelompokan fasilitas kesehatan Desa Bondo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Nama Kategori <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Contoh: Posyandu / Bidan Desa"
              required
              maxLength={100}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(toSlug(e.target.value));
              }}
              placeholder="Otomatis dari nama kategori"
              maxLength={100}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Digunakan sebagai pengenal unik dan penentu warna pin peta.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Ikon Marker (Opsional)
            </label>
            <input
              type="text"
              value={iconMarker}
              onChange={(e) => setIconMarker(e.target.value)}
              placeholder="Contoh: icon-apotek.png"
              maxLength={255}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {ICON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setIconMarker(preset)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                    iconMarker === preset
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'Simpan Kategori'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
