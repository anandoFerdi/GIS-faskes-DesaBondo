import L from 'leaflet';

/**
 * Buat custom SVG DivIcon untuk Kategori Fasilitas Kesehatan
 */
export function createFacilityIcon(categorySlug, isSelected = false) {
  let bgColor = '#059669'; // default emerald (apotek)
  let iconSvg = '';

  switch (categorySlug) {
    case 'apotek':
      bgColor = '#059669'; // Emerald
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/>
          <path d="m8.5 8.5 7 7"/>
        </svg>
      `;
      break;
    case 'klinik-balai-pengobatan':
      bgColor = '#0284c7'; // Sky / Blue
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 6v12"/>
          <path d="M6 12h12"/>
        </svg>
      `;
      break;
    case 'praktik-mandiri':
      bgColor = '#4f46e5'; // Indigo
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <polyline points="16 11 18 13 22 9"/>
        </svg>
      `;
      break;
    case 'puskesmas-pembantu':
      bgColor = '#0d9488'; // Teal
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/>
          <path d="M9 22v-4h6v4"/>
          <path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6v4"/><path d="M10 8h4"/>
        </svg>
      `;
      break;
    default:
      bgColor = '#334155'; // Slate
      iconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      `;
  }

  const transformAndShadow = isSelected
    ? 'transform: rotate(-45deg) scale(1.18); box-shadow: 0 0 0 4px #38bdf8, 0 10px 15px -3px rgba(0,0,0,0.3); z-index: 1000;'
    : 'transform: rotate(-45deg); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.25);';

  const html = `
    <div style="
      background-color: ${bgColor};
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #ffffff;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      ${transformAndShadow}
    ">
      <div style="transform: rotate(45deg); display: flex; align-items: center; justify-content: center;">
        ${iconSvg}
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-faskes-marker',
    html,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
}

/**
 * Buat custom SVG DivIcon untuk Marker Kerusakan Jalan
 * Kuning = ringan, Oranye = sedang, Merah = berat
 */
export function createRoadDamageIcon(severity) {
  let bgColor = '#eab308'; // Ringan (Kuning)
  let pulseClass = '';

  if (severity === 'berat') {
    bgColor = '#dc2626'; // Berat (Merah)
    pulseClass = 'animate-ping';
  } else if (severity === 'sedang') {
    bgColor = '#f97316'; // Sedang (Oranye)
  }

  const html = `
    <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
      ${severity === 'berat'
      ? `<span style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background-color: ${bgColor}; opacity: 0.5;" class="${pulseClass}"></span>`
      : ''
    }
      <div style="
        position: relative;
        background-color: ${bgColor};
        width: 30px;
        height: 30px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid #ffffff;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3);
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-road-damage-marker',
    html,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

/**
 * Marker User GPS Location (pulsing dot)
 */
export const userLocationIcon = L.divIcon({
  className: 'user-gps-container',
  html: '<div class="user-gps-pulse"><div class="user-gps-dot"></div></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

/**
 * Marker Draggable Pin untuk Map Picker
 */
export const pickerMarkerIcon = L.divIcon({
  className: 'picker-marker-container',
  html: `
    <div style="
      background-color: #ef4444;
      width: 34px;
      height: 34px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid #ffffff;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.4);
    ">
      <div style="transform: rotate(45deg); width: 10px; height: 10px; background-color: white; border-radius: 50%;"></div>
    </div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});
