import React, { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import api, {
  AUTH_LOGOUT_EVENT,
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setAuthSession,
} from './api/axios';
import Layout from './components/Layout';
import Login from './pages/Login';
import Ventas from './pages/Ventas';
import Inventario from './pages/Inventario';
import Reportes from './pages/Reportes';
import { Sparkles } from 'lucide-react';

export default function App() {
  const [vistaActual, setVistaActual] = useState('ventas');
  const [usuario, setUsuario] = useState(() => getStoredUser());
  const [verificandoSesion, setVerificandoSesion] = useState(() =>
    Boolean(getAccessToken() || getRefreshToken())
  );

  useEffect(() => {
    let activo = true;

    const verificarSesion = async () => {
      if (!getAccessToken() && !getRefreshToken()) {
        setUsuario(null);
        setVerificandoSesion(false);
        return;
      }

      try {
        const res = await api.get('auth/me/');
        if (!activo) return;
        setUsuario(res.data);
        setAuthSession({ user: res.data });
      } catch {
        if (!activo) return;
        clearAuthSession();
        setUsuario(null);
      } finally {
        if (activo) setVerificandoSesion(false);
      }
    };

    verificarSesion();

    const handleForceLogout = () => {
      clearAuthSession();
      setUsuario(null);
      Swal.fire({
        icon: 'info',
        title: 'Sesión expirada',
        text: 'Por seguridad, inicia sesión nuevamente.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3200,
        customClass: { popup: 'rounded-xl border border-[#E8DFD8]' },
      });
    };

    window.addEventListener(AUTH_LOGOUT_EVENT, handleForceLogout);
    return () => {
      activo = false;
      window.removeEventListener(AUTH_LOGOUT_EVENT, handleForceLogout);
    };
  }, []);

  const handleLoginSuccess = useCallback((userData) => {
    setUsuario(userData);
    setVistaActual('ventas');
    Swal.fire({
      icon: 'success',
      title: `¡Bienvenida, ${userData?.nombre || userData?.username}!`,
      text: 'Sesión iniciada correctamente.',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 2600,
      customClass: { popup: 'rounded-xl border border-[#E8DFD8]' },
    });
  }, []);

  const handleLogout = useCallback(async () => {
    const result = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: 'Tendrás que ingresar tus credenciales nuevamente para acceder al sistema.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar sesión',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#8C6D58',
      cancelButtonColor: '#B5A295',
      customClass: { popup: 'rounded-2xl' },
    });

    if (result.isConfirmed) {
      clearAuthSession();
      setUsuario(null);
      setVistaActual('ventas');
    }
  }, []);

  if (verificandoSesion) {
    return (
      <div className="min-h-screen bg-[#FBF8F4] bg-[radial-gradient(ellipse_at_top_right,_rgba(232,208,195,0.32),_transparent_55%)] flex flex-col items-center justify-center gap-4 text-[#3A2B24] font-sans">
        <div className="p-3.5 bg-gradient-to-br from-[#A17E66] to-[#745643] text-white rounded-2xl shadow-md shadow-[#8C6D58]/25 animate-pulse">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="text-center">
          <p className="font-serif text-xl font-bold tracking-tight">Punto Chic</p>
          <p className="text-xs text-[#9A7A65] mt-1">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <Layout
      vistaActual={vistaActual}
      setVistaActual={setVistaActual}
      usuario={usuario}
      onLogout={handleLogout}
    >
      {vistaActual === 'ventas' && <Ventas />}
      {vistaActual === 'inventario' && <Inventario />}
      {vistaActual === 'reportes' && <Reportes />}
    </Layout>
  );
}
