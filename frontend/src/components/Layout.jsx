import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import api from '../api/axios';
import {
  AlertTriangle,
  LogOut,
  Menu,
  X,
  ShoppingBag,
  Package,
  FileText,
} from 'lucide-react';

const ENCABEZADOS = {
  ventas: {
    titulo: 'Punto de Venta',
    subtitulo: 'Registra ventas rápidas, aplica pagos y controla tu caja',
  },
  inventario: {
    titulo: 'Inventario',
    subtitulo: 'Administra cosméticos, tonos, códigos de barras y existencias',
  },
  reportes: {
    titulo: 'Reportes',
    subtitulo: 'Analiza ingresos, ganancias y exporta tus reportes en Excel',
  },
};

const TABS_MOVIL = [
  { id: 'ventas', label: 'Ventas', icon: ShoppingBag },
  { id: 'inventario', label: 'Inventario', icon: Package },
  { id: 'reportes', label: 'Reportes', icon: FileText },
];

export default function Layout({ vistaActual, setVistaActual, usuario, onLogout, children }) {
  const [estadoServidor, setEstadoServidor] = useState('conectando');
  const [resumenGlobal, setResumenGlobal] = useState(null);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  useEffect(() => {
    let activo = true;
    const verificar = async () => {
      try {
        const res = await api.get('ventas/resumen/');
        if (!activo) return;
        setEstadoServidor('conectado');
        setResumenGlobal(res.data);
      } catch {
        if (!activo) return;
        setEstadoServidor('desconectado');
      }
    };
    verificar();
    return () => {
      activo = false;
    };
  }, [vistaActual]);

  const alertasStock =
    (resumenGlobal?.productos_stock_bajo || 0) + (resumenGlobal?.productos_agotados || 0);

  const [fechaFormateada] = useState(() => {
    const raw = new Date().toLocaleDateString('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  });

  const infoVista = ENCABEZADOS[vistaActual] || ENCABEZADOS.ventas;

  const seleccionarVista = (vista) => {
    setVistaActual(vista);
    setMenuMovilAbierto(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="flex min-h-dvh bg-[#FBF8F4] bg-[radial-gradient(ellipse_at_top_right,_rgba(232,208,195,0.28),_transparent_55%)] text-[#3A2B24] font-sans">
      {/* Sidebar Desktop */}
      <div className="hidden lg:block shrink-0">
        <Sidebar
          vistaActual={vistaActual}
          setVistaActual={seleccionarVista}
          alertasStock={alertasStock}
          resumenGlobal={resumenGlobal}
          usuario={usuario}
          onLogout={onLogout}
        />
      </div>

      {/* Drawer Sidebar Móvil */}
      {menuMovilAbierto && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2A1F1A]/45 backdrop-blur-xs"
            onClick={() => setMenuMovilAbierto(false)}
          />
          <div className="relative z-10 flex h-dvh">
            <Sidebar
              vistaActual={vistaActual}
              setVistaActual={seleccionarVista}
              alertasStock={alertasStock}
              resumenGlobal={resumenGlobal}
              usuario={usuario}
              onLogout={onLogout}
            />
            <button
              type="button"
              onClick={() => setMenuMovilAbierto(false)}
              className="mt-[max(0.75rem,env(safe-area-inset-top))] ml-3 p-2 h-10 w-10 rounded-full bg-white/95 text-[#3A2B24] shadow-md flex items-center justify-center shrink-0"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Área Principal de Contenido */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header superior glassmorphic con soporte safe-area (Dynamic Island iPhone 16) */}
        <header className="sticky top-0 z-30 bg-white/88 backdrop-blur-md border-b border-[#EAE0D7] pt-[env(safe-area-inset-top)] shadow-[0_1px_8px_rgba(58,43,36,0.03)]">
          <div className="h-16 lg:h-20 px-3.5 sm:px-5 lg:px-8 flex justify-between items-center gap-2.5 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMenuMovilAbierto(true)}
                className="lg:hidden p-2 rounded-xl bg-[#F7F1EB] text-[#6E5648] active:bg-[#EFE6DD] hover:bg-[#EFE6DD] transition shrink-0"
                aria-label="Abrir menú"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl lg:text-2xl font-serif font-bold text-[#3A2B24] tracking-tight truncate">
                  {infoVista.titulo}
                </h2>
                <p className="text-xs text-[#8A7568] hidden sm:block truncate">
                  {infoVista.subtitulo}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <span className="hidden xl:inline-block text-xs font-medium text-[#8A7568] bg-[#FAF6F1] px-3 py-1.5 rounded-full border border-[#EAE0D7]">
                {fechaFormateada}
              </span>

              {alertasStock > 0 && vistaActual !== 'inventario' && (
                <button
                  type="button"
                  onClick={() => seleccionarVista('inventario')}
                  className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-amber-50 hover:bg-amber-100/90 border border-amber-200/80 text-amber-800 rounded-full text-xs font-semibold transition shadow-xs"
                  title="Ver productos con stock bajo o agotados"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {alertasStock} {alertasStock === 1 ? 'alerta de stock' : 'alertas de stock'}
                  </span>
                  <span className="sm:hidden">{alertasStock}</span>
                </button>
              )}

              <div
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full border text-xs font-semibold tracking-wide ${
                  estadoServidor === 'conectado'
                    ? 'bg-emerald-50/80 border-emerald-200/80 text-emerald-800'
                    : estadoServidor === 'desconectado'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    estadoServidor === 'conectado'
                      ? 'bg-emerald-500 animate-pulse'
                      : estadoServidor === 'desconectado'
                      ? 'bg-rose-500'
                      : 'bg-amber-500 animate-pulse'
                  }`}
                />
                <span className="uppercase text-[10px] sm:text-[11px] whitespace-nowrap">
                  {estadoServidor === 'conectado' && (
                    <>
                      <span className="hidden sm:inline">Caja Abierta</span>
                      <span className="sm:hidden">Activa</span>
                    </>
                  )}
                  {estadoServidor === 'desconectado' && (
                    <>
                      <span className="hidden sm:inline">Sin Conexión</span>
                      <span className="sm:hidden">Offline</span>
                    </>
                  )}
                  {estadoServidor === 'conectando' && '...'}
                </span>
              </div>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-full bg-[#FAF6F1] hover:bg-rose-50 border border-[#EAE0D7] hover:border-rose-200 text-[#6E5648] hover:text-rose-700 text-xs font-semibold transition"
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Salir</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Contenido dinámico con espacio seguro para barra inferior en iPhone */}
        <main className="px-3.5 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:p-5 sm:pb-24 lg:p-8 flex-1 animate-fade-up">
          {children}
        </main>
      </div>

      {/* Barra de Navegación Inferior Móvil (optimizada para iPhone 16) */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/94 backdrop-blur-lg border-t border-[#EAE0D7] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(58,43,36,0.06)]"
      >
        <div className="grid grid-cols-3 px-2 py-1.5">
          {TABS_MOVIL.map((tab) => {
            const Icon = tab.icon;
            const activo = vistaActual === tab.id;
            const mostrarBadge = tab.id === 'inventario' && alertasStock > 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => seleccionarVista(tab.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all ${
                  activo
                    ? 'text-[#7B5E4B] bg-[#F7EFE7]'
                    : 'text-[#9A8577] active:bg-[#FAF6F1]'
                }`}
              >
                <span className="relative">
                  <Icon className={`w-5 h-5 ${activo ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                  {mostrarBadge && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                      {alertasStock}
                    </span>
                  )}
                </span>
                <span className={`text-[11px] mt-0.5 ${activo ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
