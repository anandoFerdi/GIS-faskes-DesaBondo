import React, { useState, useEffect } from 'react';
import { X, Plus, Camera, Loader2, MapPin, Tag, Compass, CheckCircle2, AlertCircle } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import toast from 'react-hot-toast';
import LocationPickerMap from '../modals/LocationPickerMap';
import { createAdminFaskes, updateAdminFaskes } from '../../services/api';
import { BONDO_CENTER, BONDO_BOUNDS, isWithinBondoBounds } from '../../utils/geoConstants';

export default function FacilityFormModal({
  isOpen,
  onClose,
  facility,
  categories,
  onSuccess,
}) {
  const isEdit = Boolean(facility);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [phone, setPhone] = useState('');
  const [isOpen24Hours, setIsOpen24Hours] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [latitude, setLatitude] = useState(String(BONDO_CENTER[0]));
  const [longitude, setLongitude] = useState(String(BONDO_CENTER[1]));
  const [locationMode, setLocationMode] = useState('map'); // 'map' | 'manual'

  // Dynamic Tags Input untuk services
  const [services, setServices] = useState([]);
  const [serviceInput, setServiceInput] = useState('');

  // Photo
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (facility) {
      setName(facility.name || '');
      setCategoryId(facility.category?.id || facility.category_id || (categories[0]?.id ?? ''));
      setDescription(facility.description || '');
      setAddress(facility.address || '');
      setOperatingHours(facility.operating_hours || '');
      setPhone(facility.phone || '');
      setIsOpen24Hours(Boolean(facility.is_open_24_hours));
      setIsActive(facility.is_active !== undefined ? Boolean(facility.is_active) : true);
      setLatitude(String(parseFloat(facility.latitude) || BONDO_CENTER[0]));
      setLongitude(String(parseFloat(facility.longitude) || BONDO_CENTER[1]));
      setLocationMode('map');
      setServices(Array.isArray(facility.services) ? facility.services : []);
      setPhotoPreview(facility.photo_url || null);
      setPhotoFile(null);
    } else {
      setName('');
      setCategoryId(categories[0]?.id || '');
      setDescription('');
      setAddress('');
      setOperatingHours('08.00 - 20.00 WIB');
      setPhone('');
      setIsOpen24Hours(false);
      setIsActive(true);
      setLatitude(String(BONDO_CENTER[0]));
      setLongitude(String(BONDO_CENTER[1]));
      setLocationMode('map');
      setServices([]);
      setPhotoPreview(null);
      setPhotoFile(null);
    }
  }, [facility, categories, isOpen]);

  if (!isOpen) return null;

  const handleAddService = () => {
    const trimmed = serviceInput.trim();
    if (trimmed && !services.includes(trimmed)) {
      setServices([...services, trimmed]);
      setServiceInput('');
    }
  };

  const handleRemoveService = (index) => {
    setServices(services.filter((_, i) => i !== index));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setIsCompressing(true);
      const compressedFile = await imageCompression(file, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
      });
      setPhotoFile(compressedFile);
      setPhotoPreview(URL.createObjectURL(compressedFile));
      toast.success(`Foto dikompresi: ${(compressedFile.size / 1024).toFixed(0)} KB`);
    } catch (error) {
      console.error('Kompresi foto faskes gagal:', error);
      toast.error('Gagal mengompresi foto. Menggunakan foto asli.');
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isCompressing) return toast.error('Tunggu proses kompresi foto selesai.');

    if (!name.trim()) return toast.error('Nama faskes wajib diisi.');
    if (!categoryId) return toast.error('Kategori faskes wajib dipilih.');
    if (!address.trim()) return toast.error('Alamat faskes wajib diisi.');
    if (!description.trim()) return toast.error('Deskripsi faskes wajib diisi.');
    if (!operatingHours.trim()) return toast.error('Jam operasional wajib diisi.');

    const parsedLat = parseFloat(latitude);
    const parsedLng = parseFloat(longitude);
    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      return toast.error('Koordinat latitude dan longitude harus berupa angka yang valid.');
    }

    if (!isWithinBondoBounds(parsedLat, parsedLng)) {
      return toast.error('Koordinat berada di luar wilayah Desa Bondo!');
    }

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('category_id', categoryId);
      formData.append('description', description.trim());
      formData.append('address', address.trim());
      formData.append('operating_hours', operatingHours.trim());
      formData.append('is_open_24_hours', isOpen24Hours ? '1' : '0');
      formData.append('is_active', isActive ? '1' : '0');
      formData.append('latitude', parsedLat);
      formData.append('longitude', parsedLng);

      // Kirim phone (termasuk string kosong) agar nilai lama ikut terhapus saat dikosongkan
      formData.append('phone', phone.trim());

      // Kirim array services atau string kosong agar services lama bisa dikosongkan saat edit
      if (services.length > 0) {
        services.forEach((s) => {
          formData.append('services[]', s);
        });
      } else if (isEdit) {
        formData.append('services', '');
      }

      if (photoFile) {
        formData.append('photo', photoFile);
      }

      if (isEdit) {
        await updateAdminFaskes(facility.id, formData);
        toast.success('Data fasilitas kesehatan berhasil diperbarui.');
      } else {
        await createAdminFaskes(formData);
        toast.success('Fasilitas kesehatan baru berhasil ditambahkan.');
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error('Save facility error:', err);
      const validationErrors = err.response?.data?.errors;
      const firstValidationMsg = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null;
      const errMsg =
        firstValidationMsg ||
        err.response?.data?.message ||
        (err.code === 'ECONNABORTED'
          ? 'Koneksi timeout. Periksa ukuran foto atau jaringan Anda.'
          : 'Gagal menyimpan fasilitas kesehatan.');
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 md:p-6">
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold">
              {isEdit ? 'Edit Fasilitas Kesehatan' : 'Tambah Fasilitas Kesehatan Baru'}
            </h2>
            <p className="text-xs text-slate-400">
              Isi data detail dan tentukan titik koordinat di peta Desa Bondo
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Baris 1: Nama & Kategori */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Nama Faskes <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Apotek Medizone"
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Kategori <span className="text-red-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 bg-white"
              >
                <option value="">Pilih Kategori...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Baris 2: Penentuan Lokasi (Pilih via Peta atau Input Koordinat Manual) */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Lokasi Fasilitas Kesehatan
              </span>

              <div className="inline-flex p-1 rounded-xl bg-slate-200/70 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setLocationMode('map')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                    locationMode === 'map'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Pilih via Peta
                </button>
                <button
                  type="button"
                  onClick={() => setLocationMode('manual')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                    locationMode === 'manual'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  Input Koordinat
                </button>
              </div>
            </div>

            {locationMode === 'map' ? (
              <LocationPickerMap
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(String(lat));
                  setLongitude(String(lng));
                }}
                height="220px"
              />
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Latitude <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="-6.4880000"
                      required
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Longitude <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="110.7060000"
                      required
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="text-[11px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                  {isWithinBondoBounds(latitude, longitude) ? (
                    <span className="text-emerald-700 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      Koordinat valid dan berada di dalam wilayah Desa Bondo.
                    </span>
                  ) : (
                    <span className="text-red-600 font-medium flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      Koordinat harus berada di Desa Bondo (Lat {BONDO_BOUNDS.minLat} s/d {BONDO_BOUNDS.maxLat}, Lng {BONDO_BOUNDS.minLng} s/d {BONDO_BOUNDS.maxLng}).
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Baris 3: Alamat & Jam Operasional */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Alamat Lengkap <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Raya Bangsri RT 02/01, Desa Bondo"
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Jam Operasional <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                placeholder="Senin - Sabtu: 08.00 - 21.00 WIB"
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          {/* Baris 4: Telepon & Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0291-771234 atau 0812xxxx"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="is24h"
                checked={isOpen24Hours}
                onChange={(e) => setIsOpen24Hours(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="is24h" className="text-xs font-semibold text-slate-700 cursor-pointer">
                Layanan Buka 24 Jam
              </label>
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="isActive" className="text-xs font-semibold text-slate-700 cursor-pointer">
                Status Faskes Aktif
              </label>
            </div>
          </div>

          {/* Baris 5: Dynamic Tags Input untuk Layanan (Services) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Daftar Layanan & Fasilitas
            </label>
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={serviceInput}
                onChange={(e) => setServiceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddService();
                  }
                }}
                placeholder="Ketik layanan lalu tekan Enter (contoh: Cek Darah, Khitan Modern)"
                className="flex-1 p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30"
              />
              <button
                type="button"
                onClick={handleAddService}
                className="py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Tambah
              </button>
            </div>

            {/* List Tags */}
            <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 bg-slate-50 rounded-xl border border-slate-200">
              {services.length === 0 ? (
                <span className="text-xs text-slate-400 italic">Belum ada layanan yang ditambahkan.</span>
              ) : (
                services.map((svc, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
                  >
                    <Tag className="w-3 h-3 text-emerald-600" />
                    {svc}
                    <button
                      type="button"
                      onClick={() => handleRemoveService(idx)}
                      className="text-emerald-700 hover:text-red-600 rounded-full"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Baris 6: Deskripsi Lengkap */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Deskripsi Fasilitas <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan mengenai fasilitas, dokter jaga, keunggulan, dll."
              required
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500/30 resize-none"
            />
          </div>

          {/* Baris 7: Upload Foto */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Foto Utama Fasilitas
            </label>
            <div className="flex items-center gap-4">
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                />
              )}
              <label className="flex items-center gap-2 py-2.5 px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 transition-colors">
                {isCompressing ? (
                  <>
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                    <span>Mengompresi...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4 text-emerald-600" />
                    <span>{photoPreview ? 'Ganti Foto' : 'Pilih Foto'}</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  disabled={isCompressing}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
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
              disabled={isSubmitting || isCompressing}
              className="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'Simpan Data Faskes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
