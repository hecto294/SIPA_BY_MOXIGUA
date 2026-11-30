// src/modules/coordinador/pages/AprendicesFicha.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fichaService } from '@/core/services/fichaService';

const AprendicesFicha = () => {
  const { idFicha } = useParams();
  const navigate = useNavigate();

  const [aprendices, setAprendices] = useState([]);
  const [ficha, setFicha] = useState(null);
  const [programa, setPrograma] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState('activos'); // activos | desactivados | todos
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idFicha]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError(null);

      const fichaData = await fichaService.getFichaById(idFicha);
      setFicha(fichaData);

      if (fichaData?.programa_id) {
        const programaData = await fichaService
          .getProgramaById(fichaData.programa_id)
          .catch(() => null);
        setPrograma(programaData);
      }

      const aprendicesData = await fichaService.getAprendicesByFicha(idFicha, {
        incluir_inactivos: true,
      });
      setAprendices(Array.isArray(aprendicesData) ? aprendicesData : []);
    } catch (err) {
      console.error('Error al cargar:', err);
      setError(err.message || 'Error al cargar los aprendices');
    } finally {
      setLoading(false);
    }
  };

  const termino = busqueda.trim().toLowerCase();
  const aprendicesFiltrados = aprendices.filter((ap) => {
    if (filtroEstado === 'activos' && ap.desactivado) return false;
    if (filtroEstado === 'desactivados' && !ap.desactivado) return false;
    if (!termino) return true;
    return [ap.nombre, ap.correo, ap.documento_identidad]
      .some((v) => String(v || '').toLowerCase().includes(termino));
  });
  const totalDesactivados = aprendices.filter((ap) => ap.desactivado).length;

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '32px', color: '#3ca203' }}></i>
        <p style={{ marginTop: '15px' }}>Cargando aprendices...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <i className="fas fa-exclamation-circle" style={{ fontSize: '40px', color: '#dc2626' }}></i>
        <h3 style={{ color: '#dc2626', marginTop: '15px' }}>Error</h3>
        <p style={{ color: '#6b7280' }}>{error}</p>
        <button
          onClick={() => navigate('/coordinador/fichas-parametrizacion')}
          style={{
            background: '#3ca203',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '6px',
            cursor: 'pointer',
            marginTop: '15px',
          }}
        >
          <i className="fas fa-arrow-left" /> Volver
        </button>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', padding: '20px 0' }}>
      <button
        onClick={() => navigate('/coordinador/fichas-parametrizacion')}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#3ca203',
          cursor: 'pointer',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '14px',
        }}
      >
        <i className="fas fa-arrow-left" /> Volver a Fichas
      </button>

      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 5px 0' }}>
          <i className="fas fa-users" style={{ color: '#3ca203', marginRight: '10px' }} />
          Aprendices de la Ficha {ficha?.numero_ficha || idFicha}
        </h2>
        <p style={{ color: '#6b7280', margin: 0 }}>
          {programa?.nombre || 'Programa'} · {aprendices.length - totalDesactivados} activo(s) ·{' '}
          {totalDesactivados} desactivado(s)
          {ficha && ficha.is_active === false && (
            <strong style={{ color: '#dc2626', marginLeft: '8px' }}>(Ficha inactiva)</strong>
          )}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px' }}>
        {[
          { key: 'activos', label: 'Activos' },
          { key: 'desactivados', label: `Desactivados (${totalDesactivados})` },
          { key: 'todos', label: 'Todos' },
        ].map((op) => (
          <button
            key={op.key}
            onClick={() => setFiltroEstado(op.key)}
            style={{
              background: filtroEstado === op.key ? '#3ca203' : 'white',
              color: filtroEstado === op.key ? 'white' : '#374151',
              border: '1px solid #d1d5db',
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            {op.label}
          </button>
        ))}
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, correo o documento..."
          style={{ flex: 1, minWidth: '220px', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '8px' }}
        />
      </div>

      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '25px',
          border: '1px solid #e5e7eb',
        }}
      >
        {aprendicesFiltrados.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <i className="fas fa-info-circle" style={{ fontSize: '32px', color: '#9ca3af' }}></i>
            <h3 style={{ color: '#6b7280', margin: '10px 0 5px 0' }}>No hay aprendices para mostrar</h3>
            <p style={{ color: '#9ca3af', margin: 0 }}>
              No se encontraron aprendices con el filtro o la búsqueda seleccionados.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr
                  style={{
                    borderBottom: '2px solid #e5e7eb',
                    textAlign: 'left',
                    color: '#6b7280',
                    fontSize: '12px',
                    textTransform: 'uppercase',
                  }}
                >
                  <th style={{ padding: '12px 10px' }}>#</th>
                  <th style={{ padding: '12px 10px' }}>Aprendiz</th>
                  <th style={{ padding: '12px 10px' }}>Correo</th>
                  <th style={{ padding: '12px 10px' }}>Documento</th>
                  <th style={{ padding: '12px 10px' }}>Teléfono</th>
                  <th style={{ padding: '12px 10px' }}>Empresa</th>
                  <th style={{ padding: '12px 10px' }}>ARL</th>
                  <th style={{ padding: '12px 10px' }}>Estado</th>
                  <th style={{ padding: '12px 10px', textAlign: 'center' }}>Proceso</th>
                </tr>
              </thead>
              <tbody>
                {aprendicesFiltrados.map((ap, index) => (
                  <tr key={ap.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 10px', color: '#6b7280' }}>{index + 1}</td>
                    <td style={{ padding: '12px 10px', fontWeight: '500' }}>
                      {ap.nombre || 'N/A'}
                    </td>
                    <td style={{ padding: '12px 10px', color: '#6b7280' }}>
                      {ap.correo || 'N/A'}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      {ap.tipo_documento
                        ? `${ap.tipo_documento} ${ap.documento_identidad || ''}`.trim()
                        : ap.documento_identidad || 'N/A'}
                    </td>
                    <td style={{ padding: '12px 10px' }}>{ap.telefono || 'N/A'}</td>
                    <td style={{ padding: '12px 10px' }}>{ap.empresa || 'N/A'}</td>
                    <td style={{ padding: '12px 10px' }}>{ap.arl || 'N/A'}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span
                        style={{
                          background: ap.estado === 'ACTIVO' ? '#d1fae5' : '#fee2e2',
                          color: ap.estado === 'ACTIVO' ? '#047857' : '#dc2626',
                          padding: '4px 10px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                        }}
                      >
                        {ap.estado || 'ACTIVO'}
                      </span>
                      {ap.desactivado && (
                        <span
                          style={{
                            marginLeft: '6px',
                            background: '#f3f4f6',
                            color: '#6b7280',
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                          }}
                        >
                          DESACTIVADO
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center' }}>
                      <button
                        onClick={() => navigate(`/coordinador/proceso/${ap.id}`)}
                        title="Checklist, avance y medidas formativas"
                        style={{ background: '#e0f2fe', color: '#0369a1', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}
                      >
                        <i className="fas fa-clipboard-check" /> Gestionar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AprendicesFicha;