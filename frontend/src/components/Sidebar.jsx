import React from 'react';
import { ShoppingBag, Package, FileText, Sparkles, TrendingUp, LogOut } from 'lucide-react';

export default function Sidebar({
  vistaActual,
  setVistaActual,
  alertasStock = 0,
  resumenGlobal = null,
  usuario = null,
  onLogout = null,
}) {
  const menuItems = [
    {
      id: 'ventas',
      label: 'Punto de Venta',
      descripcion: 'Cobro rápido',
      icon: ShoppingBag,
    },
    {
      id: 'inventario',
      label: 'Inventario',
      descripcion: 'Catálogo y tonos',
      icon: Package,
      badge: alertasStock,
    },
    {
      id: 'reportes',
      label: 'Reportes y Excel',
      descripcion: 'Historial y KPIs',
      icon: FileText,
    },
  ];

  const ingresosHoy = resumenGlobal?.ingresos_hoy ?? 0;
  const ventasHoy = resumenGlobal?.ventas_hoy_count ?? 0;

  return (
    <aside className="w-68 bg-gradient-to-b from-[#FAF5EF] via-[#F7EFE7] to-[#F3E9DF] border-r border-[#E8DCD1] flex flex-col justify-between h-dvh sticky top-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] overflow-y-auto shadow-[2px_0_18px_rgba(58,43,36,0.04)]">
      <div>
        {/* Logo / Identidad de Marca (alineado con el header) */}
        <div className="h-20 px-6 border-b border-[#EAE0D7] flex items-center">
          <button
            type="button"
            onClick={() => setVistaActual('ventas')}
            className="w-full flex items-center gap-3.5 text-left rounded-2xl py-1.5 -mx-1.5 px-1.5 hover:bg-white/60 transition-colors group"
            title="Ir al Punto de Venta"
          >
            <div className="p-2.5 bg-gradient-to-br from-[#A17E66] to-[#745643] text-white rounded-2xl shadow-md shadow-[#8C6D58]/25 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-xl font-bold text-[#3A2B24] leading-tight tracking-tight truncate">
                Punto Chic
              </h1>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7A65] font-semibold mt-0.5">
                Atelier · POS
              </p>
            </div>
          </button>
        </div>

        {/* Navegación */}
        <div className="px-4 pt-5 pb-2">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A69284] mb-2.5">
            Menú Principal
          </p>
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const activo = vistaActual === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setVistaActual(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl text-left transition-all duration-200 group ${
                    activo
                      ? 'bg-gradient-to-r from-[#8C6D58] to-[#7B5E4B] text-white shadow-md shadow-[#8C6D58]/25'
                      : 'text-[#655043] hover:bg-white/75 hover:text-[#3A2B24] hover:shadow-xs'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`p-2 rounded-xl transition-colors ${
                        activo
                          ? 'bg-white/15 text-white'
                          : 'bg-white/80 text-[#8C6D58] group-hover:bg-[#F5ECE4]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight truncate">
                        {item.label}
                      </span>
                      <span
                        className={`block text-[11px] mt-0.5 truncate ${
                          activo ? 'text-white/75' : 'text-[#9B8678]'
                        }`}
                      >
                        {item.descripcion}
                      </span>
                    </span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                        activo
                          ? 'bg-white text-[#7B5E4B]'
                          : 'bg-amber-100 text-amber-800 border border-amber-200/70'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tarjeta de Resumen Diario y Pie */}
      <div className="p-4 space-y-3">
        <div className="p-4 rounded-2xl bg-white/80 border border-[#E8DCD1] shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9A7A65]">
              Ventas de Hoy
            </span>
            <TrendingUp className="w-3.5 h-3.5 text-[#8C6D58]" />
          </div>
          <p className="font-mono text-lg font-bold text-[#3A2B24]">
            ${ingresosHoy.toLocaleString('es-CO')}
          </p>
          <p className="text-[11px] text-[#8E7A6D] mt-0.5">
            {ventasHoy} {ventasHoy === 1 ? 'venta registrada' : 'ventas registradas'}
          </p>
        </div>

        {usuario && (
          <div className="p-3 rounded-2xl bg-white/80 border border-[#E8DCD1] shadow-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#A17E66] to-[#745643] text-white font-serif font-bold text-sm flex items-center justify-center shadow-xs shrink-0">
                {(usuario.nombre || usuario.username || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#3A2B24] truncate">
                  {usuario.nombre || usuario.username}
                </p>
                <p className="text-[10px] text-[#9A7A65] font-medium truncate">
                  Sesión activa
                </p>
              </div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="p-2 rounded-xl text-[#8A7568] hover:bg-rose-50 hover:text-rose-600 transition shrink-0"
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-[#E8DCD1]/70 text-center text-[11px] text-[#A69284]">
          Punto Chic · Sistema v1.1
        </div>
      </div>
    </aside>
  );
}
