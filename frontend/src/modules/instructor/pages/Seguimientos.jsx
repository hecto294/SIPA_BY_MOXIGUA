// src/modules/instructor/pages/Seguimientos.jsx
// Listado de reuniones de seguimiento del instructor: ver detalle, editar y eliminar.
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Breadcrumb from '../../shared/components/Breadcrumb';
import { seguimientoService } from '@/core/services/seguimientoService';
import { procesoService } from '@/core/services/procesoService';
import {
  NOMBRE_MOMENTO,
  formatearFechaHora,
  estadoReunion,
  editarReunion,
  eliminarReunion,
} from '../utils/reuniones';

const Seguimientos = () => {
  const navigate = useNavigate();
  const [reuniones, setReuniones] = useState([]);
  const [procesos, setProcesos] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroMomento, setFiltroMomento] = useState('');

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    try {
      setLoading(true);
      setError(null);
      const [lista, procs] = await Promise.all([
        seguimientoService.getReuniones({ limit: 200 }),
        procesoService.getProcesos({ limit: 200 }).catch(() => []),
      ]);
      const mapa = {};
      (Array.isArray(procs) ? procs : []).forEach((p) => {
        mapa[p.id] = p;
      });
      setProcesos(mapa);
      setReuniones(
        (Array.isArray(lista) ? lista : []).sort(
          (a, b) => new Date(b.fecha_programada) - new Date(a.fecha_programada)
        )
      );
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las reuniones');
    } finally {
      setLoading(false);
    }
  };

  const filtradas = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    return reuniones.filter((r) => {
      if (filtroMomento && r.momento !== filtroMomento) return false;
      if (!t) return true;
      const p = procesos[r.proceso_id];
      return [p?.aprendiz_nombre, p?.aprendiz_documento, p?.ficha_numero, r.observaciones]
        .some((v) => String(v || '').toLowerCase().includes(t));
    });
  }, [reuniones, procesos, busqueda, filtroMomento]);

  const handleEditar = async (r) => {
    const actualizada = await editarReunion(r);
    if (actualizada) setReuniones((prev) => prev.map((x) => (x.id === r.id ? actualizada : x)));
  };

  const handleEliminar = async (r) => {
    if (await eliminarReunion(r)) setReuniones((prev) => prev.filter((x) => x.id !== r.id));
  };

  const btn = (bg, color) => ({
    background: bg, color, border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 600,
  });

  return (
    <div style={{ width: '100%', padding: '20px 0' }}>
      <Breadcrumb />
      <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 5px' }}>
        <i className="fas fa-handshake" style={{ color: '#3ca203', marginRight: '10px' }} />
        Reuniones de seguimiento
      </h2>
      <p style={{ color: '#6b7280', marginTop: 0 }}>Consulta, edita o elimina las reuniones de tus aprendices.</p>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', margin: '15px 0' }}>
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por aprendiz, documento, ficha u observación..."
          style={{ flex: 1, minWidth: '240px', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '8px' }}
        />
        <select
          value={filtroMomento}
          onChange={(e) => setFiltroMomento(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '8px' }}
        >
          <option value="">Todos los momentos</option>
          {Object.entries(NOMBRE_MOMENTO).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '1px solid #e5e7eb' }}>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#6b7280' }}>
            <i className="fas fa-spinner fa-spin" /> Cargando reuniones...
          </p>
        ) : error ? (
          <div style={{ textAlign: 'center', color: '#dc2626' }}>
            <p>{error}</p>
            <button onClick={cargar} style={btn('#3ca203', 'white')}>Reintentar</button>
          </div>
        ) : filtradas.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#9ca3af', padding: '30px' }}>No hay reuniones para mostrar.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left', color: '#6b7280', fontSize: '12px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px' }}>Aprendiz</th>
                  <th style={{ padding: '10px' }}>Ficha</th>
                  <th style={{ padding: '10px' }}>Momento</th>
                  <th style={{ padding: '10px' }}>Programada</th>
                  <th style={{ padding: '10px' }}>Estado</th>
                  <th style={{ padding: '10px', textAlign: 'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((r) => {
                  const p = procesos[r.proceso_id];
                  const est = estadoReunion(r);
                  return (
                    <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '10px', fontWeight: 500 }}>{p?.aprendiz_nombre || `Proceso #${r.proceso_id}`}</td>
                      <td style={{ padding: '10px' }}>{p?.ficha_numero || '—'}</td>
                      <td style={{ padding: '10px' }}>{NOMBRE_MOMENTO[r.momento] || r.momento}</td>
                      <td style={{ padding: '10px' }}>{formatearFechaHora(r.fecha_programada)}</td>
                      <td style={{ padding: '10px' }}>
                        <span style={{ background: `${est.color}20`, color: est.color, padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                          {est.texto}
                        </span>
                      </td>
                      <td style={{ padding: '10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button onClick={() => navigate(`/instructor/seguimiento/${r.id}`)} style={{ ...btn('#f0fdf4', '#3ca203'), marginRight: '6px' }} title="Ver detalle">
                          <i className="fas fa-eye" /> Ver
                        </button>
                        <button onClick={() => handleEditar(r)} style={{ ...btn('#e0f2fe', '#0369a1'), marginRight: '6px' }} title="Editar">
                          <i className="fas fa-edit" /> Editar
                        </button>
                        <button onClick={() => handleEliminar(r)} style={btn('#fee2e2', '#dc2626')} title="Eliminar">
                          <i className="fas fa-trash" /> Eliminar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Seguimientos;
