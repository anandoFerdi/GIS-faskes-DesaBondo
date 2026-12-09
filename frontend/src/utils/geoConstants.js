// Pusat dan batas geofence Desa Bondo, Kec. Bangsri, Kab. Jepara
export const BONDO_CENTER = [-6.4880, 110.7060];
export const BONDO_DEFAULT_ZOOM = 14;

export const BONDO_BOUNDS = {
  minLat: -6.5150,
  maxLat: -6.4430,
  minLng: 110.6850,
  maxLng: 110.7450,
};

export const BONDO_BOUNDS_LEAFLET = [
  [-6.5150, 110.6850],
  [-6.4430, 110.7450],
];

/**
 * Validasi apakah koordinat berada dalam batas administratif Desa Bondo
 */
export function isWithinBondoBounds(lat, lng) {
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);
  if (isNaN(latitude) || isNaN(longitude)) return false;

  return (
    latitude >= BONDO_BOUNDS.minLat &&
    latitude <= BONDO_BOUNDS.maxLat &&
    longitude >= BONDO_BOUNDS.minLng &&
    longitude <= BONDO_BOUNDS.maxLng
  );
}

export const BASEMAPS = {
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  satellite: {
    name: 'Esri World Imagery (Satelit)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    maxZoom: 18,
  },
};
