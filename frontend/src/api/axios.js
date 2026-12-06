import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extraerMensajeError(err, fallback = 'Ocurrió un error inesperado.') {
  const data = err?.response?.data;
  if (!data) {
    if (err?.code === 'ERR_NETWORK') {
      return 'No se pudo conectar con el servidor backend. Verifica que Django esté ejecutándose.';
    }
    return fallback;
  }
  if (typeof data === 'string') return data;
  if (data.error) return data.error;
  if (data.detail) return data.detail;

  const mensajes = [];
  for (const [campo, valor] of Object.entries(data)) {
    const texto = Array.isArray(valor) ? valor.join(' ') : String(valor);
    mensajes.push(campo === 'non_field_errors' ? texto : `${campo}: ${texto}`);
  }
  return mensajes.length > 0 ? mensajes.join(' | ') : fallback;
}

export default api;
