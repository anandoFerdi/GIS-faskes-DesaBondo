import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { pickerMarkerIcon } from '../../utils/leafletIcons';
import { BONDO_CENTER, isWithinBondoBounds } from '../../utils/geoConstants';
import { MapPin, Navigation, AlertCircle, CheckCircle2 } from 'lucide-react';

function MapClickHandler({ onLocationChange }) {
  useMapEvents({
    click(e) {
      onLocationChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapCenterSync({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    const center = map.getCenter();
    if (Math.abs(center.lat - lat) > 0.00001 || Math.abs(center.lng - lng) > 0.00001) {
      map.panTo([lat, lng], { animate: true });
    }
  }, [lat, lng, map]);
  return null;
}

export default function LocationPickerMap({
  latitude,
  longitude,
  onChange,
  height = '240px',
}) {
  const parsedLat = parseFloat(latitude);
  const parsedLng = parseFloat(longitude);
  const currentLat = !isNaN(parsedLat) ? parsedLat : BONDO_CENTER[0];
  const currentLng = !isNaN(parsedLng) ? parsedLng : BONDO_CENTER[1];
  const markerRef = useRef(null);

  const isValidBondo = isWithinBondoBounds(currentLat, currentLng);

  const handleMarkerDragEnd = () => {
    const marker = markerRef.current;
    if (marker != null) {
      const { lat, lng } = marker.getLatLng();
      onChange(parseFloat(lat.toFixed(7)), parseFloat(lng.toFixed(7)));
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      alert('Geolokasi tidak didukung oleh browser Anda.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(
          parseFloat(pos.coords.latitude.toFixed(7)),
          parseFloat(pos.coords.longitude.toFixed(7))
        );
      },
      (err) => {
        console.warn('GPS error:', err);
        alert('Gagal mengambil lokasi GPS. Pastikan izin lokasi diaktifkan.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label className="font-semibold text-slate-700 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
          Pilih Titik Lokasi di Peta
        </label>
        <button
          type="button"
          onClick={handleUseGps}
          className="text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 text-[11px] hover:underline"
        >
          <Navigation className="w-3 h-3" /> Ambil dari GPS
        </button>
      </div>

      <div
        className="relative rounded-2xl overflow-hidden border border-slate-300 shadow-inner"
        style={{ height }}
      >
        <MapContainer
          center={[currentLat, currentLng]}
          zoom={15}
          scrollWheelZoom={true}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker
            position={[currentLat, currentLng]}
            draggable={true}
            eventHandlers={{ dragend: handleMarkerDragEnd }}
            ref={markerRef}
            icon={pickerMarkerIcon}
          />
          <MapClickHandler
            onLocationChange={(lat, lng) =>
              onChange(parseFloat(lat.toFixed(7)), parseFloat(lng.toFixed(7)))
            }
          />
          <MapCenterSync lat={currentLat} lng={currentLng} />
        </MapContainer>

        {/* Tip floating badge */}
        <div className="absolute bottom-2 left-2 right-2 z-[400] bg-white/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between pointer-events-none">
          <span>Geser pin atau klik peta untuk menyesuaikan titik</span>
          <span className="font-mono text-[10px] text-slate-500">
            {currentLat.toFixed(4)}, {currentLng.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Geofence Status Indicator */}
      <div className="text-[11px] flex items-center gap-1.5 mt-1">
        {isValidBondo ? (
          <span className="text-emerald-700 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Koordinat berada di dalam wilayah Desa Bondo.
          </span>
        ) : (
          <span className="text-red-600 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
            Perhatian: Koordinat berada di luar batas wilayah Desa Bondo!
          </span>
        )}
      </div>
    </div>
  );
}
