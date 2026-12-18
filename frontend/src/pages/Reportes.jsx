import React, { useState, useEffect, useCallback } from 'react';
import api, { extraerMensajeError } from '../api/axios';
import { obtenerColorTono } from '../utils/colorTono';
import ModalPortal from '../components/ModalPortal';
import Swal from 'sweetalert2';
import {
  FileSpreadsheet,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Calendar,
  Eye,
  Search,
  X,
  CreditCard,
  Banknote,
  Smartphone,
  Sparkles,
  RefreshCw,
  Trash2,
  PiggyBank,
  Printer,
} from 'lucide-react';

export default function Reportes() {
  const [ventas, setVentas] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [metodoFiltro, setMetodoFiltro] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [modalDetalle, setModalDetalle] = useState(false);
  const [ventaSeleccionada, setVentaSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [exportando, setExportando] = useState(false);

  const construirParams = useCallback(() => {
    const params = {};
    if (metodoFiltro) params.metodo_pago = metodoFiltro;
    if (fechaInicio) params.fecha_inicio = fechaInicio;
    if (fechaFin) params.fecha_fin = fechaFin;
    if (busqueda.trim()) params.search = busqueda.trim();
    return params;
  }, [metodoFiltro, fechaInicio, fechaFin, busqueda]);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [resVentas, resResumen] = await Promise.all([
        api.get('ventas/', { params: construirParams() }),
        api.get('ventas/resumen/'),
      ]);
      setVentas(resVentas.data);
      setResumen(resResumen.data);
    } catch (err) {
      console.error('Error al cargar reportes:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error de conexión',
        text: extraerMensajeError(err, 'No se pudieron obtener las ventas del servidor.'),
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
    } finally {
      setCargando(false);
    }
  }, [construirParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarDatos();
    }, 200);
    return () => clearTimeout(timer);
  }, [cargarDatos]);

  const descargarExcel = async () => {
    if (exportando) return;
    setExportando(true);
    try {
      const response = await api.get('ventas/exportar_excel/', {
        params: construirParams(),
        responseType: 'blob',
      });

      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match ? match[1] : 'reporte_ventas_maquillaje.xlsx';

      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);

      Swal.fire({
        icon: 'success',
        title: 'Reporte Descargado',
        text: `Se generó ${filename} correctamente.`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        customClass: { popup: 'rounded-xl border border-[#E8DFD8]' },
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al exportar',
        text: extraerMensajeError(err, 'No se pudo generar el archivo de Excel.'),
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
    } finally {
      setExportando(false);
    }
  };

  const handleAnularVenta = (venta) => {
    Swal.fire({
      title: `¿Anular Venta #${venta.id}?`,
      html: `
        <p class="text-sm text-gray-600">
          Se eliminará la venta por <strong>$${parseFloat(venta.total).toLocaleString('es-CO')}</strong>
          y se <strong>restaurará el stock</strong> de todos los productos incluidos.
        </p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#D32F2F',
      cancelButtonColor: '#A39285',
      confirmButtonText: 'Sí, anular venta',
      cancelButtonText: 'Cancelar',
      customClass: { popup: 'rounded-2xl' },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await api.delete(`ventas/${venta.id}/`);
          if (ventaSeleccionada?.id === venta.id) {
            setModalDetalle(false);
            setVentaSeleccionada(null);
          }
          Swal.fire({
            icon: 'success',
            title: 'Venta Anulada',
            text: res.data?.message || 'Stock restaurado correctamente.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3500,
            customClass: { popup: 'rounded-xl border border-[#E8DFD8]' },
          });
          cargarDatos();
        } catch (err) {
          Swal.fire({
            icon: 'error',
            title: 'Error al anular',
            text: extraerMensajeError(err, 'No se pudo anular la venta.'),
            confirmButtonColor: '#8C6D58',
            customClass: { popup: 'rounded-2xl' },
          });
        }
      }
    });
  };

  const limpiarFiltros = () => {
    setBusqueda('');
    setMetodoFiltro('');
    setFechaInicio('');
    setFechaFin('');
  };

  const hayFiltros = Boolean(busqueda || metodoFiltro || fechaInicio || fechaFin);

  const verDetalles = (venta) => {
    setVentaSeleccionada(venta);
    setModalDetalle(true);
  };

  const getIconoMetodo = (metodo) => {
    switch (metodo) {
      case 'EFECTIVO':
        return <Banknote className="w-4 h-4 text-emerald-600" />;
      case 'TRANSFERENCIA':
        return <Smartphone className="w-4 h-4 text-sky-600" />;
      case 'TARJETA':
        return <CreditCard className="w-4 h-4 text-violet-600" />;
      default:
        return <DollarSign className="w-4 h-4 text-[#8C6D58]" />;
    }
  };

  const totalIngresosHoy = resumen?.ingresos_hoy ?? 0;
  const ventasHoyCount = resumen?.ventas_hoy_count ?? 0;
  const totalIngresos = resumen?.ingresos_totales ?? 0;
  const gananciaTotal = resumen?.ganancia_estimada_total ?? 0;
  const gananciaHoy = resumen?.ganancia_estimada_hoy ?? 0;
  const totalTransacciones = resumen?.total_transacciones ?? ventas.length;
  const desglose = resumen?.desglose_metodos || {};

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* TARJETAS DE MÉTRICAS KPI */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] truncate">
              Ventas Hoy
            </p>
            <h3 className="font-mono text-base sm:text-2xl font-bold text-[#3A2B24] mt-0.5 sm:mt-1 truncate">
              ${totalIngresosHoy.toLocaleString('es-CO')}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#9C887B] mt-0.5 truncate">
              {ventasHoyCount} {ventasHoyCount === 1 ? 'venta' : 'ventas'} hoy
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-[#FAF6F1] text-[#8C6D58] rounded-xl sm:rounded-2xl border border-[#EAE0D7] shrink-0">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] truncate">
              Ingresos Tot.
            </p>
            <h3 className="font-mono text-base sm:text-2xl font-bold text-[#3A2B24] mt-0.5 sm:mt-1 truncate">
              ${totalIngresos.toLocaleString('es-CO')}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#9C887B] mt-0.5 truncate">Histórico</p>
          </div>
          <div className="p-2 sm:p-3 bg-[#FAF6F1] text-[#8C6D58] rounded-xl sm:rounded-2xl border border-[#EAE0D7] shrink-0">
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-white to-emerald-50/40 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-emerald-200/70 shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-800 truncate">
              Ganancia Est.
            </p>
            <h3 className="font-mono text-base sm:text-2xl font-bold text-emerald-700 mt-0.5 sm:mt-1 truncate">
              ${gananciaTotal.toLocaleString('es-CO')}
            </h3>
            <p className="text-[11px] sm:text-xs text-emerald-700/75 mt-0.5 truncate">
              Hoy: ${gananciaHoy.toLocaleString('es-CO')}
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-emerald-100/70 text-emerald-700 rounded-xl sm:rounded-2xl border border-emerald-200/80 shrink-0">
            <PiggyBank className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] truncate">
              Transacciones
            </p>
            <h3 className="font-mono text-xl sm:text-2xl font-bold text-[#3A2B24] mt-0.5 sm:mt-1">
              {totalTransacciones}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#9C887B] mt-0.5 truncate">
              {resumen?.unidades_vendidas_totales ?? 0} un. vendidas
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-[#FAF6F1] text-[#8C6D58] rounded-xl sm:rounded-2xl border border-[#EAE0D7] shrink-0">
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* DESGLOSE POR MÉTODO DE PAGO CON BARRA DE PARTICIPACIÓN */}
      {resumen && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'EFECTIVO', label: 'Efectivo', barClass: 'bg-emerald-500' },
            { key: 'TRANSFERENCIA', label: 'Transferencia / Nequi', barClass: 'bg-sky-500' },
            { key: 'TARJETA', label: 'Tarjeta', barClass: 'bg-violet-500' },
          ].map(({ key, label, barClass }) => {
            const info = desglose[key] || { total: 0, cantidad: 0 };
            const pct = totalIngresos > 0 ? Math.round((info.total / totalIngresos) * 100) : 0;
            return (
              <div
                key={key}
                className="bg-white px-5 py-4 rounded-2xl border border-[#EAE0D7] shadow-[0_2px_10px_rgba(58,43,36,0.03)] space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#5C483C] font-semibold">
                    {getIconoMetodo(key)}
                    <span>{label}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#9A7A65] font-semibold">
                    {pct}% · {info.cantidad} {info.cantidad === 1 ? 'venta' : 'ventas'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#F3ECE6] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="font-mono font-bold text-base text-[#3A2B24]">
                  ${info.total.toLocaleString('es-CO')}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* BARRA DE FILTROS Y ACCIÓN EXCEL */}
      <div className="bg-white/95 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_14px_rgba(58,43,36,0.04)] space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          <div className="flex flex-1 flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3">
            <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A38F82]" />
              <input
                type="text"
                placeholder="Buscar por #ID o producto..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl text-sm text-[#3A2B24] placeholder:text-[#A89689] focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>

            <select
              className="w-full sm:w-auto px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl text-sm text-[#3A2B24] focus:outline-none focus:bg-white focus:border-[#8C6D58]"
              value={metodoFiltro}
              onChange={(e) => setMetodoFiltro(e.target.value)}
            >
              <option value="">Todos los métodos</option>
              <option value="EFECTIVO">Efectivo</option>
              <option value="TRANSFERENCIA">Transferencia / Nequi</option>
              <option value="TARJETA">Tarjeta</option>
            </select>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
              <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl px-3 py-1.5">
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#8A7568]">
                  Desde
                </span>
                <input
                  type="date"
                  aria-label="Fecha inicio"
                  className="bg-transparent text-xs font-medium text-[#3A2B24] focus:outline-none w-full min-w-0"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </label>
              <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl px-3 py-1.5">
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#8A7568]">
                  Hasta
                </span>
                <input
                  type="date"
                  aria-label="Fecha fin"
                  className="bg-transparent text-xs font-medium text-[#3A2B24] focus:outline-none w-full min-w-0"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                />
              </label>
            </div>

            {hayFiltros && (
              <button
                type="button"
                onClick={limpiarFiltros}
                className="px-3.5 py-2 text-xs font-semibold text-[#8C6D58] hover:bg-[#FAF6F1] border border-[#EAE0D7] rounded-2xl flex items-center justify-center gap-1 transition"
              >
                <X className="w-3.5 h-3.5" />
                Limpiar
              </button>
            )}
          </div>

          <div className="flex gap-2.5 shrink-0">
            <button
              type="button"
              onClick={cargarDatos}
              className="p-2.5 bg-[#FAF6F1] border border-[#E8DDD3] text-[#6E5648] hover:bg-[#F1E8DF] rounded-2xl transition shrink-0"
              title="Recargar ventas"
              aria-label="Recargar ventas"
            >
              <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={descargarExcel}
              disabled={exportando}
              className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-gradient-to-r from-emerald-700 to-emerald-800 hover:from-emerald-800 hover:to-emerald-900 text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-md shadow-emerald-900/15 transition-all disabled:opacity-60 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {exportando ? 'Exportando...' : 'Exportar Excel (.xlsx)'}
            </button>
          </div>
        </div>
      </div>

      {/* VISTA TARJETAS DE VENTAS PARA MÓVIL / IPHONE 16 */}
      <div className="md:hidden space-y-3">
        {ventas.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-[#EAE0D7] text-center text-sm text-[#A38F82]">
            No se registraron ventas coincidentes con los filtros seleccionados.
          </div>
        ) : (
          ventas.map((v) => (
            <div
              key={v.id}
              className="bg-white p-4 rounded-2xl border border-[#EAE0D7] shadow-[0_2px_10px_rgba(58,43,36,0.03)] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-sm text-[#8C6D58]">
                    Venta #{v.id}
                  </span>
                  <p className="text-xs text-[#8E7A6D] mt-0.5">
                    {new Date(v.fecha).toLocaleString('es-CO', {
                      year: 'numeric',
                      month: 'short',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span className="font-mono font-bold text-lg text-[#3A2B24]">
                  ${parseFloat(v.total).toLocaleString('es-CO')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6F1] border border-[#EAE0D7] text-[#3A2B24] text-xs font-semibold rounded-xl">
                  {getIconoMetodo(v.metodo_pago)}
                  {v.metodo_pago_display || v.metodo_pago}
                </span>
                <span className="text-xs font-mono text-[#7A6457]">
                  {v.detalles ? v.detalles.length : 0} refs · {v.total_unidades ?? 0} un.
                </span>
              </div>

              <div className="pt-2.5 border-t border-[#F3ECE6] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => verDetalles(v)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#F5ECE4] active:bg-[#8C6D58] text-[#8C6D58] active:text-white rounded-xl text-xs font-semibold transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Ver Comprobante
                </button>
                <button
                  type="button"
                  onClick={() => handleAnularVenta(v)}
                  className="p-2 bg-rose-50/70 border border-rose-100 text-rose-600 active:bg-rose-100 rounded-xl transition"
                  title="Anular venta y restaurar stock"
                  aria-label={`Anular venta #${v.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* TABLA DE HISTORIAL DE VENTAS (Tablet / Desktop) */}
      <div className="hidden md:block bg-white rounded-3xl border border-[#EAE0D7] shadow-[0_2px_14px_rgba(58,43,36,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF5EF] border-b border-[#EAE0D7] text-[#7A6457] font-semibold uppercase text-[11px] tracking-wider">
              <tr>
                <th className="py-4 px-5">ID Venta</th>
                <th className="py-4 px-4">Fecha y Hora</th>
                <th className="py-4 px-4">Método de Pago</th>
                <th className="py-4 px-4 text-center">Ítems / Un.</th>
                <th className="py-4 px-4 text-right">Total Cobrado</th>
                <th className="py-4 px-5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE6]">
              {ventas.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-12 text-center text-[#A38F82]">
                    No se registraron ventas coincidentes con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                ventas.map((v) => (
                  <tr key={v.id} className="hover:bg-[#FCF9F6] transition-colors">
                    <td className="py-4 px-5 font-mono font-bold text-[#8C6D58]">#{v.id}</td>
                    <td className="py-4 px-4 text-[#3A2B24] font-medium">
                      {new Date(v.fecha).toLocaleString('es-CO', {
                        year: 'numeric',
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6F1] border border-[#EAE0D7] text-[#3A2B24] text-xs font-semibold rounded-xl">
                        {getIconoMetodo(v.metodo_pago)}
                        {v.metodo_pago_display || v.metodo_pago}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center font-mono font-medium text-[#7A6457]">
                      {v.detalles ? v.detalles.length : 0} ({v.total_unidades ?? 0} un.)
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-bold text-[#3A2B24]">
                      ${parseFloat(v.total).toLocaleString('es-CO')}
                    </td>
                    <td className="py-4 px-5 text-center">
                      <div className="flex justify-center items-center gap-2">
                        <button
                          type="button"
                          onClick={() => verDetalles(v)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5ECE4] hover:bg-[#8C6D58] text-[#8C6D58] hover:text-white rounded-xl text-xs font-semibold transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Comprobante
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAnularVenta(v)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition"
                          title="Anular venta y restaurar stock"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE COMPROBANTE ESTILO BOUTIQUE (Portal) */}
      <ModalPortal
        open={Boolean(modalDetalle && ventaSeleccionada)}
        onClose={() => setModalDetalle(false)}
        maxWidth="max-w-md"
      >
        {ventaSeleccionada && (
          <>
            {/* Cabecera estilo recibo */}
            <div className="bg-gradient-to-r from-[#FAF6F1] to-[#F4EBE2] px-5 sm:px-6 py-4 sm:py-5 border-b border-dashed border-[#DFD1C4] flex justify-between items-start shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-[#A17E66] to-[#745643] text-white rounded-2xl shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#9A7A65]">
                    Punto Chic
                  </p>
                  <h3 className="font-serif font-bold text-lg text-[#3A2B24]">
                    Comprobante #{ventaSeleccionada.id}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalDetalle(false)}
                className="text-[#A38F82] hover:text-[#3A2B24] p-1.5 rounded-xl hover:bg-white/70 transition"
                aria-label="Cerrar comprobante"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido del Ticket */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="bg-[#FAF6F1] p-4 rounded-2xl border border-[#EAE0D7] flex justify-between gap-4 text-xs">
                <div>
                  <p className="text-[#9E8B7E] font-medium">Fecha y hora</p>
                  <p className="font-semibold text-[#3A2B24] mt-0.5">
                    {new Date(ventaSeleccionada.fecha).toLocaleString('es-CO')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[#9E8B7E] font-medium">Método de pago</p>
                  <p className="font-semibold text-[#8C6D58] mt-0.5">
                    {ventaSeleccionada.metodo_pago_display || ventaSeleccionada.metodo_pago}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] mb-2">
                  Detalle de Productos
                </h4>
                <div className="divide-y divide-dashed divide-[#E8DDD3] max-h-60 overflow-y-auto pr-1">
                  {ventaSeleccionada.detalles &&
                    ventaSeleccionada.detalles.map((d) => {
                      const colorSwatch = obtenerColorTono(d.tono_color);
                      return (
                        <div
                          key={d.id}
                          className="py-3 flex justify-between items-center gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#3A2B24] truncate">
                              {d.producto_nombre}
                              {d.producto_marca ? ` · ${d.producto_marca}` : ''}
                            </p>
                            {d.tono_color && (
                              <p className="text-[11px] text-[#8C6D58] inline-flex items-center gap-1 mt-0.5">
                                <span
                                  className="w-2 h-2 rounded-full border border-black/15"
                                  style={{ backgroundColor: colorSwatch }}
                                />
                                Tono: {d.tono_color}
                              </p>
                            )}
                            <p className="text-[11px] text-[#9E8B7E] font-mono mt-0.5">
                              {d.cantidad} × ${parseFloat(d.precio_unitario).toLocaleString('es-CO')}
                            </p>
                          </div>
                          <p className="font-mono font-bold text-[#3A2B24] shrink-0">
                            ${parseFloat(d.subtotal).toLocaleString('es-CO')}
                          </p>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Total final */}
              <div className="pt-4 border-t border-dashed border-[#DFD1C4] flex justify-between items-baseline">
                <span className="font-serif font-bold text-base text-[#3A2B24]">
                  Total Cobrado
                </span>
                <span className="font-mono font-bold text-2xl text-[#8C6D58]">
                  ${parseFloat(ventaSeleccionada.total).toLocaleString('es-CO')}
                </span>
              </div>
            </div>

            {/* Acciones del comprobante */}
            <div className="px-5 sm:px-6 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#FAF6F1] border-t border-[#EAE0D7] flex justify-between items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleAnularVenta(ventaSeleccionada)}
                className="px-3 py-2 text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Anular
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 bg-white hover:bg-[#F2E9E0] border border-[#EAE0D7] text-[#655043] text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir
                </button>
                <button
                  type="button"
                  onClick={() => setModalDetalle(false)}
                  className="px-4 py-2 bg-[#8C6D58] hover:bg-[#725542] text-white text-xs font-semibold rounded-xl transition"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </>
        )}
      </ModalPortal>
    </div>
  );
}
