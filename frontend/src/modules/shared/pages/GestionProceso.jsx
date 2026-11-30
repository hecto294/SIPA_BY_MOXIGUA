// src/modules/shared/pages/GestionProceso.jsx
// Gestión de un proceso de etapa productiva:
//  - Avance del proceso (RF-07)
//  - Checklist de documentos (crear / editar / eliminar, estado ENTREGADO / PENDIENTE / NO_APLICA)
//  - Medidas formativas y correos de deserción (solo coordinador / admin)
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { procesoService } from '@/core/services/procesoService';

const ESTADOS_DOC = [
  { value: 'ENTREGADO', label: 'Entregado', bg: '#d1fae5', color: '#047857' },
  { value: 'PENDIENTE', label: 'Pendiente', bg: '#fef3c7', color: '#b45309' },
  { value: 'NO_APLICA', label: 'No aplica', bg: '#f3f4f6', color: '#6b7280' },
];

const ESTADOS_MEDIDA = [
  { value: 'SI', label: 'Sí' },
  { value: 'NO', label: 'No' },
  { value: 'PENDIENTE', label: 'Pendiente' },
];

const ESTADOS_CORREO = [
  { value: 'ENVIADO', label: 'Enviado' },
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'NO_APLICA', label: 'No aplica' },
];

const DOCUMENTOS_SUGERIDOS = [
  'Contrato de aprendizaje',
  'Afiliación ARL',
  'Carta de presentación',
  'Formato F165',
  'Evaluación de desempeño',
  'Certificación de la empresa',
];

const card = {
  background: 'white',
  borderRadius: '12px',
  padding: '24px',
  border: '1px solid #e5e7eb',
  marginBottom: '20px',
};

const select = {
  padding: '6px 10px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  fontSize: '14px',
};

