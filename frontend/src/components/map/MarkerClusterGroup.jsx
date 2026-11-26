import { createLayerComponent } from '@react-leaflet/core';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

const defaultClusterOptions = {
  chunkedLoading: true,
  maxClusterRadius: 45,
  spiderfyOnMaxZoom: true,
  showCoverageOnHover: false,
  iconCreateFunction: (cluster) => {
    const count = cluster.getChildCount();
    let size = 'w-9 h-9 text-xs';
    let ring = 'ring-4 ring-emerald-500/25';
    if (count >= 15) {
      size = 'w-11 h-11 text-sm';
      ring = 'ring-4 ring-emerald-500/35';
    } else if (count >= 6) {
      size = 'w-10 h-10 text-xs';
      ring = 'ring-4 ring-emerald-500/30';
    }

    return L.divIcon({
      html: `<div class="${size} rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center border-2 border-white shadow-xl ${ring} transition-transform hover:scale-110"><span>${count}</span></div>`,
      className: 'custom-marker-cluster-icon',
      iconSize: L.point(44, 44),
      iconAnchor: [22, 22],
    });
  },
};

const MarkerClusterGroup = createLayerComponent(
  (props, context) => {
    const cluster = L.markerClusterGroup({
      ...defaultClusterOptions,
      ...props,
    });
    return {
      instance: cluster,
      context: { ...context, layerContainer: cluster },
    };
  }
);

export default MarkerClusterGroup;
