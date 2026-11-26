import React, { useState, useEffect } from 'react';
import { X, Camera, AlertTriangle, Upload, Loader2, CheckCircle2, User, Phone } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import toast from 'react-hot-toast';
import LocationPickerMap from './LocationPickerMap';
import { submitRoadReport } from '../../services/api';
import { BONDO_CENTER, isWithinBondoBounds } from '../../utils/geoConstants';

export default function RoadReportModal({ isOpen, onClose, onSuccess }) {
  const [latitude, setLatitude] = useState(BONDO_CENTER[0]);
  const [longitude, setLongitude] = useState(BONDO_CENTER[1]);
  const [severity, setSeverity] = useState('sedang');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Otomatis lock GPS lokasi user saat modal pertama kali dibuka
  useEffect(() => {
    if (isOpen && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(parseFloat(pos.coords.latitude.toFixed(7)));
          setLongitude(parseFloat(pos.coords.longitude.toFixed(7)));
        },
        (err) => {
          console.warn('Geolocation not allowed or failed:', err);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setIsCompressing(true);
      const options = {
        maxSizeMB: 0.5, // Maksimal ~500KB
        maxWidthOrHeight: 1200,
        useWebWorker: true,
      };

      const compressedFile = await imageCompression(file, options);
      setPhotoFile(compressedFile);
      setPhotoPreview(URL.createObjectURL(compressedFile));
      toast.success(`Foto dikompresi: ${(compressedFile.size / 1024).toFixed(0)} KB`);
    } catch (error) {
      console.error('Kompresi gambar gagal:', error);
      toast.error('Gagal mengompresi foto. Menggunakan foto asli.');
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!description.trim()) {
      toast.error('Harap isi deskripsi kerusakan jalan.');
      return;
    }

    if (!photoFile) {
      toast.error('Foto bukti kerusakan jalan wajib diunggah.');
      return;
    }

    if (!isWithinBondoBounds(latitude, longitude)) {
      toast.error('Koordinat berada di luar wilayah Desa Bondo!');
      return;
    }

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('latitude', latitude);
      formData.append('longitude', longitude);
      formData.append('severity', severity);
      formData.append('description', description.trim());
      formData.append('photo', photoFile);

      if (reporterName.trim()) {
        formData.append('reporter_name', reporterName.trim());
      }
      if (reporterPhone.trim()) {
        formData.append('reporter_phone', reporterPhone.trim());
      }

      await submitRoadReport(formData);
      toast.success('Laporan berhasil dikirim! Menunggu verifikasi admin.');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Gagal kirim laporan:', err);
      const errMsg =
        err.response?.data?.message ||
        'Gagal mengirim laporan. Pastikan koneksi internet stabil.';
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4">
      {/* Modal Container: Full-screen di HP, centered modal di Desktop */}
      <div className="w-full h-full md:h-auto md:max-h-[92vh] md:max-w-xl bg-white md:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-white" />
            <div>
              <h2 className="text-base font-bold leading-tight">Laporkan Kerusakan Jalan</h2>
              <p className="text-xs text-amber-100">Bantu pemerintah Desa Bondo memetakan titik jalan rusak</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Mini-Map Picker */}
          <LocationPickerMap
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            height="210px"
          />

          {/* Tingkat Kerusakan (Severity) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Tingkat Kerusakan <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSeverity('ringan')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  severity === 'ringan'
                    ? 'border-yellow-500 bg-yellow-50 text-yellow-800 ring-2 ring-yellow-400/30'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                🟡 Ringan
              </button>
              <button
                type="button"
                onClick={() => setSeverity('sedang')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  severity === 'sedang'
                    ? 'border-orange-500 bg-orange-50 text-orange-800 ring-2 ring-orange-400/30'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                🟠 Sedang
              </button>
              <button
                type="button"
                onClick={() => setSeverity('berat')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  severity === 'berat'
                    ? 'border-red-500 bg-red-50 text-red-800 ring-2 ring-red-400/30'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                🔴 Berat
              </button>
            </div>
          </div>

          {/* Foto Bukti Kerusakan (Camera / File) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Foto Bukti Kerusakan <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col gap-2">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-amber-500 bg-slate-50 hover:bg-amber-50/30 rounded-2xl p-4 cursor-pointer transition-all">
                {photoPreview ? (
                  <div className="relative w-full h-36 rounded-xl overflow-hidden">
                    <img
                      src={photoPreview}
                      alt="Preview Kerusakan"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity text-white text-xs font-semibold gap-1">
                      <Camera className="w-4 h-4" /> Ganti Foto
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl mb-2">
                      <Camera className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-slate-700">Ambil Foto atau Pilih dari Galeri</span>
                    <span className="text-[11px] text-slate-400 mt-0.5">Otomatis membuka kamera di smartphone</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>

              {isCompressing && (
                <div className="text-xs text-amber-600 flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Mengompresi foto untuk menghemat kuota data...
                </div>
              )}
            </div>
          </div>

          {/* Deskripsi Kerusakan */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Deskripsi Kerusakan <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Aspal berlubang cukup dalam di dekat jembatan RT 03, membahayakan pengendara motor saat malam."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-none"
            />
          </div>

          {/* Data Pelapor (Opsional) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
            <div>
              <label className="text-xs font-medium text-slate-600 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Nama Pelapor (Opsional)
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Anonim / Nama Anda"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 flex items-center gap-1 mb-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                Nomor WhatsApp (Opsional)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="0812xxxx"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-3 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isCompressing}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                'Kirim Laporan'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
