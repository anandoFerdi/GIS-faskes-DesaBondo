import axios from 'axios';

/**
 * Fetch rute mobil/motor dari OSRM Public API
 * @param {[number, number]} start [lat, lng]
 * @param {[number, number]} dest [lat, lng]
 * @returns {Promise<{ coordinates: [number, number][], distanceKm: string, durationMinutes: number }>}
 */
export async function fetchOsrmRoute(start, dest) {
  const [startLat, startLng] = start;
  const [destLat, destLng] = dest;

  const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${destLng},${destLat}?overview=full&geometries=geojson`;

  const response = await axios.get(url, { timeout: 10000 });
  const data = response.data;

  if (!data.routes || data.routes.length === 0) {
    throw new Error('Rute tidak ditemukan oleh OSRM.');
  }

  const route = data.routes[0];
  // OSRM GeoJSON format: [lng, lat] -> konversi ke Leaflet format: [lat, lng]
  const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  const distanceKm = (route.distance / 1000).toFixed(1);
  const durationMinutes = Math.max(1, Math.round(route.duration / 60));

  return {
    coordinates,
    distanceKm,
    durationMinutes,
  };
}

/**
 * Formula Haversine untuk menghitung jarak antara 2 koordinat (dalam meter)
 */
export function getHaversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Radius bumi dalam meter
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Hitung jarak tegak lurus dari titik P ke segmen garis A-B (dalam meter)
 */
function distancePointToSegmentMeters(pLat, pLon, aLat, aLon, bLat, bLon) {
  // Proyeksi titik ke bidang lokal meter aproksimasi
  const latMid = ((aLat + bLat) / 2) * (Math.PI / 180);
  const mPerLat = 111132.92;
  const mPerLon = 111412.84 * Math.cos(latMid);

  const px = (pLon - aLon) * mPerLon;
  const py = (pLat - aLat) * mPerLat;
  const bx = (bLon - aLon) * mPerLon;
  const by = (bLat - aLat) * mPerLat;

  const segLengthSq = bx * bx + by * by;
  if (segLengthSq === 0) {
    return Math.sqrt(px * px + py * py);
  }

  let t = (px * bx + py * by) / segLengthSq;
  t = Math.max(0, Math.min(1, t));

  const projX = t * bx;
  const projY = t * by;
  const dx = px - projX;
  const dy = py - projY;

  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Deteksi laporan kerusakan jalan yang berada di sekitar jalur rute (default radius 50 meter)
 * @param {[number, number][]} routeCoords Array [lat, lng]
 * @param {Array} roadReports Array laporan jalan (verified)
 * @param {number} thresholdMeters Radius deteksi (default 50 meter)
 */
export function findRoadDamagesOnRoute(routeCoords, roadReports, thresholdMeters = 50) {
  if (!routeCoords || routeCoords.length < 2 || !roadReports || roadReports.length === 0) {
    return [];
  }

  const nearbyHazards = [];

  for (const report of roadReports) {
    const repLat = parseFloat(report.latitude);
    const repLon = parseFloat(report.longitude);
    if (isNaN(repLat) || isNaN(repLon)) continue;

    let minDistance = Infinity;

    for (let i = 0; i < routeCoords.length - 1; i++) {
      const [aLat, aLon] = routeCoords[i];
      const [bLat, bLon] = routeCoords[i + 1];

      const dist = distancePointToSegmentMeters(repLat, repLon, aLat, aLon, bLat, bLon);
      if (dist < minDistance) {
        minDistance = dist;
      }

      if (minDistance <= thresholdMeters) {
        break;
      }
    }

    if (minDistance <= thresholdMeters) {
      nearbyHazards.push({
        ...report,
        distanceFromRouteMeters: Math.round(minDistance),
      });
    }
  }

  return nearbyHazards;
}
