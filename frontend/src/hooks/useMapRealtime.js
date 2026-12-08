import { useEffect, useRef } from 'react';
import { getEcho } from '../utils/echo';

/**
 * Subscribe ke channel publik 'bondo-map' untuk update real-time dari Laravel Reverb,
 * sekaligus sinkronisasi ulang saat tab kembali aktif.
 */
export function useMapRealtime(handlers, onVisibleSync) {
  const handlersRef = useRef(handlers);
  const syncRef = useRef(onVisibleSync);

  handlersRef.current = handlers;
  syncRef.current = onVisibleSync;

  useEffect(() => {
    const echo = getEcho();
    const channel = echo ? echo.channel('bondo-map') : null;

    if (channel) {
      channel.listen('.map.data.updated', (event) => {
        const fn = handlersRef.current?.[event?.entity];
        if (typeof fn === 'function') fn(event);
      });
    }

    const handleVisibility = () => {
      if (!document.hidden && typeof syncRef.current === 'function') {
        syncRef.current();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (echo) {
        echo.leave('bondo-map');
      }
    };
  }, []);
}
