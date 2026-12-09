import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import MainMap from '../../components/map/MainMap';
import FloatingTopBar from '../../components/map/FloatingTopBar';
import FacilityDetailDrawer from '../../components/map/FacilityDetailDrawer';
import MobileFacilityCard from '../../components/map/MobileFacilityCard';
import RouteInfoCard from '../../components/map/RouteInfoCard';
import MapActionButtons from '../../components/map/MapActionButtons';
import RoadReportModal from '../../components/modals/RoadReportModal';
import MyRoadReportsModal from '../../components/modals/MyRoadReportsModal';
import FacilityListSidebar from '../../components/map/FacilityListSidebar';
import {
  fetchCategories,
  fetchPublicFaskes,
  fetchPublicFaskesDetail,
  fetchPublicRoadReports,
  fetchMyRoadReports,
} from '../../services/api';
import { fetchOsrmRoute, findRoadDamagesOnRoute } from '../../utils/routing';
import { BONDO_CENTER } from '../../utils/geoConstants';
import { useMapRealtime } from '../../hooks/useMapRealtime';
import { RefreshCw } from 'lucide-react';

export default function PublicMapPage() {
  // Data States
  const [categories, setCategories] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [roadReports, setRoadReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Filter & Layer States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [activeBasemap, setActiveBasemap] = useState('osm');
  const [showRoadReports, setShowRoadReports] = useState(true);
  const [showBoundary, setShowBoundary] = useState(true);

  // State kontrol sidebar list faskes
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Interaction States
  const [userLocation, setUserLocation] = useState(null);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [detailedFacility, setDetailedFacility] = useState(null);
  const [mapCenterTarget, setMapCenterTarget] = useState(null);

  // Routing Navigation States
  const [activeRoute, setActiveRoute] = useState(null);
  const [routeDestination, setRouteDestination] = useState(null);
  const [routeHazards, setRouteHazards] = useState([]);

  // Modal States
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isMyReportsOpen, setIsMyReportsOpen] = useState(false);
  const [myReports, setMyReports] = useState([]);
  const [isLoadingMyReports, setIsLoadingMyReports] = useState(false);
  const [unreadStatusCount, setUnreadStatusCount] = useState(0);
  const [changedReportIds, setChangedReportIds] = useState([]);

  // 1. Ambil lokasi GPS User saat pertama kali dibuka
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(coords);
        },
        (err) => {
          console.warn('Izin lokasi ditolak atau tidak tersedia:', err.message);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, []);

  // 2. Load Categories
  const loadCategories = useCallback(() => {
    fetchCategories()
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Gagal load categories:', err));
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // 3. Load Road Reports (Verified)
  const loadRoadReports = useCallback(() => {
    fetchPublicRoadReports()
      .then((data) => setRoadReports(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Gagal load road reports:', err));
  }, []);

  useEffect(() => {
    loadRoadReports();
  }, [loadRoadReports]);

  // 3b. Load Riwayat Laporan Warga & Deteksi Perubahan Status
  const isMyReportsOpenRef = useRef(false);
  isMyReportsOpenRef.current = isMyReportsOpen;

  const loadMyReports = useCallback(async (silent = true) => {
    const STATUS_LABELS = {
      pending: 'Menunggu Verifikasi',
      verified: 'Terverifikasi',
      repaired: 'Sudah Diperbaiki',
      rejected: 'Ditolak',
    };

    try {
      if (!silent) setIsLoadingMyReports(true);
      const items = await fetchMyRoadReports();
      setMyReports(items);

      let prevStatuses = {};
      try {
        prevStatuses = JSON.parse(localStorage.getItem('bondo_my_report_statuses') || '{}');
      } catch {
        prevStatuses = {};
      }

      const newlyChanged = [];
      items.forEach((report) => {
        const prevStatus = prevStatuses[report.id];
        if (prevStatus && prevStatus !== report.status) {
          newlyChanged.push(report);
        }
      });

      if (newlyChanged.length > 0) {
        const changedIds = newlyChanged.map((r) => r.id);
        setChangedReportIds((prev) => Array.from(new Set([...prev, ...changedIds])));

        if (!isMyReportsOpenRef.current) {
          setUnreadStatusCount((prev) => prev + newlyChanged.length);
        }

        newlyChanged.forEach((r) => {
          const label = STATUS_LABELS[r.status] || r.status;
          if (r.status === 'rejected') {
            toast.error(`Laporan #${r.id} Anda ${label}${r.admin_note ? `: ${r.admin_note}` : ''}`);
          } else {
            toast.success(`Status laporan #${r.id} Anda: ${label}!`);
          }
        });
      }

      const nextSnapshot = {};
      items.forEach((report) => {
        nextSnapshot[report.id] = report.status;
      });
      localStorage.setItem('bondo_my_report_statuses', JSON.stringify(nextSnapshot));
    } catch (err) {
      console.warn('Gagal memuat riwayat laporan saya:', err);
    } finally {
      if (!silent) setIsLoadingMyReports(false);
    }
  }, []);

  useEffect(() => {
    loadMyReports(true);
  }, [loadMyReports]);

  // Request guards untuk mencegah race condition / stale error
  const facilitiesAbortRef = useRef(null);
  const facilitiesRequestIdRef = useRef(0);

  // 4. Load Facilities with Search & Category Filter
  const loadFacilities = useCallback((silent = false) => {
    const isSilent = silent === true;

    if (facilitiesAbortRef.current) {
      facilitiesAbortRef.current.abort();
    }
    const controller = new AbortController();
    facilitiesAbortRef.current = controller;
    const requestId = ++facilitiesRequestIdRef.current;

    if (!isSilent) setIsLoading(true);

    fetchPublicFaskes(
      {
        search: searchQuery,
        category_id: selectedCategory,
      },
      { signal: controller.signal }
    )
      .then((data) => {
        if (requestId !== facilitiesRequestIdRef.current) return;
        const list = Array.isArray(data) ? data : (data?.data || []);
        setFacilities(list);
        setLoadError(false);
      })
      .catch((err) => {
        if (
          err?.name === 'CanceledError' ||
          err?.code === 'ERR_CANCELED' ||
          controller.signal.aborted ||
          requestId !== facilitiesRequestIdRef.current
        ) {
          return;
        }
        console.error('Gagal load facilities:', err);
        if (!isSilent) {
          setLoadError(true);
          toast.error('Gagal memuat pin faskes. Periksa apakah server backend aktif.');
        }
      })
      .finally(() => {
        if (requestId === facilitiesRequestIdRef.current && !isSilent) {
          setIsLoading(false);
        }
      });
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    loadFacilities();
    return () => {
      if (facilitiesAbortRef.current) {
        facilitiesAbortRef.current.abort();
      }
    };
  }, [loadFacilities]);

  // 5. Real-time sync via Laravel Reverb WebSocket (+ saat tab kembali aktif)
  useMapRealtime(
    {
      faskes: () => loadFacilities(true),
      category: () => {
        loadCategories();
        loadFacilities(true);
      },
      road_report: () => {
        loadRoadReports();
        loadMyReports(true);
      },
    },
    () => {
      loadCategories();
      loadFacilities(true);
      loadRoadReports();
      loadMyReports(true);
    }
  );

  // Handle pilih faskes dari klik marker
  const handleSelectFacility = async (faskes) => {
    const lat = parseFloat(faskes.latitude);
    const lng = parseFloat(faskes.longitude);
    if (!isNaN(lat) && !isNaN(lng)) {
      setMapCenterTarget([lat, lng]);
    }
    setSelectedFacility(faskes);
    try {
      const detail = await fetchPublicFaskesDetail(faskes.id);
      setDetailedFacility(detail);
    } catch {
      setDetailedFacility(faskes);
    }
  };

  // Handler saat item di sidebar diklik
  const handleSelectFromSidebar = (faskes) => {
    const lat = parseFloat(faskes.latitude);
    const lng = parseFloat(faskes.longitude);
    // 1. Pusatkan kamera peta Leaflet ke lokasi faskes
    if (!isNaN(lat) && !isNaN(lng)) {
      setMapCenterTarget([lat, lng]);
    }
    // 2. Pilih faskes (menampilkan marker aktif)
    setSelectedFacility(faskes);
    // 3. UX Rule:
    // Di layar mobile (< 768px), tutup sidebar agar pengguna bisa melihat peta & mobile card
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Handle klik "Detail" eksplisit dari popup desktop
  const handleOpenFacilityDetail = async (faskes) => {
    try {
      const detail = await fetchPublicFaskesDetail(faskes.id);
      setDetailedFacility(detail);
    } catch {
      setDetailedFacility(faskes);
    }
  };

  // Handle Navigasi "Rute ke Sini"
  const handleStartRoute = async (targetFacility) => {
    const destLat = parseFloat(targetFacility.latitude);
    const destLng = parseFloat(targetFacility.longitude);

    if (isNaN(destLat) || isNaN(destLng)) {
      toast.error('Koordinat faskes tidak valid.');
      return;
    }

    let origin = userLocation;

    if (!origin) {
      toast('Mengambil lokasi GPS Anda...', { icon: '📍' });
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 7000,
          });
        });
        origin = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(origin);
      } catch {
        toast.error('Lokasi GPS tidak diizinkan. Menggunakan pusat Desa Bondo sebagai titik awal rute simulasi.');
        origin = BONDO_CENTER;
      }
    }

    const toastId = toast.loading('Menghitung rute tercepat via OSRM...');

    try {
      const routeResult = await fetchOsrmRoute(origin, [destLat, destLng]);
      setActiveRoute(routeResult);
      setRouteDestination(targetFacility);

      // Deteksi titik jalan rusak dalam radius 50 meter dari rute
      const hazards = findRoadDamagesOnRoute(routeResult.coordinates, roadReports, 50);
      setRouteHazards(hazards);

      toast.success(
        `Rute ditemukan: ${routeResult.distanceKm} km (~${routeResult.durationMinutes} mnt)`,
        { id: toastId }
      );

      if (hazards.length > 0) {
        toast.custom(
          (t) => (
            <div className="bg-amber-600 text-white p-3 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2">
              ⚠️ Perhatian: Terdeteksi {hazards.length} titik jalan rusak di sepanjang rute ini!
            </div>
          ),
          { duration: 5000 }
        );
      }
    } catch (err) {
      console.error('OSRM route error:', err);
      toast.error('Gagal mengambil data rute dari OSRM. Pastikan koneksi internet aktif.', { id: toastId });
    }
  };

  // Re-center ke Lokasi GPS User
  const handleCenterUserLocation = () => {
    if (userLocation) {
      setMapCenterTarget(userLocation);
      toast.success('Peta dipusatkan ke posisi Anda.');
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(coords);
          setMapCenterTarget(coords);
          toast.success('Lokasi GPS ditemukan.');
        },
        (err) => {
          toast.error('Izin lokasi tidak diberikan di browser Anda.');
        },
        { enableHighAccuracy: true }
      );
    }
  };

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-slate-900">
      {/* 1. Floating Top Bar (Search, Category Chips, Layer Switcher) */}
      <FloatingTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        activeBasemap={activeBasemap}
        onBasemapChange={setActiveBasemap}
        showRoadReports={showRoadReports}
        onToggleRoadReports={setShowRoadReports}
        showBoundary={showBoundary}
        onToggleBoundary={setShowBoundary}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
      />

      {/* 2. Interactive Map Canvas */}
      <MainMap
        facilities={facilities}
        selectedFacility={selectedFacility}
        onSelectFacility={handleSelectFacility}
        roadReports={roadReports}
        userLocation={userLocation}
        activeBasemap={activeBasemap}
        showRoadReports={showRoadReports}
        showBoundary={showBoundary}
        activeRoute={activeRoute}
        onStartRoute={handleStartRoute}
        onOpenFacilityDetail={handleOpenFacilityDetail}
        mapCenterTarget={mapCenterTarget}
      />

      {/* 3. Floating Re-try pill jika koneksi gagal atau data 0 */}
      {loadError && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[1001] bg-red-600 text-white px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top duration-200">
          <span>Gagal terhubung ke backend API</span>
          <button
            onClick={() => loadFacilities(false)}
            className="px-2 py-1 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-1 text-[11px]"
          >
            <RefreshCw className="w-3 h-3" /> Coba Lagi
          </button>
        </div>
      )}

      {/* Sidebar List Faskes */}
      <FacilityListSidebar
        // UX Rule: Jangan tampilkan list sidebar jika detail drawer sedang terbuka di desktop
        isOpen={isSidebarOpen && !detailedFacility}
        onClose={() => setIsSidebarOpen(false)}
        facilities={facilities}
        selectedFacilityId={selectedFacility?.id}
        onSelectFacility={handleSelectFromSidebar}
        onStartRoute={handleStartRoute}
        onOpenDetail={handleOpenFacilityDetail}
      />

      {/* 4. Level 2 Desktop: Side Drawer */}
      {detailedFacility && (
        <FacilityDetailDrawer
          facility={detailedFacility}
          onClose={() => setDetailedFacility(null)}
          onNavigate={(faskes) => {
            handleStartRoute(faskes);
            setDetailedFacility(null);
          }}
        />
      )}

      {/* 5. Level 1 & 2 Mobile: Compact Bottom Card / Expanded Sheet */}
      {selectedFacility && (
        <MobileFacilityCard
          facility={detailedFacility || selectedFacility}
          onClose={() => {
            setSelectedFacility(null);
            setDetailedFacility(null);
          }}
          onNavigate={(faskes) => {
            handleStartRoute(faskes);
            setSelectedFacility(null);
          }}
        />
      )}

      {/* 6. Floating Route Info Card */}
      {activeRoute && routeDestination && (
        <RouteInfoCard
          routeData={activeRoute}
          destination={routeDestination}
          hazards={routeHazards}
          onClose={() => {
            setActiveRoute(null);
            setRouteDestination(null);
            setRouteHazards([]);
          }}
        />
      )}

      {/* 7. Floating Action Buttons (FABs) */}
      <MapActionButtons
        onCenterUserLocation={handleCenterUserLocation}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        onOpenMyReports={() => {
          setIsMyReportsOpen(true);
          setUnreadStatusCount(0);
          loadMyReports(false);
        }}
        myReportsCount={myReports.length}
        unreadStatusCount={unreadStatusCount}
        isBottomCardActive={Boolean(selectedFacility)}
      />

      {/* 8. Modal Lapor Kerusakan Jalan */}
      <RoadReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSuccess={() => {
          loadRoadReports();
          loadMyReports(true);
        }}
      />

      {/* 9. Modal Riwayat Laporan Warga & Status Notifikasi */}
      <MyRoadReportsModal
        isOpen={isMyReportsOpen}
        onClose={() => {
          setIsMyReportsOpen(false);
          setChangedReportIds([]);
        }}
        reports={myReports}
        isLoading={isLoadingMyReports}
        onRefresh={() => loadMyReports(false)}
        highlightedIds={changedReportIds}
        onOpenNewReport={() => setIsReportModalOpen(true)}
        onLocateReport={(report) => {
          const lat = parseFloat(report.latitude);
          const lng = parseFloat(report.longitude);
          if (!isNaN(lat) && !isNaN(lng)) {
            if (report.status === 'verified') {
              setShowRoadReports(true);
            }
            setMapCenterTarget([lat, lng]);
          }
          setIsMyReportsOpen(false);
        }}
      />
    </div>
  );
}
