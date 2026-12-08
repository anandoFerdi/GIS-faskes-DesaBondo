import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Public Pages
import PublicMapPage from './pages/public/PublicMapPage';

// Admin Pages & Components
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminLayout from './components/admin/AdminLayout';
import AdminFacilityListPage from './pages/admin/AdminFacilityListPage';
import AdminCategoryListPage from './pages/admin/AdminCategoryListPage';
import AdminRoadReportsPage from './pages/admin/AdminRoadReportsPage';
import ProtectedRoute from './components/common/ProtectedRoute';

export default function App() {
  return (
    <BrowserRouter>
      {/* Toast Notification Container */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#0f172a',
            color: '#ffffff',
            borderRadius: '1rem',
            fontSize: '12px',
            fontWeight: '600',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#ffffff',
            },
          },
        }}
      />

      <Routes>
        {/* Rute Publik */}
        <Route path="/" element={<PublicMapPage />} />

        {/* Rute Login Admin */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Rute Terproteksi Admin (Sanctum Auth Token) */}
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/faskes" replace />} />
            <Route path="faskes" element={<AdminFacilityListPage />} />
            <Route path="kategori" element={<AdminCategoryListPage />} />
            <Route path="laporan-jalan" element={<AdminRoadReportsPage />} />
          </Route>
        </Route>

        {/* Fallback Catch-All */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
