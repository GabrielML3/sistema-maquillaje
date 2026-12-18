import React, { useState, useEffect, useCallback } from 'react';
import api, { extraerMensajeError } from '../api/axios';
import { obtenerColorTono } from '../utils/colorTono';
import ModalPortal from '../components/ModalPortal';
import Swal from 'sweetalert2';
import {
  Plus,
  Edit3,
  Trash2,
  Search,
  Tag,
  Layers,
  Sparkles,
  AlertCircle,
  X,
  Barcode,
  Check,
  RefreshCw,
  Package,
  Boxes,
  Wallet,
} from 'lucide-react';

export default function Inventario() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [soloBajoStock, setSoloBajoStock] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Modal de Producto
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoEditar, setProductoEditar] = useState(null);

  // Modal de Categorías
  const [modalCategorias, setModalCategorias] = useState(false);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [editandoCatId, setEditandoCatId] = useState(null);
  const [editandoCatNombre, setEditandoCatNombre] = useState('');

  // Formulario estado base
  const [form, setForm] = useState({
    nombre: '',
    marca: '',
    categoria: '',
    tono_color: '',
    precio_costo: '',
    precio_venta: '',
    stock: '',
    stock_minimo: 3,
    codigo_barras: '',
  });

  const toastAlert = useCallback((icon, title) => {
    Swal.fire({
      icon,
      title,
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      customClass: {
        popup: 'rounded-xl border border-[#E8DFD8]',
      },
    });
  }, []);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [resProd, resCat] = await Promise.all([
        api.get('productos/'),
        api.get('categorias/'),
      ]);
      setProductos(resProd.data);
      setCategorias(resCat.data);
    } catch (err) {
      console.error('Error al cargar inventario:', err);
      toastAlert('error', extraerMensajeError(err, 'Error al conectar con el servidor'));
    } finally {
      setCargando(false);
    }
  }, [toastAlert]);

  useEffect(() => {
    const id = setTimeout(() => {
      cargarDatos();
    }, 0);
    return () => clearTimeout(id);
  }, [cargarDatos]);

  const abrirModal = (producto = null) => {
    if (!producto && categorias.length === 0) {
      Swal.fire({
        icon: 'info',
        title: 'Primero crea una categoría',
        text: 'Para registrar un producto necesitas al menos una categoría disponible.',
        confirmButtonText: 'Crear categoría',
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      }).then((res) => {
        if (res.isConfirmed) {
          setModalCategorias(true);
        }
      });
      return;
    }

    if (producto) {
      setProductoEditar(producto);
      setForm({
        nombre: producto.nombre ?? '',
        marca: producto.marca ?? '',
        categoria: producto.categoria ?? (categorias[0]?.id || ''),
        tono_color: producto.tono_color ?? '',
        precio_costo: producto.precio_costo ?? '',
        precio_venta: producto.precio_venta ?? '',
        stock: producto.stock ?? 0,
        stock_minimo: producto.stock_minimo ?? 3,
        codigo_barras: producto.codigo_barras ?? '',
      });
    } else {
      setProductoEditar(null);
      setForm({
        nombre: '',
        marca: '',
        categoria: categorias[0]?.id || '',
        tono_color: '',
        precio_costo: '',
        precio_venta: '',
        stock: '',
        stock_minimo: 3,
        codigo_barras: '',
      });
    }
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setProductoEditar(null);
  };

  const handleGuardarProducto = async (e) => {
    e.preventDefault();
    if (guardando) return;

    const payload = {
      nombre: form.nombre.trim(),
      marca: form.marca.trim() || null,
      categoria: Number(form.categoria),
      tono_color: form.tono_color.trim() || null,
      precio_costo: form.precio_costo,
      precio_venta: form.precio_venta,
      stock: Number(form.stock),
      stock_minimo: form.stock_minimo === '' ? 3 : Number(form.stock_minimo),
      codigo_barras: form.codigo_barras.trim() || null,
    };

    setGuardando(true);
    try {
      if (productoEditar) {
        await api.put(`productos/${productoEditar.id}/`, payload);
        toastAlert('success', 'Producto actualizado correctamente');
      } else {
        await api.post('productos/', payload);
        toastAlert('success', 'Producto registrado correctamente');
      }
      cerrarModal();
      cargarDatos();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: extraerMensajeError(
          err,
          'Revisa que los campos obligatorios estén completos y los valores sean válidos.'
        ),
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = (id, nombre) => {
    Swal.fire({
      title: '¿Eliminar producto?',
      text: `Estás a punto de borrar "${nombre}". Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#8C6D58',
      cancelButtonColor: '#D32F2F',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      customClass: { popup: 'rounded-2xl' },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.delete(`productos/${id}/`);
          toastAlert('success', 'Producto eliminado');
          cargarDatos();
        } catch (err) {
          Swal.fire({
            icon: 'error',
            title: 'No se pudo eliminar',
            text: extraerMensajeError(
              err,
              'No se puede eliminar un producto asociado a ventas anteriores.'
            ),
            confirmButtonColor: '#8C6D58',
            customClass: { popup: 'rounded-2xl' },
          });
        }
      }
    });
  };

  // Gestión de Categorías
  const handleAgregarCategoria = async (e) => {
    e.preventDefault();
    const nombre = nuevaCategoria.trim();
    if (!nombre) return;
    try {
      await api.post('categorias/', { nombre });
      setNuevaCategoria('');
      toastAlert('success', 'Categoría creada');
      cargarDatos();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: extraerMensajeError(err, 'La categoría ya existe o no se pudo crear.'),
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
    }
  };

  const handleGuardarEdicionCategoria = async (id) => {
    const nombre = editandoCatNombre.trim();
    if (!nombre) return;
    try {
      await api.put(`categorias/${id}/`, { nombre });
      setEditandoCatId(null);
      setEditandoCatNombre('');
      toastAlert('success', 'Categoría actualizada');
      cargarDatos();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: extraerMensajeError(err, 'No se pudo actualizar la categoría.'),
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
    }
  };

  const handleEliminarCategoria = (cat) => {
    Swal.fire({
      title: '¿Eliminar categoría?',
      text: `Se eliminará la categoría "${cat.nombre}".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#8C6D58',
      cancelButtonColor: '#A39285',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      customClass: { popup: 'rounded-2xl' },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.delete(`categorias/${cat.id}/`);
          toastAlert('success', 'Categoría eliminada');
          if (String(categoriaFiltro) === String(cat.id)) {
            setCategoriaFiltro('');
          }
          cargarDatos();
        } catch (err) {
          Swal.fire({
            icon: 'error',
            title: 'No se pudo eliminar',
            text: extraerMensajeError(
              err,
              'No se puede eliminar una categoría con productos asociados.'
            ),
            confirmButtonColor: '#8C6D58',
            customClass: { popup: 'rounded-2xl' },
          });
        }
      }
    });
  };

  // KPIs de Inventario
  const totalUnidadesStock = productos.reduce((acc, p) => acc + (Number(p.stock) || 0), 0);
  const valorCostoInventario = productos.reduce(
    (acc, p) => acc + parseFloat(p.precio_costo) * (Number(p.stock) || 0),
    0
  );
  const valorVentaInventario = productos.reduce(
    (acc, p) => acc + parseFloat(p.precio_venta) * (Number(p.stock) || 0),
    0
  );
  const totalAlertasStock = productos.filter((p) => p.stock <= p.stock_minimo).length;

  // Filtrado de productos
  const productosFiltrados = productos.filter((p) => {
    const termino = busqueda.trim().toLowerCase();
    const coincideTexto =
      !termino ||
      p.nombre.toLowerCase().includes(termino) ||
      (p.marca && p.marca.toLowerCase().includes(termino)) ||
      (p.tono_color && p.tono_color.toLowerCase().includes(termino)) ||
      (p.codigo_barras && p.codigo_barras.toLowerCase().includes(termino));

    const coincideCategoria = categoriaFiltro
      ? String(p.categoria) === String(categoriaFiltro)
      : true;

    const coincideStock = soloBajoStock ? p.stock <= p.stock_minimo : true;

    return coincideTexto && coincideCategoria && coincideStock;
  });

  const margenEstimado =
    form.precio_venta !== '' && form.precio_costo !== ''
      ? parseFloat(form.precio_venta) - parseFloat(form.precio_costo)
      : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* KPIs de Inventario */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] truncate">
              Referencias
            </p>
            <h3 className="font-mono text-xl sm:text-2xl font-bold text-[#3A2B24] mt-0.5 sm:mt-1">
              {productos.length}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#9C887B] mt-0.5 truncate">
              {categorias.length} categorías
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-[#FAF6F1] text-[#8C6D58] rounded-xl sm:rounded-2xl border border-[#EAE0D7] shrink-0">
            <Package className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] truncate">
              Existencias
            </p>
            <h3 className="font-mono text-xl sm:text-2xl font-bold text-[#3A2B24] mt-0.5 sm:mt-1">
              {totalUnidadesStock}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#9C887B] mt-0.5 truncate">
              Unidades disp.
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-[#FAF6F1] text-[#8C6D58] rounded-xl sm:rounded-2xl border border-[#EAE0D7] shrink-0">
            <Boxes className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#9A7A65] truncate">
              Valor Costo
            </p>
            <h3 className="font-mono text-base sm:text-2xl font-bold text-[#3A2B24] mt-0.5 sm:mt-1 truncate">
              ${valorCostoInventario.toLocaleString('es-CO')}
            </h3>
            <p className="text-[11px] sm:text-xs text-emerald-700 font-medium mt-0.5 truncate">
              Venta: ${valorVentaInventario.toLocaleString('es-CO')}
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-emerald-50 text-emerald-700 rounded-xl sm:rounded-2xl border border-emerald-200/70 shrink-0">
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSoloBajoStock((prev) => !prev)}
          className={`text-left p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border transition-all flex items-start sm:items-center justify-between gap-2 ${
            soloBajoStock
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200/70 shadow-sm'
              : 'bg-white border-[#EAE0D7] shadow-[0_2px_12px_rgba(58,43,36,0.04)] hover:border-amber-300'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-800 truncate">
              Alertas Stock
            </p>
            <h3 className="font-mono text-xl sm:text-2xl font-bold text-amber-900 mt-0.5 sm:mt-1">
              {totalAlertasStock}
            </h3>
            <p className="text-[11px] sm:text-xs text-amber-700/80 mt-0.5 truncate">
              {soloBajoStock ? 'Solo alertas' : 'Toca p/ filtrar'}
            </p>
          </div>
          <div className="p-2 sm:p-3 bg-amber-100/80 text-amber-800 rounded-xl sm:rounded-2xl border border-amber-200 shrink-0">
            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </button>
      </div>

      {/* Barra Superior de Acciones y Filtros */}
      <div className="bg-white/95 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_14px_rgba(58,43,36,0.04)] flex flex-col xl:flex-row gap-3 justify-between items-stretch xl:items-center">
        <div className="flex flex-1 flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3 w-full">
          <div className="relative flex-1 min-w-0 sm:min-w-[230px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A38F82]" />
            <input
              type="text"
              placeholder="Buscar producto, marca, tono o código..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl text-sm text-[#3A2B24] placeholder:text-[#A89689] focus:outline-none focus:bg-white focus:border-[#8C6D58] focus:ring-2 focus:ring-[#8C6D58]/15 transition"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 sm:flex gap-2.5">
            <select
              className="w-full sm:w-auto px-3 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl text-sm text-[#3A2B24] focus:outline-none focus:bg-white focus:border-[#8C6D58]"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              <option value="">Todas las cat.</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setSoloBajoStock((prev) => !prev)}
              className={`px-3 py-2.5 rounded-2xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                soloBajoStock
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-[#FAF6F1] border-[#E8DDD3] text-[#6E5648] hover:bg-[#F1E8DF]'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Bajo ({totalAlertasStock})</span>
            </button>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex gap-2 sm:gap-2.5 w-full xl:w-auto shrink-0">
          <button
            type="button"
            onClick={cargarDatos}
            className="p-2.5 bg-[#FAF6F1] border border-[#E8DDD3] text-[#6E5648] hover:bg-[#F1E8DF] rounded-2xl transition shrink-0"
            title="Recargar inventario"
            aria-label="Recargar inventario"
          >
            <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setModalCategorias(true)}
            className="flex-1 lg:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 bg-[#F2E9E0] hover:bg-[#E7DACE] text-[#3A2B24] font-semibold text-xs sm:text-sm rounded-2xl transition whitespace-nowrap"
          >
            <Layers className="w-4 h-4 text-[#8C6D58] shrink-0" />
            Categorías
          </button>

          <button
            type="button"
            onClick={() => abrirModal()}
            className="flex-1 lg:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 bg-gradient-to-r from-[#8C6D58] to-[#725542] hover:from-[#7B5E4B] hover:to-[#604635] text-white font-semibold text-xs sm:text-sm rounded-2xl shadow-md shadow-[#8C6D58]/20 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Nuevo Producto
          </button>
        </div>
      </div>

      {/* Vista Tarjetas para Móvil / iPhone 16 */}
      <div className="md:hidden space-y-3">
        {productosFiltrados.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-[#EAE0D7] text-center text-sm text-[#A38F82]">
            No se encontraron productos registrados con los filtros actuales.
          </div>
        ) : (
          productosFiltrados.map((p) => {
            const agotado = p.stock === 0;
            const bajoStock = p.stock <= p.stock_minimo;
            const costo = parseFloat(p.precio_costo);
            const venta = parseFloat(p.precio_venta);
            const ganancia = venta - costo;
            const margenPct = costo > 0 ? Math.round((ganancia / costo) * 100) : null;
            const colorSwatch = obtenerColorTono(p.tono_color);

            return (
              <div
                key={p.id}
                className="bg-white p-4 rounded-2xl border border-[#EAE0D7] shadow-[0_2px_10px_rgba(58,43,36,0.03)] space-y-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <h4 className="font-serif font-bold text-base text-[#3A2B24] leading-snug">
                      {p.nombre}
                    </h4>
                    <p className="text-xs text-[#8E7A6D] mt-0.5 truncate">
                      {p.marca || 'Sin marca'}
                      {p.codigo_barras ? ` · ${p.codigo_barras}` : ''}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${
                      agotado
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : bajoStock
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                    }`}
                  >
                    {bajoStock && <AlertCircle className="w-3 h-3" />}
                    {agotado ? 'Agotado' : `${p.stock} un.`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF6F1] border border-[#EAE0D7] text-[#655043] text-[11px] font-medium rounded-xl">
                    <Tag className="w-3 h-3 text-[#8C6D58]" />
                    {p.categoria_nombre || 'Sin cat.'}
                  </span>
                  {p.tono_color && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6F1] text-[#3A2B24] text-[11px] font-semibold rounded-full border border-[#E5D9CE]">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: colorSwatch }}
                      />
                      {p.tono_color}
                    </span>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#F3ECE6] flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-3">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9A7A65] font-semibold">
                        Venta
                      </span>
                      <span className="font-mono font-bold text-base text-[#3A2B24]">
                        ${venta.toLocaleString('es-CO')}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9A7A65] font-semibold">
                        Costo
                      </span>
                      <span className="font-mono text-xs text-[#7A6457]">
                        ${costo.toLocaleString('es-CO')}
                        {margenPct !== null && (
                          <span
                            className={`ml-1 font-semibold ${
                              ganancia >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            ({ganancia >= 0 ? '+' : ''}
                            {margenPct}%)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => abrirModal(p)}
                      className="p-2.5 bg-[#FAF6F1] border border-[#EAE0D7] text-[#8C6D58] active:bg-[#F2E9E0] rounded-xl transition"
                      title="Editar"
                      aria-label={`Editar ${p.nombre}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEliminar(p.id, p.nombre)}
                      className="p-2.5 bg-rose-50/70 border border-rose-100 text-rose-600 active:bg-rose-100 rounded-xl transition"
                      title="Eliminar"
                      aria-label={`Eliminar ${p.nombre}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tabla de Productos (Tablet / Desktop) */}
      <div className="hidden md:block bg-white rounded-3xl border border-[#EAE0D7] shadow-[0_2px_14px_rgba(58,43,36,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF5EF] border-b border-[#EAE0D7] text-[#7A6457] font-semibold uppercase text-[11px] tracking-wider">
              <tr>
                <th className="py-4 px-5">Producto</th>
                <th className="py-4 px-4">Categoría</th>
                <th className="py-4 px-4">Tono / Color</th>
                <th className="py-4 px-4 text-right">P. Costo</th>
                <th className="py-4 px-4 text-right">P. Venta / Margen</th>
                <th className="py-4 px-4 text-center">Stock</th>
                <th className="py-4 px-5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE6]">
              {productosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-12 text-center text-[#A38F82]">
                    No se encontraron productos registrados con los filtros actuales.
                  </td>
                </tr>
              ) : (
                productosFiltrados.map((p) => {
                  const agotado = p.stock === 0;
                  const bajoStock = p.stock <= p.stock_minimo;
                  const costo = parseFloat(p.precio_costo);
                  const venta = parseFloat(p.precio_venta);
                  const ganancia = venta - costo;
                  const margenPct = costo > 0 ? Math.round((ganancia / costo) * 100) : null;
                  const colorSwatch = obtenerColorTono(p.tono_color);

                  return (
                    <tr key={p.id} className="hover:bg-[#FCF9F6] transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-semibold text-[#3A2B24]">{p.nombre}</div>
                        <div className="text-xs text-[#8E7A6D] flex items-center gap-2 mt-0.5">
                          <span>{p.marca || 'Sin marca'}</span>
                          {p.codigo_barras && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A69284] bg-[#FAF6F1] px-1.5 py-0.5 rounded-md">
                              <Barcode className="w-3 h-3" />
                              {p.codigo_barras}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6F1] border border-[#EAE0D7] text-[#655043] text-xs font-medium rounded-xl">
                          <Tag className="w-3 h-3 text-[#8C6D58]" />
                          {p.categoria_nombre || 'Sin cat.'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {p.tono_color ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6F1] text-[#3A2B24] text-xs font-semibold rounded-full border border-[#E5D9CE]">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: colorSwatch }}
                            />
                            {p.tono_color}
                          </span>
                        ) : (
                          <span className="text-xs text-[#B3A194]">—</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-[#7A6457]">
                        ${costo.toLocaleString('es-CO')}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="font-mono font-bold text-[#3A2B24]">
                          ${venta.toLocaleString('es-CO')}
                        </div>
                        {margenPct !== null && (
                          <div
                            className={`text-[11px] font-mono font-semibold ${
                              ganancia >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {ganancia >= 0 ? '+' : ''}
                            {margenPct}%
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                            agotado
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : bajoStock
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          }`}
                        >
                          {bajoStock && <AlertCircle className="w-3 h-3" />}
                          {agotado ? 'Agotado' : `${p.stock} un.`}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-center">
                        <div className="flex justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirModal(p)}
                            className="p-2 text-[#8C6D58] hover:bg-[#F2E9E0] rounded-xl transition"
                            title="Editar"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminar(p.id, p.nombre)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Crear / Editar Producto (Portal en body, siempre centrado/visible) */}
      <ModalPortal open={modalAbierto} onClose={cerrarModal} maxWidth="max-w-lg">
        <div className="bg-gradient-to-r from-[#FAF6F1] to-[#F5EDE5] px-5 sm:px-6 py-4 sm:py-5 border-b border-[#EAE0D7] flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-white rounded-xl border border-[#EAE0D7] text-[#8C6D58] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-[#3A2B24] truncate">
              {productoEditar ? 'Editar Producto' : 'Registrar Nuevo Producto'}
            </h3>
          </div>
          <button
            type="button"
            onClick={cerrarModal}
            className="text-[#A38F82] hover:text-[#3A2B24] p-1.5 rounded-xl hover:bg-white/70 transition shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleGuardarProducto} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Base de Maquillaje Fit Me"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">Marca</label>
                <input
                  type="text"
                  placeholder="Ej: Maybelline, Ruby Rose"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.marca}
                  onChange={(e) => setForm({ ...form, marca: e.target.value })}
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Categoría *
                </label>
                <select
                  required
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.categoria}
                  onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                >
                  <option value="" disabled>
                    Seleccionar...
                  </option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Tono / Color
                </label>
                <input
                  type="text"
                  placeholder="Ej: 220 Natural Beige"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.tono_color}
                  onChange={(e) => setForm({ ...form, tono_color: e.target.value })}
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Código de Barras
                </label>
                <input
                  type="text"
                  placeholder="Opcional (ej: 770123456)"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.codigo_barras}
                  onChange={(e) => setForm({ ...form, codigo_barras: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Precio Costo ($) *
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.precio_costo}
                  onChange={(e) => setForm({ ...form, precio_costo: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Precio Venta ($) *
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.precio_venta}
                  onChange={(e) => setForm({ ...form, precio_venta: e.target.value })}
                />
              </div>

              {margenEstimado !== null && !Number.isNaN(margenEstimado) && (
                <div className="col-span-2 flex justify-between items-center px-3.5 py-2.5 bg-[#FAF6F1] rounded-xl border border-[#EAE0D7] text-xs">
                  <span className="text-[#6E5648] font-medium">
                    Ganancia estimada por unidad:
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      margenEstimado >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    ${margenEstimado.toLocaleString('es-CO')}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  {productoEditar ? 'Stock Actual *' : 'Stock Inicial *'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  required
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6E5648] mb-1.5">
                  Stock Mínimo (Alerta)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder="3"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
                  value={form.stock_minimo}
                  onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#FAF6F1] flex justify-end gap-2.5 border-t border-[#EAE0D7] shrink-0">
            <button
              type="button"
              onClick={cerrarModal}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-white border border-[#EAE0D7] text-[#6E5648] text-sm font-semibold rounded-xl hover:bg-[#F5EDE5] transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-gradient-to-r from-[#8C6D58] to-[#725542] hover:from-[#7B5E4B] hover:to-[#604635] text-white text-sm font-semibold rounded-xl shadow-md shadow-[#8C6D58]/20 transition disabled:opacity-50"
            >
              {guardando
                ? 'Guardando...'
                : productoEditar
                ? 'Actualizar'
                : 'Guardar Producto'}
            </button>
          </div>
        </form>
      </ModalPortal>

      {/* Modal de Gestión de Categorías */}
      <ModalPortal
        open={modalCategorias}
        onClose={() => {
          setModalCategorias(false);
          setEditandoCatId(null);
        }}
        maxWidth="max-w-md"
      >
        <div className="bg-gradient-to-r from-[#FAF6F1] to-[#F5EDE5] px-5 sm:px-6 py-4 sm:py-5 border-b border-[#EAE0D7] flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white rounded-xl border border-[#EAE0D7] text-[#8C6D58]">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-[#3A2B24]">
              Gestionar Categorías
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setModalCategorias(false);
              setEditandoCatId(null);
            }}
            className="text-[#A38F82] hover:text-[#3A2B24] p-1.5 rounded-xl hover:bg-white/70 transition"
            aria-label="Cerrar modal de categorías"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <form onSubmit={handleAgregarCategoria} className="flex gap-2">
            <input
              type="text"
              placeholder="Nueva categoría (Ej: Labiales...)"
              className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#8C6D58] transition"
              value={nuevaCategoria}
              onChange={(e) => setNuevaCategoria(e.target.value)}
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#8C6D58] hover:bg-[#725542] text-white text-sm font-semibold rounded-xl transition flex items-center gap-1 shadow-xs shrink-0"
            >
              <Plus className="w-4 h-4" />
              Crear
            </button>
          </form>

          <div className="divide-y divide-[#F3ECE6] max-h-64 overflow-y-auto pr-1">
            {categorias.length === 0 ? (
              <p className="text-center text-xs text-[#A38F82] py-6">
                No hay categorías registradas aún.
              </p>
            ) : (
              categorias.map((cat) => (
                <div
                  key={cat.id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  {editandoCatId === cat.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#FAF6F1] border border-[#8C6D58] rounded-lg text-sm focus:outline-none"
                        value={editandoCatNombre}
                        onChange={(e) => setEditandoCatNombre(e.target.value)}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleGuardarEdicionCategoria(cat.id)}
                        className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                        title="Guardar nombre"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditandoCatId(null)}
                        className="p-1.5 text-[#A38F82] hover:bg-[#FAF6F1] rounded-lg transition"
                        title="Cancelar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-sm text-[#3A2B24] truncate">
                          {cat.nombre}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 bg-[#FAF6F1] border border-[#EAE0D7] text-[#8C6D58] rounded-full font-mono shrink-0">
                          {cat.productos_count ?? 0} prod.
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditandoCatId(cat.id);
                            setEditandoCatNombre(cat.nombre);
                          }}
                          className="p-2 text-[#8C6D58] hover:bg-[#F2E9E0] rounded-lg transition"
                          title="Renombrar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarCategoria(cat)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#FAF6F1] border-t border-[#EAE0D7] flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              setModalCategorias(false);
              setEditandoCatId(null);
            }}
            className="w-full sm:w-auto px-5 py-2.5 bg-[#8C6D58] hover:bg-[#725542] text-white text-sm font-semibold rounded-xl transition"
          >
            Listo
          </button>
        </div>
      </ModalPortal>
    </div>
  );
}
