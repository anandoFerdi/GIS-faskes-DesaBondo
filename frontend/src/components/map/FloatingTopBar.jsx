import React, { useState, useEffect } from 'react';
import { Search, Layers, Check, X, ShieldAlert, Map as MapIcon, SlidersHorizontal, List } from 'lucide-react';

export default function FloatingTopBar({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  activeBasemap,
  onBasemapChange,
  showRoadReports,
  onToggleRoadReports,
  showBoundary,
  onToggleBoundary,
  isSidebarOpen,
  onToggleSidebar,
}) {
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange]);

  return (
    <div className="absolute top-3 inset-x-3 md:top-4 md:left-4 md:right-auto md:w-[480px] z-[1000] flex flex-col gap-2 pointer-events-auto">
      {/* Search Bar & Layer Switcher Row */}
      <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md rounded-2xl p-1.5 shadow-lg shadow-slate-900/10 border border-slate-200/80">
        <div className="relative flex-1 flex items-center">
          <Search className="w-5 h-5 text-slate-400 ml-2.5 mr-2 shrink-0" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Cari faskes di Desa Bondo..."
            className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none py-1.5 pr-8"
          />
          {localSearch && (
            <button
              onClick={() => {
                setLocalSearch('');
                onSearchChange('');
              }}
              className="absolute right-2 p-1 text-slate-400 hover:text-slate-600 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tombol Toggle List Faskes */}
        <button
          onClick={onToggleSidebar}
          title="Daftar Fasilitas Kesehatan"
          className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            isSidebarOpen
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'hover:bg-slate-100 bg-slate-50 text-slate-700'
          }`}
        >
          <List className="w-4 h-4" />
          <span className="hidden sm:inline">Daftar</span>
        </button>

        {/* Layer Switcher Toggle Button */}
        <div className="relative">
          <button
            onClick={() => setIsLayerMenuOpen(!isLayerMenuOpen)}
            title="Pengaturan Layer Peta"
            className={`p-2.5 rounded-xl text-slate-700 transition-colors flex items-center gap-1.5 text-xs font-semibold ${
              isLayerMenuOpen ? 'bg-emerald-600 text-white shadow-sm' : 'hover:bg-slate-100 bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span className="hidden sm:inline">Layer</span>
          </button>

          {/* Layer Popover Menu */}
          {isLayerMenuOpen && (
            <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 text-slate-800 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Layer & Tampilan</span>
                <button
                  onClick={() => setIsLayerMenuOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Basemap Selection */}
              <div className="mb-3">
                <label className="text-xs font-medium text-slate-600 block mb-1.5">Tipe Basemap</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => onBasemapChange('osm')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium border text-center transition-all ${activeBasemap === 'osm'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    Standar (OSM)
                  </button>
                  <button
                    onClick={() => onBasemapChange('satellite')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium border text-center transition-all ${activeBasemap === 'satellite'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    Satelit (Esri)
                  </button>
                </div>
              </div>

              {/* Overlays Toggle */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-600 block">Lapisan Tambahan</label>

                {/* Road Damage Toggle */}
                <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/80 cursor-pointer text-xs font-medium">
                  <span className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    Titik Jalan Rusak
                  </span>
                  <input
                    type="checkbox"
                    checked={showRoadReports}
                    onChange={(e) => onToggleRoadReports(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                </label>

                {/* Boundary Toggle */}
                <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/80 cursor-pointer text-xs font-medium">
                  <span className="flex items-center gap-2">
                    <MapIcon className="w-4 h-4 text-emerald-600" />
                    Batas Wilayah Bondo
                  </span>
                  <input
                    type="checkbox"
                    checked={showBoundary}
                    onChange={(e) => onToggleBoundary(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Chips (Horizontal Swipeable) */}
      <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-1 px-0.5 pointer-events-auto">
        <button
          onClick={() => onSelectCategory(null)}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition-all duration-150 shrink-0 ${selectedCategory === null
              ? 'bg-slate-900 text-white shadow-slate-900/20'
              : 'bg-white/90 backdrop-blur-md text-slate-700 hover:bg-white border border-slate-200/80'
            }`}
        >
          Semua Faskes
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id === selectedCategory ? null : cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition-all duration-150 shrink-0 ${selectedCategory === cat.id
                ? 'bg-emerald-600 text-white shadow-emerald-600/25'
                : 'bg-white/90 backdrop-blur-md text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}
