import React, { useState, useEffect, useCallback, useRef } from 'react';
import api, { extraerMensajeError } from '../api/axios';
import { obtenerColorTono } from '../utils/colorTono';
import Swal from 'sweetalert2';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  Sparkles,
  X,
  CheckCircle2,
  Calculator,
  RefreshCw,
  Barcode,
} from 'lucide-react';

const BILLETES_RAPIDOS = [10000, 20000, 50000, 100000];

export default function Ventas() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSel, setCategoriaSel] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [montoEfectivo, setMontoEfectivo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const bolsaRef = useRef(null);

  const irABolsa = () => {
    bolsaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
      console.error('Error al cargar productos:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error de conexión',
        text: extraerMensajeError(err, 'No se pudo cargar el catálogo de productos.'),
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      cargarDatos();
    }, 0);
    return () => clearTimeout(id);
  }, [cargarDatos]);

  // Agregar producto al carrito
  const agregarAlCarrito = (producto) => {
    if (producto.stock < 1) {
      Swal.fire({
        icon: 'warning',
        title: 'Producto Agotado',
        text: `El producto "${producto.nombre}" no cuenta con unidades disponibles en inventario.`,
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
      return;
    }

    const existe = carrito.find((item) => item.producto_id === producto.id);

    if (existe) {
      if (existe.cantidad + 1 > producto.stock) {
        Swal.fire({
          icon: 'info',
          title: 'Límite de Stock',
          text: `No puedes agregar más de ${producto.stock} unidades de este producto.`,
          confirmButtonColor: '#8C6D58',
          customClass: { popup: 'rounded-2xl' },
        });
        return;
      }

      setCarrito(
        carrito.map((item) =>
          item.producto_id === producto.id
            ? { ...item, cantidad: item.cantidad + 1, stock_maximo: producto.stock }
            : item
        )
      );
    } else {
      setCarrito([
        ...carrito,
        {
          producto_id: producto.id,
          nombre: producto.nombre,
          marca: producto.marca,
          tono_color: producto.tono_color,
          precio: parseFloat(producto.precio_venta),
          cantidad: 1,
          stock_maximo: producto.stock,
        },
      ]);
    }
  };

  // Soporte rápido para lector de código de barras (Enter)
  const handleBusquedaKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return;

    const coincidenciaExacta = productos.find(
      (p) => p.codigo_barras && p.codigo_barras.toLowerCase() === termino
    );
    if (coincidenciaExacta) {
      agregarAlCarrito(coincidenciaExacta);
      setBusqueda('');
    }
  };

  // Cambiar cantidad (+ / -)
  const cambiarCantidad = (producto_id, delta) => {
    setCarrito(
      carrito
        .map((item) => {
          if (item.producto_id === producto_id) {
            const nuevaCantidad = item.cantidad + delta;

            if (nuevaCantidad > item.stock_maximo) {
              Swal.fire({
                icon: 'info',
                title: 'Límite alcanzado',
                text: `Solo hay ${item.stock_maximo} unidades disponibles.`,
                confirmButtonColor: '#8C6D58',
                customClass: { popup: 'rounded-2xl' },
              });
              return item;
            }

            return nuevaCantidad > 0 ? { ...item, cantidad: nuevaCantidad } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const eliminarDelCarrito = (producto_id) => {
    setCarrito(carrito.filter((item) => item.producto_id !== producto_id));
  };

  const vaciarCarrito = () => {
    if (carrito.length === 0) return;
    Swal.fire({
      title: '¿Vaciar carrito?',
      text: 'Se eliminarán todos los productos seleccionados.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#8C6D58',
      cancelButtonColor: '#A39285',
      confirmButtonText: 'Sí, vaciar',
      cancelButtonText: 'Cancelar',
      customClass: { popup: 'rounded-2xl' },
    }).then((res) => {
      if (res.isConfirmed) {
        setCarrito([]);
        setMontoEfectivo('');
      }
    });
  };

  const cambiarMetodoPago = (nuevoMetodo) => {
    setMetodoPago(nuevoMetodo);
    if (nuevoMetodo !== 'EFECTIVO') {
      setMontoEfectivo('');
    }
  };

  // Cálculos totales
  const totalPagar = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const totalUnidades = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const montoRecibidoNum = montoEfectivo !== '' ? parseFloat(montoEfectivo) : null;
  const cambioEfectivo =
    metodoPago === 'EFECTIVO' && montoRecibidoNum !== null && !Number.isNaN(montoRecibidoNum)
      ? montoRecibidoNum - totalPagar
      : 0;

  const cantidadEnCarrito = (productoId) => {
    const found = carrito.find((item) => item.producto_id === productoId);
    return found ? found.cantidad : 0;
  };

  // Confirmar y Registrar la Venta
  const handleCompletarVenta = () => {
    if (carrito.length === 0 || procesando) return;

    if (
      metodoPago === 'EFECTIVO' &&
      montoRecibidoNum !== null &&
      (Number.isNaN(montoRecibidoNum) || montoRecibidoNum < totalPagar)
    ) {
      Swal.fire({
        icon: 'error',
        title: 'Monto insuficiente',
        text: 'El dinero recibido en efectivo es menor al total de la venta.',
        confirmButtonColor: '#8C6D58',
        customClass: { popup: 'rounded-2xl' },
      });
      return;
    }

    const metodoFormateado =
      metodoPago === 'EFECTIVO'
        ? 'Efectivo'
        : metodoPago === 'TRANSFERENCIA'
        ? 'Nequi / Daviplata / Transferencia'
        : 'Tarjeta Débito / Crédito';

    Swal.fire({
      title: 'Confirmar Transacción',
      html: `
        <div class="text-left space-y-2 text-sm bg-[#FAF7F2] p-4 rounded-xl border border-[#E8DFD8] my-2">
          <p><strong class="text-[#3A2B24]">Productos:</strong> ${carrito.length} (${totalUnidades} ${totalUnidades === 1 ? 'unidad' : 'unidades'})</p>
          <p><strong class="text-[#3A2B24]">Método de Pago:</strong> ${metodoFormateado}</p>
          <p class="text-base text-[#8C6D58] font-bold border-t border-[#E8DFD8] pt-2 mt-2">
            Total a Cobrar: $${totalPagar.toLocaleString('es-CO')}
          </p>
          ${
            metodoPago === 'EFECTIVO' && montoRecibidoNum !== null
              ? `<p class="text-xs text-gray-600">Entregado: $${montoRecibidoNum.toLocaleString('es-CO')} | <strong>Vuelto: $${cambioEfectivo.toLocaleString('es-CO')}</strong></p>`
              : ''
          }
        </div>
      `,
      icon: 'info',
      showCancelButton: true,
      confirmButtonColor: '#8C6D58',
      cancelButtonColor: '#A39285',
      confirmButtonText: 'Sí, Registrar Venta',
      cancelButtonText: 'Revisar Carrito',
      customClass: { popup: 'rounded-2xl' },
    }).then(async (result) => {
      if (result.isConfirmed) {
        setProcesando(true);
        try {
          const payload = {
            items: carrito.map((i) => ({
              producto_id: i.producto_id,
              cantidad: i.cantidad,
            })),
            metodo_pago: metodoPago,
          };

          const res = await api.post('ventas/', payload);
          const totalConfirmado = parseFloat(res.data.total ?? totalPagar);
          const cambioConfirmado =
            metodoPago === 'EFECTIVO' && montoRecibidoNum !== null
              ? montoRecibidoNum - totalConfirmado
              : 0;

          Swal.fire({
            icon: 'success',
            title: '¡Venta Realizada con Éxito!',
            html: `
              <p class="text-sm text-gray-600 mb-2">Comprobante de Venta <strong>#${res.data.id}</strong></p>
              <div class="bg-[#FAF7F2] p-3 rounded-xl border border-[#E8DFD8] font-mono text-sm font-bold text-[#8C6D58]">
                Total Cobrado: $${totalConfirmado.toLocaleString('es-CO')}
                ${
                  metodoPago === 'EFECTIVO' && cambioConfirmado > 0
                    ? `<br/><span class="text-xs text-emerald-700">Cambio a Entregar: $${cambioConfirmado.toLocaleString('es-CO')}</span>`
                    : ''
                }
              </div>
            `,
            confirmButtonColor: '#8C6D58',
            customClass: { popup: 'rounded-2xl' },
          });

          setCarrito([]);
          setMontoEfectivo('');
          cargarDatos();
        } catch (err) {
          Swal.fire({
            icon: 'error',
            title: 'Error al procesar la venta',
            text: extraerMensajeError(err, 'Ocurrió un error inesperado.'),
            confirmButtonColor: '#8C6D58',
            customClass: { popup: 'rounded-2xl' },
          });
          cargarDatos();
        } finally {
          setProcesando(false);
        }
      }
    });
  };

  // Filtrar productos
  const productosFiltrados = productos.filter((p) => {
    const termino = busqueda.trim().toLowerCase();
    const coincideTexto =
      !termino ||
      p.nombre.toLowerCase().includes(termino) ||
      (p.marca && p.marca.toLowerCase().includes(termino)) ||
      (p.tono_color && p.tono_color.toLowerCase().includes(termino)) ||
      (p.codigo_barras && p.codigo_barras.toLowerCase().includes(termino));

    const coincideCategoria = categoriaSel ? String(p.categoria) === String(categoriaSel) : true;

    return coincideTexto && coincideCategoria;
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* SECCIÓN IZQUIERDA: CATÁLOGO DE PRODUCTOS */}
      <div className="xl:col-span-8 space-y-4 sm:space-y-5">
        {/* Barra de Búsqueda y Pestañas de Categoría */}
        <div className="bg-white/95 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EAE0D7] shadow-[0_2px_14px_rgba(58,43,36,0.04)] space-y-3 sm:space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-[#A38F82]" />
              <input
                type="text"
                placeholder="Buscar cosmético, tono o código..."
                className="w-full pl-10 sm:pl-11 pr-9 py-2.5 sm:py-3 bg-[#FAF6F1] border border-[#E8DDD3] rounded-2xl text-sm text-[#3A2B24] placeholder:text-[#A89689] focus:outline-none focus:bg-white focus:border-[#8C6D58] focus:ring-2 focus:ring-[#8C6D58]/15 transition"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={handleBusquedaKeyDown}
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A38F82] hover:text-[#3A2B24] p-1 rounded-full hover:bg-[#EFE6DD] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={cargarDatos}
              className="px-3.5 sm:px-4 bg-[#FAF6F1] border border-[#E8DDD3] text-[#6E5648] hover:bg-[#F2E9E0] rounded-2xl transition flex items-center justify-center shrink-0"
              title="Actualizar catálogo"
              aria-label="Actualizar catálogo"
            >
              <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Categorías en formato Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setCategoriaSel('')}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                categoriaSel === ''
                  ? 'bg-[#8C6D58] text-white shadow-sm shadow-[#8C6D58]/25'
                  : 'bg-[#FAF6F1] border border-[#EAE0D7] text-[#6E5648] hover:bg-[#F1E8DF]'
              }`}
            >
              Todos ({productos.length})
            </button>
            {categorias.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setCategoriaSel(c.id)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  String(categoriaSel) === String(c.id)
                    ? 'bg-[#8C6D58] text-white shadow-sm shadow-[#8C6D58]/25'
                    : 'bg-[#FAF6F1] border border-[#EAE0D7] text-[#6E5648] hover:bg-[#F1E8DF]'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        </div>

        {/* Grilla de Tarjetas de Productos (2 columnas en iPhone 16, 3 en tablet/desktop) */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4 xl:max-h-[calc(100vh-275px)] xl:overflow-y-auto xl:pr-1 pb-2">
          {productosFiltrados.length === 0 ? (
            <div className="col-span-full bg-white p-14 rounded-3xl border border-[#EAE0D7] text-center text-[#A38F82]">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-[#FAF6F1] border border-[#EAE0D7] flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-[#C4AE9D]" />
              </div>
              <p className="font-serif font-semibold text-base text-[#4A3B32]">
                No se encontraron cosméticos coincidentes
              </p>
              <p className="text-xs text-[#9C887B] mt-1">
                Prueba ajustando el texto de búsqueda o cambiando de categoría.
              </p>
            </div>
          ) : (
            productosFiltrados.map((p) => {
              const sinStock = p.stock < 1;
              const enCarrito = cantidadEnCarrito(p.id);
              const colorSwatch = obtenerColorTono(p.tono_color);

              return (
                <div
                  key={p.id}
                  onClick={() => !sinStock && agregarAlCarrito(p)}
                  className={`group bg-white p-3 sm:p-4.5 rounded-2xl sm:rounded-3xl border transition-all duration-200 relative flex flex-col justify-between overflow-hidden active:scale-[0.99] ${
                    sinStock
                      ? 'opacity-60 cursor-not-allowed bg-[#FAF8F6] border-[#EAE0D7]'
                      : enCarrito > 0
                      ? 'cursor-pointer border-[#8C6D58] ring-2 ring-[#8C6D58]/15 shadow-md hover:-translate-y-0.5'
                      : 'cursor-pointer border-[#EAE0D7] shadow-[0_2px_10px_rgba(58,43,36,0.03)] hover:border-[#C7B09F] hover:shadow-lg hover:shadow-[#3A2B24]/5 hover:-translate-y-0.5'
                  }`}
                >
                  {/* Barra superior decorativa con tono cosmético */}
                  <div
                    className="absolute top-0 inset-x-0 h-1 opacity-80"
                    style={{
                      backgroundColor: sinStock
                        ? '#E5DCD5'
                        : colorSwatch || '#C9AE9B',
                    }}
                  />

                  <div className="pt-1">
                    {/* Marca y Badges */}
                    <div className="flex justify-between items-start gap-1.5 mb-1.5 sm:mb-2.5">
                      <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.12em] font-bold text-[#9A7A65] truncate">
                        {p.marca || p.categoria_nombre || 'Cosmético'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {enCarrito > 0 && (
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#8C6D58] text-white shadow-xs font-mono"
                            title={`${enCarrito} en bolsa`}
                          >
                            ×{enCarrito}
                          </span>
                        )}
                        <span
                          className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border ${
                            sinStock
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : p.stock <= p.stock_minimo
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          }`}
                        >
                          {sinStock ? 'Agot.' : `${p.stock} un.`}
                        </span>
                      </div>
                    </div>

                    {/* Nombre del producto */}
                    <h4 className="font-serif font-bold text-sm sm:text-base text-[#3A2B24] line-clamp-2 leading-snug mb-2">
                      {p.nombre}
                    </h4>

                    {/* Swatch Tono / Color + Código */}
                    <div className="flex flex-wrap items-center gap-1 mb-2.5">
                      {p.tono_color && (
                        <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-medium bg-[#FAF6F1] text-[#5C483C] px-2 py-0.5 sm:py-1 rounded-full border border-[#EAE0D7] max-w-full truncate">
                          <span
                            className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: colorSwatch }}
                          />
                          <span className="truncate">{p.tono_color}</span>
                        </span>
                      )}
                      {p.codigo_barras && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-[#9E8B7E] px-2 py-0.5 rounded-full bg-[#FAF8F6]">
                          <Barcode className="w-3 h-3" />
                          {p.codigo_barras}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Precio y Botón de Agregar */}
                  <div className="pt-2.5 border-t border-[#F3ECE6] flex justify-between items-center mt-1 gap-1.5">
                    <div className="min-w-0">
                      <span className="hidden sm:block text-[10px] uppercase tracking-wider text-[#A69284] font-semibold">
                        Precio
                      </span>
                      <span className="font-mono font-bold text-sm sm:text-lg text-[#3A2B24] truncate block">
                        ${parseFloat(p.precio_venta).toLocaleString('es-CO')}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={sinStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!sinStock) agregarAlCarrito(p);
                      }}
                      className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl transition-all shrink-0 ${
                        sinStock
                          ? 'bg-gray-100 text-gray-400'
                          : 'bg-[#F5ECE4] text-[#8C6D58] group-hover:bg-[#8C6D58] group-hover:text-white group-hover:shadow-md group-hover:shadow-[#8C6D58]/25'
                      }`}
                      aria-label={`Agregar ${p.nombre}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SECCIÓN DERECHA: CARRITO Y PANEL DE COBRO */}
      <div
        ref={bolsaRef}
        className="xl:col-span-4 scroll-mt-20 bg-white rounded-3xl border border-[#EAE0D7] shadow-[0_8px_30px_rgba(58,43,36,0.06)] flex flex-col justify-between xl:h-[calc(100vh-128px)] xl:sticky xl:top-24 overflow-hidden"
      >
        {/* Cabecera del Carrito */}
        <div className="px-5 py-4 border-b border-[#EAE0D7] flex justify-between items-center bg-gradient-to-r from-[#FAF6F1] to-[#F6EFE8]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white rounded-xl border border-[#EAE0D7] text-[#8C6D58] shadow-xs">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-[#3A2B24] leading-tight">
                Bolsa de Venta
              </h3>
              <p className="text-[11px] text-[#8E7A6D]">
                {totalUnidades === 0
                  ? 'Sin productos seleccionados'
                  : `${carrito.length} ${carrito.length === 1 ? 'ref.' : 'refs.'} · ${totalUnidades} un.`}
              </p>
            </div>
          </div>
          {carrito.length > 0 && (
            <button
              type="button"
              onClick={vaciarCarrito}
              className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-xl flex items-center gap-1 font-semibold transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Vaciar
            </button>
          )}
        </div>

        {/* Lista de Ítems en el Carrito */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[180px]">
          {carrito.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#A38F82]">
              <div className="p-5 bg-[#FAF6F1] rounded-3xl border border-dashed border-[#DFD2C7] mb-3.5">
                <ShoppingBag className="w-8 h-8 text-[#C5B1A1]" />
              </div>
              <p className="font-serif font-semibold text-base text-[#3A2B24]">
                Tu bolsa está vacía
              </p>
              <p className="text-xs text-[#9C887B] mt-1 max-w-[210px]">
                Toca cualquier producto del catálogo o escanea su código para empezar el cobro.
              </p>
            </div>
          ) : (
            carrito.map((item) => {
              const colorSwatch = obtenerColorTono(item.tono_color);
              return (
                <div
                  key={item.producto_id}
                  className="p-3 rounded-2xl bg-[#FCF9F6] border border-[#EFE6DD] flex justify-between items-center gap-3 hover:border-[#DFD2C7] transition"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-xs text-[#3A2B24] truncate">{item.nombre}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {colorSwatch && (
                        <span
                          className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: colorSwatch }}
                        />
                      )}
                      <p className="text-[11px] text-[#8E7A6D] truncate">
                        {item.tono_color || item.marca || 'Cosmético'} · $
                        {item.precio.toLocaleString('es-CO')}
                      </p>
                    </div>
                    <p className="font-mono text-xs font-bold text-[#3A2B24] mt-1">
                      ${(item.cantidad * item.precio).toLocaleString('es-CO')}
                    </p>
                  </div>

                  {/* Controles de Cantidad */}
                  <div className="flex items-center gap-1 bg-white border border-[#E8DDD3] rounded-xl p-1 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.producto_id, -1)}
                      className="p-1 text-[#6E5648] hover:bg-[#F5ECE4] rounded-lg transition"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-bold text-xs w-5 text-center font-mono text-[#3A2B24]">
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.producto_id, 1)}
                      className="p-1 text-[#6E5648] hover:bg-[#F5ECE4] rounded-lg transition"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => eliminarDelCarrito(item.producto_id)}
                    className="text-[#C4B2A4] hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition"
                    title="Quitar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Pie del Carrito: Métodos de Pago, Efectivo y Total */}
        <div className="p-5 border-t border-[#EAE0D7] bg-gradient-to-b from-[#FAF6F1] to-[#F5EDE5] space-y-4">
          {/* Métodos de Pago */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8A7568] mb-2">
              Método de Pago
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'EFECTIVO', label: 'Efectivo', icon: Banknote },
                { id: 'TRANSFERENCIA', label: 'Transfer.', icon: Smartphone },
                { id: 'TARJETA', label: 'Tarjeta', icon: CreditCard },
              ].map((m) => {
                const Icon = m.icon;
                const activo = metodoPago === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => cambiarMetodoPago(m.id)}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl border text-xs font-semibold transition-all ${
                      activo
                        ? 'bg-[#8C6D58] text-white border-[#8C6D58] shadow-md shadow-[#8C6D58]/20'
                        : 'bg-white border-[#EAE0D7] text-[#655043] hover:bg-[#F6EFE8]'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calculadora de Cambio en Efectivo con Botones Rápidos */}
          {metodoPago === 'EFECTIVO' && carrito.length > 0 && (
            <div className="bg-white p-3.5 rounded-2xl border border-[#EAE0D7] space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#655043] font-semibold flex items-center gap-1.5 whitespace-nowrap">
                  <Calculator className="w-3.5 h-3.5 text-[#8C6D58] shrink-0" />
                  Recibido ($):
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  className="w-28 px-2.5 py-1.5 bg-[#FAF6F1] border border-[#E8DDD3] rounded-xl text-right font-mono text-sm font-bold text-[#3A2B24] focus:outline-none focus:bg-white focus:border-[#8C6D58]"
                  value={montoEfectivo}
                  onChange={(e) => setMontoEfectivo(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-5 gap-1">
                <button
                  type="button"
                  onClick={() => setMontoEfectivo(String(totalPagar))}
                  className="py-1 rounded-lg bg-[#F5ECE4] hover:bg-[#EADBD0] text-[#725542] text-[10px] font-semibold transition text-center"
                >
                  Exacto
                </button>
                {BILLETES_RAPIDOS.map((billete) => (
                  <button
                    key={billete}
                    type="button"
                    onClick={() => setMontoEfectivo(String(billete))}
                    className="py-1 rounded-lg bg-[#FAF6F1] hover:bg-[#EFE6DD] border border-[#EAE0D7] text-[#655043] font-mono text-[10px] font-semibold transition text-center"
                  >
                    ${billete / 1000}k
                  </button>
                ))}
              </div>

              {montoEfectivo !== '' && (
                <div className="flex justify-between items-center text-xs pt-2 border-t border-[#F3ECE6]">
                  <span className="text-[#6E5648] font-medium">Cambio / Vuelto:</span>
                  <span
                    className={`font-mono font-bold text-sm ${
                      cambioEfectivo >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    ${cambioEfectivo.toLocaleString('es-CO')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Total Acumulado */}
          <div className="flex justify-between items-baseline pt-1">
            <span className="text-sm font-semibold text-[#6E5648]">Total a Pagar</span>
            <span className="font-mono font-bold text-2xl text-[#3A2B24] tracking-tight">
              ${totalPagar.toLocaleString('es-CO')}
            </span>
          </div>

          {/* Botón de Procesar Pago */}
          <button
            type="button"
            onClick={handleCompletarVenta}
            disabled={carrito.length === 0 || procesando}
            className="w-full py-3.5 bg-gradient-to-r from-[#8C6D58] to-[#725542] hover:from-[#7B5E4B] hover:to-[#604635] text-white font-bold text-sm rounded-2xl shadow-lg shadow-[#8C6D58]/25 transition-all duration-200 disabled:opacity-45 disabled:shadow-none disabled:cursor-not-allowed flex justify-center items-center gap-2 active:scale-[0.99]"
          >
            <CheckCircle2 className="w-5 h-5" />
            {procesando ? 'Registrando Venta...' : 'Completar Venta'}
          </button>
        </div>
      </div>

      {/* Acceso rápido flotante a la Bolsa en móvil / iPhone 16 */}
      {carrito.length > 0 && (
        <button
          type="button"
          onClick={irABolsa}
          className="xl:hidden fixed left-3.5 right-3.5 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] lg:bottom-5 z-30 flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-[#8C6D58] to-[#725542] text-white shadow-xl shadow-[#3A2B24]/25 active:scale-[0.99] transition"
        >
          <span className="flex items-center gap-2.5 text-xs font-semibold">
            <span className="p-1.5 rounded-xl bg-white/15">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <span>
              Ver Bolsa · {totalUnidades} {totalUnidades === 1 ? 'un.' : 'un.'}
            </span>
          </span>
          <span className="font-mono font-bold text-sm">
            ${totalPagar.toLocaleString('es-CO')} →
          </span>
        </button>
      )}
    </div>
  );
}
