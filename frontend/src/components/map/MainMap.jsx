import React, { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  GeoJSON,
  useMap,
} from 'react-leaflet';
import {
  createFacilityIcon,
  createRoadDamageIcon,
  userLocationIcon,
} from '../../utils/leafletIcons';
import {
  BONDO_CENTER,
  BONDO_DEFAULT_ZOOM,
  BASEMAPS,
} from '../../utils/geoConstants';
import bondoBoundaryGeoJson from '../../data/batas-bondo-final.json';
import { Clock, Navigation, Info, AlertTriangle, Calendar } from 'lucide-react';
import MarkerClusterGroup from './MarkerClusterGroup';

// Controller component untuk manipulasi view map (panTo / flyTo / fitBounds / invalidateSize)
function MapEffectController({ centerTarget, routeCoords, facilitiesCount }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map, facilitiesCount]);

  useEffect(() => {
    if (routeCoords && routeCoords.length > 0) {
      map.fitBounds(routeCoords, { padding: [50, 50], maxZoom: 17 });
    } else if (centerTarget) {
      map.flyTo(centerTarget, 16, { duration: 1 });
    }
  }, [centerTarget, routeCoords, map]);

  return null;
}

export default function MainMap({
  facilities = [],
  selectedFacility,
  onSelectFacility,
  roadReports = [],
  userLocation,
  activeBasemap,
  showRoadReports,
  showBoundary,
  activeRoute,
  onStartRoute,
  onOpenFacilityDetail,
  mapCenterTarget,
}) {
  const basemap = BASEMAPS[activeBasemap] || BASEMAPS.osm;

  // Style untuk poligon batas Desa Bondo
  const boundaryStyle = {
    color: '#059669',
    weight: 2.5,
    dashArray: '5, 5',
    fillColor: '#10b981',
    fillOpacity: 0.08,
  };

  const safeFacilities = Array.isArray(facilities) ? facilities : [];
  const safeRoadReports = Array.isArray(roadReports) ? roadReports : [];

  return (
    <div className="relative w-full h-dvh overflow-hidden select-none">
      <MapContainer
        center={BONDO_CENTER}
        zoom={BONDO_DEFAULT_ZOOM}
        zoomControl={false}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          key={activeBasemap}
          url={basemap.url}
          attribution={basemap.attribution}
          maxZoom={basemap.maxZoom}
        />

        {/* Poligon Batas Wilayah Desa Bondo */}
        {showBoundary && (
          <GeoJSON
            key="bondo-boundary"
            data={bondoBoundaryGeoJson}
            style={() => boundaryStyle}
          />
        )}

        {/* Garis Rute Navigasi OSRM */}
        {activeRoute && activeRoute.coordinates && (
          <Polyline
            positions={activeRoute.coordinates}
            pathOptions={{
              color: '#2563eb',
              weight: 5,
              opacity: 0.85,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        )}

        {/* Marker Lokasi User GPS (Pulsing Dot) */}
        {userLocation && (
          <Marker position={userLocation} icon={userLocationIcon} />
        )}

        {/* Marker Fasilitas Kesehatan (Clustered on Zoom Out) */}
        <MarkerClusterGroup>
          {safeFacilities.map((faskes) => {
            const lat = parseFloat(faskes.latitude);
            const lng = parseFloat(faskes.longitude);
            if (isNaN(lat) || isNaN(lng)) return null;

            const isSelected = selectedFacility?.id === faskes.id;
            const icon = createFacilityIcon(faskes.category?.slug, isSelected);

            return (
              <Marker
                key={`faskes-${faskes.id}`}
                position={[lat, lng]}
                icon={icon}
                eventHandlers={{
                  click: (e) => {
                    // Fly-to animasi halus ke lokasi pin
                    const map = e.target._map;
                    if (map) {
                      map.flyTo([lat, lng], 17, { duration: 0.8 });
                    }
                    onSelectFacility(faskes);
                  },
                }}
              >
                {/* Desktop Leaflet Popup Ringkas */}
                <Popup className="hidden md:block">
                  <div className="w-64 overflow-hidden rounded-2xl bg-white text-slate-800">
                    <div className="relative h-28 w-full bg-slate-100">
                      <img
                        src={
                          faskes.photo_url ||
                          'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=400&q=80'
                        }
                        alt={faskes.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-600 text-white shadow-sm">
                        {faskes.category?.name || 'Faskes'}
                      </div>
                      {faskes.is_open_24_hours && (
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500 text-white shadow-sm">
                          24 JAM
                        </div>
                      )}
                    </div>

                    <div className="p-3">
                      <h3 className="font-bold text-xs text-slate-900 leading-snug truncate">
                        {faskes.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                        {faskes.operating_hours || 'Buka setiap hari'}
                      </p>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5">
                        <button
                          onClick={() => onStartRoute(faskes)}
                          className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                        >
                          <Navigation className="w-3 h-3" />
                          Rute
                        </button>
                        <button
                          onClick={() => onOpenFacilityDetail(faskes)}
                          className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                        >
                          <Info className="w-3 h-3" />
                          Detail
                        </button>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>

        {/* Marker Titik Kerusakan Jalan (Verified) */}
        {showRoadReports &&
          safeRoadReports.map((report) => {
            const lat = parseFloat(report.latitude);
            const lng = parseFloat(report.longitude);
            if (isNaN(lat) || isNaN(lng)) return null;

            const icon = createRoadDamageIcon(report.severity);

            return (
              <Marker
                key={`road-${report.id}`}
                position={[lat, lng]}
                icon={icon}
              >
                <Popup>
                  <div className="w-60 overflow-hidden rounded-2xl bg-white text-slate-800">
                    {report.photo_url && (
                      <div className="relative h-28 w-full bg-slate-100">
                        <img
                          src={report.photo_url}
                          alt="Bukti Kerusakan"
                          className="w-full h-full object-cover"
                        />
                        <div
                          className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold text-white uppercase shadow-sm ${report.severity === 'berat'
                            ? 'bg-red-600'
                            : report.severity === 'sedang'
                              ? 'bg-orange-500'
                              : 'bg-yellow-500'
                            }`}
                        >
                          Kerusakan {report.severity}
                        </div>
                      </div>
                    )}
                    <div className="p-3">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 mb-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Laporan Jalan Rusak
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {report.description}
                      </p>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {report.created_at
                            ? new Date(report.created_at).toLocaleDateString('id-ID')
                            : 'Baru saja'}
                        </span>
                        <span className="font-semibold text-emerald-600">
                          Terverifikasi
                        </span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* Controller untuk sync view map */}
        <MapEffectController
          centerTarget={mapCenterTarget}
          routeCoords={activeRoute?.coordinates}
          facilitiesCount={safeFacilities.length}
        />
      </MapContainer>
    </div>
  );
}
