// src/modules/instructor/pages/BitacorasPorBimestre.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
import Breadcrumb from '../../shared/components/Breadcrumb';
import { apiClient } from '@/core/api/client';

const BitacorasPorBimestre = () => {
  const navigate = useNavigate();
  const { aprendizId, bimestre } = useParams();
  const location = useLocation();

  const aprendizReal = location.state?.aprendiz;
  const fichaReal = location.state?.ficha;

  const [aprendiz, setAprendiz] = useState(aprendizReal || null);
  const [ficha, setFicha] = useState(fichaReal || null);
  const [loading, setLoading] = useState(!aprendizReal);

  // Si no vino por state, cargar del backend
  useEffect(() => {
    if (aprendizReal) return;

    const cargar = async () => {
      try {
        const stored = localStorage.getItem('user');
        const instructor = stored ? JSON.parse(stored) : null;
        const data = await apiClient.get('/instructor/bitacoras/' + instructor.id);

        let encontrado = null;
        let fichaEncontrada = null;
        for (const f of data) {
          const ap = f.aprendices.find(a => a.id === parseInt(aprendizId));
          if (ap) {
            encontrado = ap;
            fichaEncontrada = f;
            break;
          }
        }
        setAprendiz(encontrado);
        setFicha(fichaEncontrada);
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [aprendizId, aprendizReal]);

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '32px', color: '#3ca203' }}></i>
        <p>Cargando...</p>
      </div>
    );
  }

  if (!aprendiz) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <h3>Aprendiz no encontrado</h3>
        <button onClick={() => navigate('/instructor/bitacora')} style={{ background: '#3ca203', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', marginTop: '15px' }}>
          Volver
        </button>
      </div>
    );
  }

  const bitacorasData = aprendiz.bitacoras || {};
  const bitacoras = bitacorasData[bimestre] || [];

  const getBimestreNombre = (bim) => {
    const nombres = { bimestre1: '1er Bimestre', bimestre2: '2do Bimestre', bimestre3: '3er Bimestre', bimestre4: '4to Bimestre' };
    return nombres[bim] || bim;
  };

  const bimestreNombre = getBimestreNombre(bimestre);

  const goBack = () => {
    navigate('/instructor/bitacora', {
      state: { restoreFicha: ficha, restoreAprendiz: aprendiz }
    });
  };

  const getObservacion = (b) => b.observaciones || b.observacion || null;

  const handleVer = async (bitacora) => {
    const observacion = getObservacion(bitacora);

    let archivos = [];
    try {
      const resultado = await apiClient.get('/instructor/bitacora/' + bitacora.id + '/archivos');
      archivos = Array.isArray(resultado) ? resultado : [];
    } catch (e) {
      console.warn('Error cargando archivos:', e);
      archivos = [];
    }

    const archivosHtml = archivos.length > 0
      ? `
        <div style="margin-top: 15px; padding-top: 12px; border-top: 1px solid #e5e7eb;">
          <p style="font-weight: 600; font-size: 13px; color: #1f2937; margin-bottom: 6px;">
            <i class="fas fa-paperclip" style="color: #3ca203; margin-right: 6px;"></i>
            Archivos adjuntos (${archivos.length})
          </p>
          ${archivos.map((a) => `
            <div style="background: #f8fafc; padding: 6px 10px; border-radius: 4px; border: 1px solid #e5e7eb; margin-bottom: 4px; font-size: 13px; display: flex; align-items: center; justify-content: space-between;">
              <span><i class="fas fa-file-pdf" style="color: #dc2626; margin-right: 6px;"></i>${a.nombre}</span>
              <a href="http://localhost:8000${a.ruta}" target="_blank" style="color: #0ea5e9; font-size: 11px; text-decoration: none;">
                <i class="fas fa-eye"></i> Ver
              </a>
            </div>
          `).join('')}
        </div>
      `
      : '<p style="color:#9ca3af; font-style: italic; font-size: 12px; margin-top: 12px;"><i class="fas fa-paperclip"></i> Sin archivos adjuntos</p>';

    Swal.fire({
      title: '📋 ' + (bitacora.descripcion || bitacora.titulo || 'Bitácora'),
      html: `
        <div style="text-align: left; padding: 10px 0;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #e5e7eb;">
            <p style="margin: 0; font-size: 14px; color: #6b7280;">
              <i class="fas fa-user" style="color: #3ca203; margin-right: 6px;"></i>
              <strong>Aprendiz:</strong> ${aprendiz.nombre}
            </p>
            <span style="background: #e6f7ed; color: #047857; padding: 4px 12px; border-radius: 15px; font-size: 12px; font-weight: 500;">
              <i class="fas fa-check-circle"></i> Seguimiento
            </span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
            <div>
              <p style="margin: 0; font-size: 13px; color: #6b7280;"><strong>Fecha:</strong></p>
              <p style="margin: 4px 0 0 0; font-size: 14px; color: #1f2937;">${bitacora.fecha || bitacora.periodo_reportado || '--'}</p>
            </div>
            <div>
              <p style="margin: 0; font-size: 13px; color: #6b7280;"><strong>Instructor:</strong></p>
              <p style="margin: 4px 0 0 0; font-size: 14px; color: #1f2937;">${bitacora.instructor || 'Carlos Ramirez'}</p>
            </div>
          </div>
          ${bitacora.aprendizObservacion ? `
            <div style="margin-bottom: 12px;">
              <p style="margin: 0; font-size: 13px; color: #6b7280;"><strong>Bitácora del Aprendiz:</strong></p>
              <div style="background: #e8f5e9; padding: 10px 14px; border-radius: 8px; margin-top: 4px; border-left: 3px solid #43a047;">
                <p style="margin: 0; font-size: 14px; color: #1f2937;">${bitacora.aprendizObservacion}</p>
              </div>
            </div>
          ` : ''}
          ${observacion ? `
            <div style="margin-bottom: 12px;">
              <p style="margin: 0; font-size: 13px; color: #6b7280;"><strong>Observación del Instructor:</strong></p>
              <div style="background: #fefce8; padding: 10px 14px; border-radius: 8px; margin-top: 4px; border-left: 3px solid #f59e0b;">
                <p style="margin: 0; font-size: 14px; color: #1f2937;">${observacion}</p>
              </div>
            </div>
          ` : ''}
          ${archivosHtml}
        </div>
      `,
      icon: 'info',
      confirmButtonText: '✅ Aceptar',
      confirmButtonColor: '#3ca203',
      width: '550px'
    });
  };

  const actualizarBitacoraLocal = (id, cambios) => {
    setAprendiz((actual) => {
      if (!actual) return actual;
      const actualizadas = { ...(actual.bitacoras || {}) };
      actualizadas[bimestre] = (actualizadas[bimestre] || []).map((item) =>
        String(item.id) === String(id) ? { ...item, ...cambios } : item
      );
      return { ...actual, bitacoras: actualizadas };
    });
  };

  const handleRevision = async (bitacora, estado) => {
    const esAprobacion = estado === 'APROBADA';
    const { value: observacion, isConfirmed } = await Swal.fire({
      title: esAprobacion ? 'Aprobar bitácora' : 'Devolver con observaciones',
      html: `<p style="text-align:left;color:#64748b">Aprendiz: <strong>${aprendiz.nombre}</strong></p>
        <textarea id="obsText" class="swal2-textarea" placeholder="${esAprobacion ? 'Observación opcional para el aprendiz...' : 'Explica qué debe corregir el aprendiz...'}">${bitacora.observaciones || ''}</textarea>`,
      showCancelButton: true,
      confirmButtonText: esAprobacion ? 'Sí, aprobar' : 'Guardar y devolver',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: esAprobacion ? '#15803d' : '#d97706',
      preConfirm: () => {
        const texto = document.getElementById('obsText').value.trim();
        if (!esAprobacion && !texto) {
          Swal.showValidationMessage('Escribe una observación para devolver la bitácora.');
          return false;
        }
        return texto;
      }
    });
    if (!isConfirmed) return;

    try {
      const resultado = await apiClient.patch(`/bitacoras/${bitacora.id}/observacion`, {
        observacion, estado
      });
      actualizarBitacoraLocal(bitacora.id, {
        estado: resultado.estado,
        observaciones: resultado.instructor_retroalimentacion,
        fecha_revision: resultado.fecha_revision
      });
      await Swal.fire({ icon: 'success', title: esAprobacion ? 'Bitácora aprobada' : 'Bitácora devuelta', text: resultado.message, confirmButtonColor: '#3ca203' });
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'No se pudo guardar', text: error.message || 'Verifica la conexión e inténtalo de nuevo.' });
    }
  };

  const handleObservacion = (bitacora) => handleRevision(bitacora, 'CON_OBSERVACIONES');


  return (
    <div className="bitacora-container">
      <Breadcrumb />
      <div className="bitacora-header">
        <div className="header-left">
          <button className="btn-back" onClick={goBack}>
            <i className="fas fa-arrow-left"></i> Volver a bitácoras
          </button>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '20px', border: '1px solid #e5e7eb' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#3ca20320', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3ca203', fontSize: '20px', fontWeight: 'bold' }}>
            {aprendiz.nombre.split(' ').map(n => n[0]).join('').substring(0, 2)}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 'bold' }}>{bimestreNombre} - {aprendiz.nombre}</h2>
            <p style={{ margin: '5px 0 0 0', color: '#6b7280', fontSize: '14px' }}>
              <i className="fas fa-layer-group"></i> Ficha {ficha?.id || '--'} • {ficha?.programa || '--'}
            </p>
            <p style={{ margin: '4px 0 0 0', color: '#6b7280', fontSize: '13px' }}>
              <i className="fas fa-book"></i> {bitacoras.length} bitácora{bitacoras.length !== 1 ? 's' : ''} en este bimestre
            </p>
          </div>
        </div>
      </div>

      {bitacoras.length === 0 ? (
        <div style={{ background: 'white', borderRadius: '12px', padding: '60px', textAlign: 'center', border: '1px solid #e5e7eb' }}>
          <i className="fas fa-book-open" style={{ fontSize: '48px', color: '#9ca3af', marginBottom: '15px' }}></i>
          <h3 style={{ color: '#6b7280' }}>Sin bitácoras en este bimestre</h3>
        </div>
      ) : (
        bitacoras.map((b, idx) => (
          <div key={idx} style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '15px', border: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ background: '#e6f7ed', color: '#047857', padding: '4px 12px', borderRadius: '15px', fontSize: '13px', fontWeight: '500' }}>
                  <i className="fas fa-calendar"></i> {b.fecha || b.periodo_reportado}
                </span>
                <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 12px', borderRadius: '15px', fontSize: '13px', fontWeight: '500' }}>
                  <i className="fas fa-user"></i> {b.instructor || 'Carlos Ramirez'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => handleVer(b)} style={{ background: '#e6f7ed', color: '#047857', border: 'none', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontWeight: '500', fontSize: '13px' }}>
                  <i className="fas fa-eye"></i> Ver
                </button>
                <button onClick={() => handleObservacion(b)} style={{ background: '#fef3c7', color: '#92400e', border: 'none', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
                  <i className="fas fa-rotate-left"></i> Devolver
                </button>
                <button onClick={() => handleRevision(b, 'APROBADA')} disabled={b.estado === 'APROBADA'} style={{ background: b.estado === 'APROBADA' ? '#dcfce7' : '#15803d', color: b.estado === 'APROBADA' ? '#166534' : 'white', border: 'none', padding: '6px 14px', borderRadius: '20px', cursor: b.estado === 'APROBADA' ? 'default' : 'pointer', fontWeight: '600', fontSize: '13px' }}>
                  <i className="fas fa-check"></i> {b.estado === 'APROBADA' ? 'Aprobada' : 'Aprobar'}
                </button>
              </div>
            </div>

            <h3 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '12px' }}>{b.descripcion || b.titulo}</h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <span style={{ padding: '4px 10px', borderRadius: '14px', fontSize: '12px', fontWeight: 700, background: b.estado === 'APROBADA' ? '#dcfce7' : b.estado === 'CON_OBSERVACIONES' ? '#fef3c7' : '#e0f2fe', color: b.estado === 'APROBADA' ? '#166534' : b.estado === 'CON_OBSERVACIONES' ? '#92400e' : '#075985' }}>Estado: {b.estado || 'ENVIADA'}</span>
              {b.fecha_revision && <span style={{ color: '#64748b', fontSize: '12px' }}>Revisada: {new Date(b.fecha_revision).toLocaleString('es-CO')}</span>}
            </div>

            {b.aprendizObservacion && (
              <div style={{ background: '#e8f5e9', padding: '12px 16px', borderRadius: '8px', borderLeft: '3px solid #43a047', marginBottom: '10px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                  <strong><i className="fas fa-graduation-cap"></i> Bitácora:</strong>
                </p>
                <p style={{ margin: 0, fontSize: '14px', color: '#1f2937' }}>{b.aprendizObservacion}</p>
              </div>
            )}

            {getObservacion(b) && (
              <div style={{ background: '#fefce8', padding: '12px 16px', borderRadius: '8px', borderLeft: '3px solid #f59e0b' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                  <strong><i className="fas fa-comment"></i> Observación:</strong>
                </p>
                <p style={{ margin: 0, fontSize: '14px', color: '#1f2937' }}>{getObservacion(b)}</p>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default BitacorasPorBimestre;