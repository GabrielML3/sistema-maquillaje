import React from 'react';

export default function Navbar({ vistaActual, setVistaActual }) {
  return (
    <nav className="bg-pink-700 text-white p-4 shadow-md flex justify-between items-center">
      <h1 className="text-xl font-bold">Control Maquillaje</h1>
      <div className="flex gap-4">
        <button
          onClick={() => setVistaActual('ventas')}
          className={`px-3 py-1 rounded font-medium ${
            vistaActual === 'ventas' ? 'bg-pink-900' : 'hover:bg-pink-600'
          }`}
        >
          Punto de Venta
        </button>
        <button
          onClick={() => setVistaActual('inventario')}
          className={`px-3 py-1 rounded font-medium ${
            vistaActual === 'inventario' ? 'bg-pink-900' : 'hover:bg-pink-600'
          }`}
        >
          Inventario
        </button>
        <button
          onClick={() => setVistaActual('reportes')}
          className={`px-3 py-1 rounded font-medium ${
            vistaActual === 'reportes' ? 'bg-pink-900' : 'hover:bg-pink-600'
          }`}
        >
          Reportes y Excel
        </button>
      </div>
    </nav>
  );
}