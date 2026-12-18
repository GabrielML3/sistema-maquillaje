import React, { useState } from 'react';
import api, { extraerMensajeError, setAuthSession } from '../api/axios';
import {
  Sparkles,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ShoppingBag,
  Package,
  FileSpreadsheet,
} from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarClave, setMostrarClave] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const usuarioLimpio = username.trim();
    if (!usuarioLimpio || !password) {
      setError('Por favor ingresa tu usuario y contraseña.');
      return;
    }

    setCargando(true);
    try {
      const response = await api.post('auth/login/', {
        username: usuarioLimpio,
        password,
      });

      const { access, refresh, user } = response.data;
      setAuthSession({ access, refresh, user });
      onLoginSuccess(user);
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo iniciar sesión. Verifica tus credenciales.'));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FBF8F4] bg-[radial-gradient(ellipse_at_top_right,_rgba(232,208,195,0.38),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(218,189,170,0.24),_transparent_55%)] text-[#3A2B24] font-sans flex items-center justify-center px-4 py-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8">
      <div className="w-full max-w-[920px] rounded-3xl bg-white/90 backdrop-blur-md border border-[#EAE0D7] shadow-[0_24px_60px_rgba(58,43,36,0.09)] overflow-hidden grid lg:grid-cols-12 animate-fade-up">
        {/* Panel Editorial Izquierdo (Desktop) */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-9 bg-gradient-to-br from-[#FAF3EC] via-[#F4E7DB] to-[#EBDBCC] border-r border-[#E8DCD1] overflow-hidden">
          {/* Detalles decorativos suaves */}
          <div className="pointer-events-none absolute -top-16 -right-16 w-52 h-52 rounded-full bg-[#D9B8A3]/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-[#C7A188]/20 blur-2xl" />

          {/* Identidad de Marca */}
          <div className="relative z-10 flex items-center gap-3.5">
            <div className="p-2.5 bg-gradient-to-br from-[#A17E66] to-[#745643] text-white rounded-2xl shadow-md shadow-[#8C6D58]/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-[#3A2B24] leading-tight tracking-tight">
                Punto Chic
              </h1>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7A65] font-semibold mt-0.5">
                Atelier · POS
              </p>
            </div>
          </div>

          {/* Mensaje y Destacados */}
          <div className="relative z-10 my-8 space-y-6">
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A7A65] bg-white/70 border border-[#E6D7CA] px-3 py-1 rounded-full mb-3.5">
                Sistema Boutique
              </span>
              <h2 className="font-serif text-3xl font-bold text-[#3A2B24] leading-snug tracking-tight">
                Elegancia y control en cada venta.
              </h2>
              <p className="text-sm text-[#7B6457] mt-2.5 leading-relaxed">
                Administra tu catálogo de cosméticos, tonos, caja diaria y reportes financieros desde un solo espacio.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-white/70 border border-[#E8DCD1]/90 shadow-2xs">
                <span className="p-2 rounded-xl bg-[#F6ECE3] text-[#8C6D58]">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#3A2B24]">Punto de Venta ágil</p>
                  <p className="text-[11px] text-[#8E7A6D]">Cobro rápido y control de caja</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-white/70 border border-[#E8DCD1]/90 shadow-2xs">
                <span className="p-2 rounded-xl bg-[#F6ECE3] text-[#8C6D58]">
                  <Package className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#3A2B24]">Catálogo y Tonos</p>
                  <p className="text-[11px] text-[#8E7A6D]">Alertas de stock y códigos de barras</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-white/70 border border-[#E8DCD1]/90 shadow-2xs">
                <span className="p-2 rounded-xl bg-[#F6ECE3] text-[#8C6D58]">
                  <FileSpreadsheet className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#3A2B24]">Reportes en Excel</p>
                  <p className="text-[11px] text-[#8E7A6D]">Ingresos, ganancias y exportación</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-[11px] text-[#9B8577]">
            Punto Chic · Control de Maquillaje
          </div>
        </div>

        {/* Panel Derecho: Formulario de Login */}
        <div className="lg:col-span-7 p-7 sm:p-10 xl:p-12 flex flex-col justify-center bg-white/80">
          {/* Header de marca visible en móvil/tablet */}
          <div className="flex lg:hidden items-center gap-3 mb-7 pb-5 border-b border-[#EFE6DD]">
            <div className="p-2.5 bg-gradient-to-br from-[#A17E66] to-[#745643] text-white rounded-2xl shadow-md shadow-[#8C6D58]/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-[#3A2B24] leading-tight">
                Punto Chic
              </h1>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#9A7A65] font-semibold">
                Atelier · POS
              </p>
            </div>
          </div>

          <div className="mb-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7A65] mb-1.5">
              Acceso Privado
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3A2B24] tracking-tight">
              Bienvenida de nuevo
            </h2>
            <p className="text-sm text-[#8A7568] mt-1.5">
              Inicia sesión para acceder a tu punto de venta e inventario.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-rose-50/95 border border-rose-200/80 text-rose-700 text-sm animate-fade-up"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6E5648] mb-2"
              >
                Usuario
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center text-[#9A7A65]">
                  <User className="w-4 h-4" />
                </span>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="username"
                  autoFocus
                  disabled={cargando}
                  placeholder="Ingresa tu usuario"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[#FBF8F4] border border-[#E6DAD0] text-sm text-[#3A2B24] placeholder:text-[#B5A295] focus:bg-white focus:border-[#8C6D58] focus:outline-none focus:ring-4 focus:ring-[#8C6D58]/10 transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6E5648] mb-2"
              >
                Contraseña
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center text-[#9A7A65]">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  id="login-password"
                  type={mostrarClave ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="current-password"
                  disabled={cargando}
                  placeholder="Ingresa tu contraseña"
                  className="w-full pl-11 pr-12 py-3.5 rounded-2xl bg-[#FBF8F4] border border-[#E6DAD0] text-sm text-[#3A2B24] placeholder:text-[#B5A295] focus:bg-white focus:border-[#8C6D58] focus:outline-none focus:ring-4 focus:ring-[#8C6D58]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setMostrarClave((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9A7A65] hover:text-[#6E5648] transition"
                  aria-label={mostrarClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  tabIndex={-1}
                >
                  {mostrarClave ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full mt-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#8C6D58] to-[#7B5E4B] hover:from-[#7B5E4B] hover:to-[#6A4F3E] active:scale-[0.99] text-white font-semibold text-sm shadow-md shadow-[#8C6D58]/25 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-65 disabled:cursor-not-allowed"
            >
              {cargando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verificando acceso...</span>
                </>
              ) : (
                <>
                  <span>Ingresar al Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-[#EFE6DD] flex items-center justify-center gap-2 text-xs text-[#9A7A65]">
            <ShieldCheck className="w-4 h-4 text-[#8C6D58]" />
            <span>Sesión protegida con autenticación JWT</span>
          </div>
        </div>
      </div>
    </div>
  );
}