const GestionProceso = ({ rol = 'instructor' }) => {
  const { procesoId } = useParams();
  const navigate = useNavigate();
  const puedeEditarMedidas = rol === 'coordinador' || rol === 'admin';

  const [proceso, setProceso] = useState(null);
  const [avance, setAvance] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [medidas, setMedidas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guardandoMedidas, setGuardandoMedidas] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [procesoId]);

  const cargar = async () => {
    try {
      setLoading(true);
      setError(null);
      const [p, a, c, m] = await Promise.all([
        procesoService.getProcesoById(procesoId),
        procesoService.getAvance(procesoId).catch(() => null),
        procesoService.getChecklist(procesoId).catch(() => []),
        procesoService.getMedidasFormativas(procesoId).catch(() => null),
      ]);
      setProceso(p);
      setAvance(a);
      setChecklist(Array.isArray(c) ? c : []);
      setMedidas(m);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el proceso');
    } finally {
      setLoading(false);
    }
  };

  const recargarChecklist = async () => {
    const c = await procesoService.getChecklist(procesoId).catch(() => []);
    setChecklist(Array.isArray(c) ? c : []);
  };

  const mostrarError = (err) =>
    Swal.fire({ icon: 'error', title: 'Error', text: err.message || 'Error inesperado', confirmButtonColor: '#dc2626' });

  // ==========================================================
  // CHECKLIST
  // ==========================================================
  const formularioItem = async (item = null) => {
    const opciones = ESTADOS_DOC.map(
      (e) => `<option value="${e.value}" ${item?.estado === e.value ? 'selected' : ''}>${e.label}</option>`
    ).join('');
    const sugeridos = DOCUMENTOS_SUGERIDOS.map((d) => `<option value="${d}"></option>`).join('');

    const { value } = await Swal.fire({
      title: item ? 'Editar documento' : 'Agregar documento al checklist',
      html: `
        <div style="text-align:left">
          <label style="font-size:14px">Documento *</label>
          <input id="ck-tipo" list="ck-sugeridos" class="swal2-input" style="margin:4px 0 12px;width:100%"
                 maxlength="50" placeholder="Ej: Afiliación ARL" />
          <datalist id="ck-sugeridos">${sugeridos}</datalist>
          <label style="font-size:14px">Estado</label>
          <select id="ck-estado" class="swal2-select" style="margin:4px 0;width:100%">${opciones}</select>
        </div>`,
      didOpen: () => {
        document.getElementById('ck-tipo').value = item?.tipo_documento || '';
      },
      showCancelButton: true,
      confirmButtonText: item ? 'Guardar cambios' : 'Agregar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3ca203',
      focusConfirm: false,
      preConfirm: () => {
        const tipo = document.getElementById('ck-tipo').value.trim();
        if (tipo.length < 2) {
          Swal.showValidationMessage('Escribe el nombre del documento');
          return false;
        }
        return { tipo_documento: tipo, estado: document.getElementById('ck-estado').value };
      },
    });
    return value;
  };

  const handleAgregarItem = async () => {
    const datos = await formularioItem();
    if (!datos) return;
    try {
      await procesoService.crearItemChecklist(procesoId, datos);
      await recargarChecklist();
    } catch (err) {
      mostrarError(err);
    }
  };

  const handleEditarItem = async (item) => {
    const datos = await formularioItem(item);
    if (!datos) return;
    try {
      await procesoService.actualizarItemChecklist(item.id, datos);
      await recargarChecklist();
    } catch (err) {
      mostrarError(err);
    }
  };

  const handleCambiarEstado = async (item, estado) => {
    try {
      await procesoService.actualizarItemChecklist(item.id, { estado });
      setChecklist((prev) => prev.map((i) => (i.id === item.id ? { ...i, estado } : i)));
    } catch (err) {
      mostrarError(err);
    }
  };

  const handleEliminarItem = async (item) => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Eliminar documento?',
      text: `"${item.tipo_documento}" se quitará del checklist.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
    });
    if (!isConfirmed) return;
    try {
      await procesoService.eliminarItemChecklist(item.id);
      await recargarChecklist();
    } catch (err) {
      mostrarError(err);
    }
  };

  // ==========================================================
  // MEDIDAS FORMATIVAS
  // ==========================================================
  const cambiarMedida = (campo, valor) => setMedidas((prev) => ({ ...prev, [campo]: valor }));

  const handleGuardarMedidas = async () => {
    try {
      setGuardandoMedidas(true);
      const payload = {
        llamado_atencion_estado: medidas.llamado_atencion_estado,
        plan_mejoramiento_estado: medidas.plan_mejoramiento_estado,
        correo_desercion_1_estado: medidas.correo_desercion_1_estado,
        correo_desercion_2_estado: medidas.correo_desercion_2_estado,
        fecha_llamado_atencion: medidas.fecha_llamado_atencion || null,
        fecha_plan_mejoramiento: medidas.fecha_plan_mejoramiento || null,
        fecha_correo_desercion_1: medidas.fecha_correo_desercion_1 || null,
        fecha_correo_desercion_2: medidas.fecha_correo_desercion_2 || null,
        observaciones: medidas.observaciones || null,
      };
      const guardado = await procesoService.guardarMedidasFormativas(procesoId, payload);
      setMedidas(guardado);
      Swal.fire({ icon: 'success', title: 'Medidas guardadas', timer: 1500, showConfirmButton: false });
    } catch (err) {
      mostrarError(err);
    } finally {
      setGuardandoMedidas(false);
    }
  };

  // ==========================================================
  // RENDER
  // ==========================================================
  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '32px', color: '#3ca203' }} />
        <p style={{ marginTop: '15px' }}>Cargando proceso...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <i className="fas fa-exclamation-circle" style={{ fontSize: '40px', color: '#dc2626' }} />
        <h3 style={{ color: '#dc2626' }}>Error</h3>
        <p style={{ color: '#6b7280' }}>{error}</p>
        <button onClick={() => navigate(-1)} style={{ background: '#3ca203', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer' }}>
          Volver
        </button>
      </div>
    );
  }

  const pct = Math.round(avance?.avance || 0);
  const entregados = checklist.filter((i) => i.estado === 'ENTREGADO').length;
  const aplican = checklist.filter((i) => i.estado !== 'NO_APLICA').length;

  const filaMedida = (titulo, campoEstado, campoFecha, opciones) => (
    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
      <td style={{ padding: '12px 10px', fontWeight: 500 }}>{titulo}</td>
      <td style={{ padding: '12px 10px' }}>
        <select
          style={select}
          value={medidas?.[campoEstado] || ''}
          disabled={!puedeEditarMedidas}
          onChange={(e) => cambiarMedida(campoEstado, e.target.value)}
        >
          {opciones.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </td>
      <td style={{ padding: '12px 10px' }}>
        <input
          type="date"
          style={select}
          value={medidas?.[campoFecha] || ''}
          disabled={!puedeEditarMedidas}
          onChange={(e) => cambiarMedida(campoFecha, e.target.value)}
        />
      </td>
    </tr>
  );

  return (
    <div style={{ width: '100%', padding: '20px 0' }}>
      <button
        onClick={() => navigate(-1)}
        style={{ background: 'transparent', border: 'none', color: '#3ca203', cursor: 'pointer', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}
      >
        <i className="fas fa-arrow-left" /> Volver
      </button>

      <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 5px 0' }}>
        <i className="fas fa-clipboard-check" style={{ color: '#3ca203', marginRight: '10px' }} />
        Proceso de {proceso?.aprendiz_nombre || `aprendiz #${proceso?.aprendiz_id}`}
      </h2>
      <p style={{ color: '#6b7280', marginTop: 0 }}>
        {proceso?.aprendiz_email || ''} · Estado: <strong>{proceso?.estado}</strong>
      </p>

      {/* AVANCE */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <strong>Avance del proceso</strong>
          <strong style={{ color: pct >= 66 ? '#10b981' : pct >= 33 ? '#f59e0b' : '#ef4444' }}>{pct}%</strong>
        </div>
        <div style={{ height: '10px', background: '#e5e7eb', borderRadius: '999px' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: '#3ca203', borderRadius: '999px' }} />
        </div>
        <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: 0 }}>
          {avance?.momentos_completados || 0} de {avance?.total_momentos || 3} momentos de seguimiento realizados
        </p>
      </div>

      {/* CHECKLIST */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', gap: '10px', flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0 }}>Checklist de documentos</h3>
            <span style={{ color: '#6b7280', fontSize: '13px' }}>
              {entregados} de {aplican} documentos entregados
            </span>
          </div>
          <button
            onClick={handleAgregarItem}
            style={{ background: '#3ca203', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            <i className="fas fa-plus" /> Agregar documento
          </button>
        </div>

        {checklist.length === 0 ? (
          <p style={{ color: '#9ca3af', textAlign: 'center', padding: '20px' }}>
            Este proceso aún no tiene documentos en el checklist.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left', color: '#6b7280', fontSize: '12px', textTransform: 'uppercase' }}>
                <th style={{ padding: '10px' }}>Documento</th>
                <th style={{ padding: '10px' }}>Estado</th>
                <th style={{ padding: '10px', textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {checklist.map((item) => {
                const est = ESTADOS_DOC.find((e) => e.value === item.estado) || ESTADOS_DOC[1];
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '10px', fontWeight: 500 }}>{item.tipo_documento}</td>
                    <td style={{ padding: '10px' }}>
                      <select
                        value={item.estado}
                        onChange={(e) => handleCambiarEstado(item, e.target.value)}
                        style={{ ...select, background: est.bg, color: est.color, fontWeight: 'bold' }}
                      >
                        {ESTADOS_DOC.map((e) => (
                          <option key={e.value} value={e.value}>{e.label}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button onClick={() => handleEditarItem(item)} title="Editar" style={{ background: '#e0f2fe', color: '#0369a1', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', marginRight: '6px' }}>
                        <i className="fas fa-edit" /> Editar
                      </button>
                      <button onClick={() => handleEliminarItem(item)} title="Eliminar" style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}>
                        <i className="fas fa-trash" /> Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* MEDIDAS FORMATIVAS */}
      {medidas && (
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Medidas formativas y correos de deserción</h3>
          {!puedeEditarMedidas && (
            <p style={{ color: '#6b7280', fontSize: '13px' }}>Solo el coordinador puede modificar esta sección.</p>
          )}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left', color: '#6b7280', fontSize: '12px', textTransform: 'uppercase' }}>
                <th style={{ padding: '10px' }}>Medida</th>
                <th style={{ padding: '10px' }}>Estado</th>
                <th style={{ padding: '10px' }}>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {filaMedida('Llamado de atención', 'llamado_atencion_estado', 'fecha_llamado_atencion', ESTADOS_MEDIDA)}
              {filaMedida('Plan de mejoramiento', 'plan_mejoramiento_estado', 'fecha_plan_mejoramiento', ESTADOS_MEDIDA)}
              {filaMedida('Correo de deserción 1', 'correo_desercion_1_estado', 'fecha_correo_desercion_1', ESTADOS_CORREO)}
              {filaMedida('Correo de deserción 2', 'correo_desercion_2_estado', 'fecha_correo_desercion_2', ESTADOS_CORREO)}
            </tbody>
          </table>
          <label style={{ display: 'block', marginTop: '15px', fontSize: '14px', fontWeight: 500 }}>Observaciones</label>
          <textarea
            value={medidas.observaciones || ''}
            disabled={!puedeEditarMedidas}
            onChange={(e) => cambiarMedida('observaciones', e.target.value)}
            maxLength={2000}
            rows={3}
            style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '8px', marginTop: '6px', boxSizing: 'border-box' }}
          />
          {puedeEditarMedidas && (
            <div style={{ textAlign: 'right', marginTop: '12px' }}>
              <button
                onClick={handleGuardarMedidas}
                disabled={guardandoMedidas}
                style={{ background: '#3ca203', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', opacity: guardandoMedidas ? 0.6 : 1 }}
              >
                {guardandoMedidas ? 'Guardando...' : 'Guardar medidas'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GestionProceso;
