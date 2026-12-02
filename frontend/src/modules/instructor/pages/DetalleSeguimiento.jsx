// src/modules/instructor/pages/DetalleSeguimiento.jsx
// Detalle de una reunión de seguimiento con opciones de editar y eliminar.
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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

const Campo = ({ label, children }) => (
  <div style={{ marginBottom: '14px' }}>
    <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>{label}</div>
    <div style={{ fontSize: '15px', color: '#1f2937', marginTop: '3px' }}>{children}</div>
  </div>
);

const DetalleSeguimiento = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [reunion, setReunion] = useState(null);
  const [proceso, setProceso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cargar = async () => {
    try {
      setLoading(true);
      setError(null);
      const r = await seguimientoService.getReunionById(id);
      setReunion(r);
      const p = await procesoService.getProcesoById(r.proceso_id).catch(() => null);
      setProceso(p);
    } catch (err) {
      setError(err.message || 'No se pudo cargar la reunión');
    } finally {
      setLoading(false);
    }
  };

  const handleEditar = async () => {
    const actualizada = await editarReunion(reunion);
    if (actualizada) setReunion(actualizada);
  };

  const handleEliminar = async () => {
    if (await eliminarReunion(reunion)) navigate('/instructor/seguimientos');
  };

  const volver = (
    <button
      onClick={() => navigate('/instructor/seguimientos')}
      style={{ background: 'transparent', border: 'none', color: '#3ca203', cursor: 'pointer', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 500 }}
    >
      <i className="fas fa-arrow-left" /> Volver a reuniones
    </button>
  );

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '32px', color: '#3ca203' }} />
      </div>
    );
  }

  if (error || !reunion) {
    return (
      <div style={{ width: '100%', padding: '20px 0' }}>
        {volver}
        <p style={{ color: '#dc2626' }}>{error || 'Reunión no encontrada'}</p>
      </div>
    );
  }

  const est = estadoReunion(reunion);

  return (
    <div style={{ width: '100%', padding: '20px 0' }}>
      <Breadcrumb />
      {volver}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
            {NOMBRE_MOMENTO[reunion.momento] || reunion.momento}
          </h2>
          <span style={{ display: 'inline-block', marginTop: '8px', background: `${est.color}20`, color: est.color, padding: '3px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
            {est.texto}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={handleEditar} style={{ background: '#0ea5e9', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
            <i className="fas fa-edit" /> Editar
          </button>
          <button onClick={handleEliminar} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
            <i className="fas fa-trash" /> Eliminar
          </button>
        </div>
      </div>

      <div style={{ marginTop: '20px', background: 'white', borderRadius: '12px', padding: '30px', border: '1px solid #e5e7eb', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px 30px' }}>
        <Campo label="Aprendiz">{proceso?.aprendiz_nombre || `Proceso #${reunion.proceso_id}`}</Campo>
        <Campo label="Documento">{proceso?.aprendiz_documento || '—'}</Campo>
        <Campo label="Ficha">{proceso?.ficha_numero || '—'}</Campo>
        <Campo label="Empresa">{proceso?.empresa_nombre || '—'}</Campo>
        <Campo label="Fecha programada">{formatearFechaHora(reunion.fecha_programada)}</Campo>
        <Campo label="Fecha realizada">{formatearFechaHora(reunion.fecha_realizada)}</Campo>
        <Campo label="Evidencia (F023)">
          {reunion.archivo_f023_url ? (
            <a href={reunion.archivo_f023_url} target="_blank" rel="noopener noreferrer" style={{ color: '#0369a1' }}>
              Abrir enlace <i className="fas fa-external-link-alt" />
            </a>
          ) : reunion.evidencia_archivo_id ? (
            `Archivo #${reunion.evidencia_archivo_id}`
          ) : (
            'Sin evidencia'
          )}
        </Campo>
        <Campo label="Última actualización">{formatearFechaHora(reunion.updated_at)}</Campo>
        <div style={{ gridColumn: '1 / -1' }}>
          <Campo label="Observaciones">
            <span style={{ whiteSpace: 'pre-wrap' }}>{reunion.observaciones || 'Sin observaciones'}</span>
          </Campo>
        </div>
      </div>
    </div>
  );
};

export default DetalleSeguimiento;
