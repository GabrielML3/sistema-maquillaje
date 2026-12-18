import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import api from '../api/axios';
import { AlertTriangle, LogOut, Menu, X } from 'lucide-react';

const ENCABEZADOS = {
  ventas: {
    titulo: 'Punto de Venta',
    subtitulo: 'Registra ventas rápidas, aplica pagos y controla tu caja',
  },
  inventario: {
    titulo: 'Gestión de Inventario',
    subtitulo: 'Administra cosméticos, tonos, códigos de barras y existencias',
  },
  reportes: {
    titulo: 'Reportes Financieros',
    subtitulo: 'Analiza ingresos, ganancias y exporta tus reportes en Excel',
  },
};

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
  };

  return (
    <div className="flex min-h-screen bg-[#FBF8F4] bg-[radial-gradient(ellipse_at_top_right,_rgba(232,208,195,0.28),_transparent_55%)] text-[#3A2B24] font-sans">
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
            className="fixed inset-0 bg-[#2A1F1A]/40 backdrop-blur-xs"
            onClick={() => setMenuMovilAbierto(false)}
          />
          <div className="relative z-10 flex">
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
              className="m-3 p-2 h-10 w-10 rounded-full bg-white/90 text-[#3A2B24] shadow-md flex items-center justify-center"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Área Principal de Contenido */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header superior glassmorphic (alineado con la línea del logo del sidebar) */}
        <header className="sticky top-0 z-30 h-20 bg-white/85 backdrop-blur-md border-b border-[#EAE0D7] px-5 lg:px-8 flex justify-between items-center gap-4 shadow-[0_1px_8px_rgba(58,43,36,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuMovilAbierto(true)}
              className="lg:hidden p-2 rounded-xl bg-[#F7F1EB] text-[#6E5648] hover:bg-[#EFE6DD] transition"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-xl lg:text-2xl font-serif font-bold text-[#3A2B24] tracking-tight truncate">
                {infoVista.titulo}
              </h2>
              <p className="text-xs text-[#8A7568] hidden sm:block truncate">
                {infoVista.subtitulo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden xl:inline-block text-xs font-medium text-[#8A7568] bg-[#FAF6F1] px-3 py-1.5 rounded-full border border-[#EAE0D7]">
              {fechaFormateada}
            </span>

            {alertasStock > 0 && vistaActual !== 'inventario' && (
              <button
                type="button"
                onClick={() => seleccionarVista('inventario')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100/90 border border-amber-200/80 text-amber-800 rounded-full text-xs font-semibold transition shadow-xs"
                title="Ver productos con stock bajo o agotados"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {alertasStock} {alertasStock === 1 ? 'alerta de stock' : 'alertas de stock'}
                </span>
                <span className="sm:hidden">{alertasStock}</span>
              </button>
            )}

            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold tracking-wide ${
                estadoServidor === 'conectado'
                  ? 'bg-emerald-50/80 border-emerald-200/80 text-emerald-800'
                  : estadoServidor === 'desconectado'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  estadoServidor === 'conectado'
                    ? 'bg-emerald-500 animate-pulse'
                    : estadoServidor === 'desconectado'
                    ? 'bg-rose-500'
                    : 'bg-amber-500 animate-pulse'
                }`}
              />
              <span className="uppercase text-[11px]">
                {estadoServidor === 'conectado' && 'Caja Abierta'}
                {estadoServidor === 'desconectado' && 'Sin Conexión'}
                {estadoServidor === 'conectando' && 'Conectando...'}
              </span>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF6F1] hover:bg-rose-50 border border-[#EAE0D7] hover:border-rose-200 text-[#6E5648] hover:text-rose-700 text-xs font-semibold transition"
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Salir</span>
              </button>
            )}
          </div>
        </header>

        {/* Contenido dinámico */}
        <main className="p-5 lg:p-8 flex-1 overflow-y-auto animate-fade-up">{children}</main>
      </div>
    </div>
  );
}
