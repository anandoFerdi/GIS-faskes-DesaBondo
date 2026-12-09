import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Tags,
  AlertTriangle,
  ShieldBan,
  KeyRound,
  Map,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { adminLogout } from '../../services/api';
import ChangePasswordModal from './ChangePasswordModal';

export default function AdminLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const navigate = useNavigate();

  const userString = localStorage.getItem('admin_user');
  const user = userString ? JSON.parse(userString) : { name: 'Admin Desa', email: 'admin@desabondo.id' };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: 'Konfirmasi Logout',
      text: 'Apakah Anda yakin ingin keluar dari sesi admin?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#059669',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Logout',
      cancelButtonText: 'Batal',
    });

    if (result.isConfirmed) {
      await adminLogout();
      toast.success('Berhasil logout.');
      navigate('/admin/login');
    }
  };

  const navItems = [
    {
      to: '/admin/dashboard',
      label: 'Ringkasan Statistik',
      icon: LayoutDashboard,
    },
    {
      to: '/admin/faskes',
      label: 'Kelola Faskes',
      icon: Building2,
    },
    {
      to: '/admin/kategori',
      label: 'Kategori Faskes',
      icon: Tags,
    },
    {
      to: '/admin/laporan-jalan',
      label: 'Moderasi Jalan',
      icon: AlertTriangle,
    },
    {
      to: '/admin/perangkat-diblokir',
      label: 'Perangkat Diblokir',
      icon: ShieldBan,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white shrink-0">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 bg-emerald-600 rounded-xl text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight">GIS Desa Bondo</h1>
            <p className="text-[11px] text-slate-400">Panel Administrasi</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Menu Utama
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}

          <div className="pt-4 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Navigasi Luar
          </div>
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all"
          >
            <Map className="w-4 h-4 text-emerald-400" />
            Buka Peta Publik ↗
          </Link>
        </nav>

        {/* User Info & Logout Button */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
              <User className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-slate-200 truncate">{user.name}</div>
              <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
            </div>
          </div>
          <button
            onClick={() => setIsPasswordModalOpen(true)}
            className="w-full py-2 px-3 bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold rounded-xl border border-slate-700/60 flex items-center justify-center gap-2 transition-colors"
          >
            <KeyRound className="w-4 h-4 text-emerald-400" />
            Ganti Password
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 bg-slate-800 hover:bg-red-950/40 text-slate-300 hover:text-red-400 text-xs font-semibold rounded-xl border border-slate-700/60 flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar & Hamburger Drawer */}
      <header className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-600 rounded-lg text-white">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="font-bold text-xs tracking-tight">Admin GIS Bondo</span>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 text-slate-300 hover:text-white rounded-lg"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-slate-900 text-white border-b border-slate-800 px-4 py-3 space-y-2 animate-in slide-in-from-top duration-150">
          <div className="text-[11px] text-slate-400 pb-1 border-b border-slate-800">
            Login sebagai: <span className="font-semibold text-slate-200">{user.email}</span>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold ${
                    isActive ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}

          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            <Map className="w-4 h-4 text-emerald-400" />
            Buka Peta Publik ↗
          </Link>

          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              setIsPasswordModalOpen(true);
            }}
            className="w-full py-2 px-3 bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 border border-slate-700"
          >
            <KeyRound className="w-4 h-4 text-emerald-400" />
            Ganti Password
          </button>

          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              handleLogout();
            }}
            className="w-full mt-2 py-2 px-3 bg-red-950/40 text-red-400 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 border border-red-900/40"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <Outlet />
      </main>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
}
