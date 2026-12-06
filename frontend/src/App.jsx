import React, { useState } from 'react';
import Layout from './components/Layout';
import Ventas from './pages/Ventas';
import Inventario from './pages/Inventario';
import Reportes from './pages/Reportes';

export default function App() {
  const [vistaActual, setVistaActual] = useState('ventas');

  return (
    <Layout vistaActual={vistaActual} setVistaActual={setVistaActual}>
      {vistaActual === 'ventas' && <Ventas />}
      {vistaActual === 'inventario' && <Inventario />}
      {vistaActual === 'reportes' && <Reportes />}
    </Layout>
  );
}