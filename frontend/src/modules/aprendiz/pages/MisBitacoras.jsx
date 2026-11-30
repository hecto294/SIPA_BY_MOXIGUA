// src/pages/aprendiz/MisBitacoras.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { jsPDF } from 'jspdf';
import { apiClient } from '@/core/api/client';
import { bitacoraService } from '@/core/services/bitacoraService';
import { validarPdf } from '@/core/utils/validarPdf';
import './MisBitacoras.css';

const MisBitacoras = () => {
  const navigate = useNavigate();

  // ==========================================================
  // 🔥 GENERAR PDF SIMULADO
  // ==========================================================
  const generarPDFSimulado = (titulo, contenido, fecha) => {
    const doc = new jsPDF();
    doc.setFillColor(60, 162, 3);
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('SISTEMA DE SEGUIMIENTO SENA', 105, 12, { align: 'center' });
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Etapa Productiva - Bitácora', 105, 20, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(titulo, 20, 45);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Fecha: ${fecha}`, 20, 52);
    doc.setFontSize(12);
    doc.text('Actividades realizadas:', 20, 70);
    doc.setFontSize(10);
    const maxWidth = 170;
    const splitText = doc.splitTextToSize(contenido, maxWidth);
    doc.text(splitText, 20, 78);
    doc.setFontSize(10);
    doc.text('Firma del Aprendiz:', 20, 270);
    doc.line(60, 270, 130, 270);
    return doc;
  };

  const verPDFSimulado = (titulo, contenido, fecha) => {
    const doc = generarPDFSimulado(titulo, contenido, fecha);
    const url = doc.output('bloburl');
    window.open(url, '_blank');
  };

  const descargarPDFSimulado = (titulo, contenido, fecha, nombreArchivo) => {
    const doc = generarPDFSimulado(titulo, contenido, fecha);
    doc.save(nombreArchivo || `${titulo}.pdf`);
  };

  // Helpers para pasar texto seguro dentro de atributos onclick
  const enc = (v) => encodeURIComponent(v ?? '');
  const dec = (v) => decodeURIComponent(v ?? '');

  // ==========================================================
  // 📅 ESTADO
  // ==========================================================
  const [bimestres, setBimestres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fechaInicioProceso, setFechaInicioProceso] = useState(null);

  // 🔥 Fecha "hoy" en tiempo real (se actualiza cada 60 seg)
  const [hoy, setHoy] = useState(new Date());

  // ==========================================================
  // 🔥 CARGAR BITÁCORAS DEL BACKEND
  // ==========================================================
  useEffect(() => {
    cargarBitacoras();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==========================================================
  // 🔥 ACTUALIZAR "HOY" CADA 60 SEGUNDOS (tiempo real)
  // ==========================================================
  useEffect(() => {
    const intervalo = setInterval(() => {
      setHoy(new Date());
    }, 60 * 1000);
    return () => clearInterval(intervalo);
  }, []);

  // ==========================================================
  // 🔥 RECALCULAR ESTADOS DE BIMESTRES CUANDO CAMBIA "HOY"
  // ==========================================================
  useEffect(() => {
    if (bimestres.length > 0) {
      setBimestres(prev => prev.map(b => ({
        ...b,
        estado: calcularEstadoBimestre(b.id),
      })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoy]);

  // silencioso = true -> recarga sin mostrar pantalla de "Cargando" ni error a pantalla completa
  const cargarBitacoras = async (silencioso = false) => {
    try {
      if (!silencioso) {
        setLoading(true);
        setError(null);
      }

      const userStr = localStorage.getItem('user');
      if (!userStr) throw new Error('Usuario no autenticado');
      const user = JSON.parse(userStr);

      const [bitacoras, dashboard] = await Promise.all([
        apiClient.get(`/bitacoras/aprendiz/${user.id}`),
        apiClient.get('/usuarios/me/dashboard').catch(() => null),
      ]);
      const inicio = dashboard?.fecha_inicio ? parsearFechaLocal(dashboard.fecha_inicio) : null;
      setFechaInicioProceso(inicio);

      const bimestresAgrupados = agruparEnBimestres(Array.isArray(bitacoras) ? bitacoras : [], inicio);
      setBimestres(bimestresAgrupados);
    } catch (err) {
      console.error('Error al cargar bitácoras:', err);
      if (!silencioso) setError(err.message || 'Error al cargar las bitácoras');
    } finally {
      if (!silencioso) setLoading(false);
    }
  };

  // ==========================================================
  // 🔥 RANGO DE CADA BIMESTRE
  //   Se cuenta desde el inicio del proceso de etapa productiva:
  //   bimestre 1 = meses 1-2, bimestre 2 = meses 3-4, bimestre 3 = meses 5-6.
  //   (Mismo cálculo que el backend en bitacoras/router.py -> calcular_bimestre)
  // ==========================================================
  const parsearFechaLocal = (iso) => {
    const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(a, m - 1, d);
  };

  const rangoBimestre = (numBimestre, inicio = fechaInicioProceso) => {
    if (!inicio) return null;
    const desde = new Date(inicio.getFullYear(), inicio.getMonth() + (numBimestre - 1) * 2, 1);
    const hasta = new Date(inicio.getFullYear(), inicio.getMonth() + numBimestre * 2, 0, 23, 59, 59);
    return { inicio: desde, fin: hasta };
  };

  const calcularEstadoBimestre = (numBimestre, inicio = fechaInicioProceso) => {
    const rango = rangoBimestre(numBimestre, inicio);
    if (!rango) return 'En proceso';
    if (hoy > rango.fin) return 'Completo';
    if (hoy >= rango.inicio) return 'En proceso';
    return 'Próximo';
  };

  // ==========================================================
  // 🔥 AGRUPAR EN BIMESTRES
  // ==========================================================
  const agruparEnBimestres = (bitacoras, inicio = fechaInicioProceso) => {
    const NOMBRES = ['1er Bimestre', '2do Bimestre', '3er Bimestre'];
    const DESCRIPCIONES = [
      'Bitácoras correspondientes al primer bimestre del proceso formativo.',
      'Bitácoras correspondientes al segundo bimestre del proceso formativo.',
      'Bitácoras correspondientes al tercer bimestre del proceso formativo.',
    ];

    return [1, 2, 3].map((numBimestre, idx) => {
      const bitacorasDelBim = bitacoras.filter(b => b.bimestre === numBimestre);
      const semanas = bitacorasDelBim.map(b => transformarBitacoraASemana(b));

      const aprobadas = semanas.filter(s => s.estado === 'Aprobada').length;
      const progreso = semanas.length > 0
        ? Math.round((aprobadas / semanas.length) * 100)
        : 0;

      const rangoFechas = rangoBimestre(numBimestre, inicio);
      const fechaInicio = rangoFechas ? formatearFecha(rangoFechas.inicio) : '—';
      const fechaFin = rangoFechas ? formatearFecha(rangoFechas.fin) : '—';

      return {
        id: numBimestre,
        nombre: NOMBRES[idx],
        estado: calcularEstadoBimestre(numBimestre, inicio),
        descripcion: DESCRIPCIONES[idx],
        fechaInicio,
        fechaFin,
        progreso,
        semanas,
      };
    });
  };

  const transformarBitacoraASemana = (b) => {
    const mapEstado = {
      BORRADOR: 'Borrador',
      ENVIADA: 'Pendiente de revisión',
      APROBADA: 'Aprobada',
      CON_OBSERVACION: 'Requiere corrección',
      CON_OBSERVACIONES: 'Requiere corrección',
    };

    return {
      id: b.id,
      nombre: b.titulo || `Bitácora ${b.numero_bitacora}`,
      fecha: b.fecha_envio
        ? formatearFecha(new Date(b.fecha_envio))
        : `Periodo ${b.periodo_reportado || '—'}`,
      estado: mapEstado[b.estado] || 'Pendiente de revisión',
      estadoRaw: b.estado,
      titulo: b.titulo || '',
      periodo: b.periodo_reportado || '',
      descripcion: b.contenido || b.titulo || 'Sin descripción',
      observacion: b.instructor_retroalimentacion || null,
      evidencias: (b.archivos || []).map(a => ({
        id: a.id,
        nombre: a.nombre,
        titulo: b.titulo || `Semana ${b.numero_bitacora}`,
        contenido: b.contenido || '',
        fecha: b.fecha_envio ? formatearFecha(new Date(b.fecha_envio)) : '',
        url: a.ruta_objeto,
      })),
    };
  };

  const formatearFecha = (date) => {
    if (!date) return '—';
    const dia = String(date.getDate()).padStart(2, '0');
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const anio = date.getFullYear();
    return `${dia}/${mes}/${anio}`;
  };

  // ==========================================================
  // GUARDAR EN EL SERVIDOR (borrador / envío)
  // ==========================================================
  const mostrarErrorApi = (err) =>
    Swal.fire({
      icon: 'error',
      title: 'No se pudo guardar',
      text: err.message || 'Error inesperado',
      confirmButtonColor: '#dc2626',
    });

  /**
   * Crea o actualiza una bitácora, sube los PDF y, si enviar=true, la envía al instructor.
   * Las evidencias se suben mientras la bitácora sigue en borrador; después se envía.
   */
  const guardarBitacora = async ({ id, titulo, contenido, periodo, archivos, enviar }) => {
    let bitacoraId = id;
    if (bitacoraId) {
      await bitacoraService.updateBitacora(bitacoraId, {
        titulo,
        contenido,
        periodo_reportado: periodo,
      });
    } else {
      const creada = await bitacoraService.createBitacora({
        titulo,
        contenido,
        periodo_reportado: periodo,
        enviar: false,
      });
      bitacoraId = creada.id;
    }
    if (archivos && archivos.length > 0) {
      await bitacoraService.subirEvidencias(bitacoraId, archivos);
    }
    if (enviar) {
      await bitacoraService.updateBitacora(bitacoraId, { enviar: true });
    }
    await cargarBitacoras();
    return bitacoraId;
  };

  /**
   * Formulario de bitácora (nueva, edición de borrador o corrección).
   * Botón principal = Enviar al instructor; botón secundario = Guardar borrador.
   */
  const abrirFormularioBitacora = async ({ semana = null, modo = 'nueva' } = {}) => {
    const esCorreccion = modo === 'correccion';
    const titulo = semana?.titulo || '';
    const periodo = semana?.periodo || new Date().toISOString().slice(0, 7);
    const descripcion = semana?.descripcion && semana.descripcion !== 'Sin descripción' ? semana.descripcion : '';
    const yaTieneEvidencias = (semana?.evidencias || []).length > 0;

    const result = await Swal.fire({
      title: esCorreccion
        ? '📤 Corregir bitácora'
        : semana
          ? '✏️ Editar borrador'
          : '📤 Nueva bitácora',
      html: `
        <div style="text-align: left; padding: 5px 0;">
          ${esCorreccion ? `
            <div style="margin: 12px 0; background: #fef3c7; padding: 12px 16px; border-radius: 8px; border-left: 4px solid #f59e0b;">
              <strong style="font-size: 13px;"><i class="fas fa-comment"></i> Corrección solicitada:</strong>
              <p style="margin: 4px 0 0 0; font-size: 14px;">${semana?.observacion || 'El instructor solicitó correcciones.'}</p>
            </div>` : ''}
          <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin:12px 0 4px;">Título / semana *</label>
          <input id="bt-titulo" maxlength="200" placeholder="Ej: Semana 7"
            style="width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:6px;font-size:14px;box-sizing:border-box;" />
          <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin:12px 0 4px;">Mes reportado *</label>
          <input id="bt-periodo" type="month"
            style="width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:6px;font-size:14px;box-sizing:border-box;" />
          <label style="display:block;font-size:13px;font-weight:600;color:#374151;margin:12px 0 4px;">Descripción de actividades *</label>
          <textarea id="bt-descripcion" placeholder="Describe las actividades realizadas..."
            style="width:100%;padding:8px 12px;border:1px solid #d1d5db;border-radius:6px;font-size:14px;box-sizing:border-box;min-height:100px;resize:vertical;"></textarea>
          <div style="margin:12px 0;padding:16px;border:2px dashed #d1d5db;border-radius:8px;text-align:center;">
            <i class="fas fa-paperclip" style="font-size:22px;color:#3ca203;"></i>
            <p style="margin:6px 0 0 0;font-size:13px;color:#6b7280;">
              Evidencias (PDF)${yaTieneEvidencias ? ' — ya tiene evidencias, puedes agregar más' : ' — obligatorias para enviar'}
            </p>
            <input type="file" id="bt-evidencias" multiple accept="application/pdf" style="width:100%;padding:8px;border:none;font-size:13px;" />
          </div>
          <p style="font-size:12px;color:#6b7280;margin:0;">
            <strong>Guardar borrador</strong>: podrás seguir editándola. <strong>Enviar</strong>: pasa a revisión del instructor y ya no se puede editar.
          </p>
        </div>`,
      didOpen: () => {
        document.getElementById('bt-titulo').value = titulo;
        document.getElementById('bt-periodo').value = periodo;
        document.getElementById('bt-descripcion').value = descripcion;
      },
      showCancelButton: true,
      showDenyButton: !esCorreccion,
      confirmButtonText: esCorreccion ? '📤 Reenviar' : '📤 Enviar al instructor',
      denyButtonText: '💾 Guardar borrador',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3ca203',
      denyButtonColor: '#0ea5e9',
      width: '540px',
      preConfirm: () => leerFormulario(true, yaTieneEvidencias),
      preDeny: () => leerFormulario(false, yaTieneEvidencias),
    });

    if (!result.value) return;
    const enviar = result.isConfirmed;

    try {
      Swal.fire({ title: 'Guardando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      await guardarBitacora({ id: semana?.id, ...result.value, enviar });
      Swal.fire({
        icon: 'success',
        title: enviar ? '✅ Bitácora enviada' : '💾 Borrador guardado',
        text: enviar
          ? 'Tu bitácora quedó pendiente de revisión del instructor.'
          : 'Puedes seguir editándola desde el detalle del bimestre.',
        confirmButtonColor: '#3ca203',
        timer: 2500,
      });
    } catch (err) {
      mostrarErrorApi(err);
    }
  };

  const leerFormulario = async (paraEnviar, yaTieneEvidencias) => {
    const titulo = document.getElementById('bt-titulo').value.trim();
    const periodo = document.getElementById('bt-periodo').value;
    const contenido = document.getElementById('bt-descripcion').value.trim();
    const archivos = Array.from(document.getElementById('bt-evidencias').files || []);

    if (titulo.length < 3) { Swal.showValidationMessage('⚠️ Escribe un título (mínimo 3 caracteres)'); return false; }
    if (!/^\d{4}-\d{2}$/.test(periodo)) { Swal.showValidationMessage('⚠️ Selecciona el mes reportado'); return false; }
    if (contenido.length < 5) { Swal.showValidationMessage('⚠️ Describe las actividades realizadas'); return false; }
    if (paraEnviar && archivos.length === 0 && !yaTieneEvidencias) {
      Swal.showValidationMessage('⚠️ Para enviar debes adjuntar al menos un PDF');
      return false;
    }
    for (const f of archivos) {
      const r = await validarPdf(f, 5);
      if (!r.ok) { Swal.showValidationMessage(r.msg); return false; }
    }
    return { titulo, periodo, contenido, archivos };
  };

  const handleCargarBitacora = () => abrirFormularioBitacora({ modo: 'nueva' });

  const handleEditarBorrador = (semana) => abrirFormularioBitacora({ semana, modo: 'borrador' });

  const handleReenviarBitacora = (semana) => abrirFormularioBitacora({ semana, modo: 'correccion' });

  // ==========================================================
  // ENVIAR BITÁCORA AL INSTRUCTOR
  // ==========================================================
  const handleEnviarBitacora = async (bitacoraId, nombreSemana = 'Bitácora') => {
    const confirm = await Swal.fire({
      title: '¿Enviar bitácora al instructor?',
      html: `
        <div style="text-align:left; padding:8px 0;">
          <p style="margin:0 0 8px 0; color:#374151;">
            Vas a enviar <strong>"${nombreSemana}"</strong> al instructor para su revisión.
          </p>
          <p style="margin:0; font-size:13px; color:#6b7280;">
            Después de enviarla no podrás editarla hasta que el instructor la revise.
          </p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, enviar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3ca203',
      cancelButtonColor: '#6b7280',
    });

    if (!confirm.isConfirmed) return;

    try {
      Swal.fire({
        title: 'Enviando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      await bitacoraService.enviarBitacora(bitacoraId);

      // Actualizar estado local
      setBimestres((prev) =>
        prev.map((b) => ({
          ...b,
          semanas: (b.semanas || []).map((s) =>
            s.id === bitacoraId || s.bitacora_id === bitacoraId
              ? { ...s, estado: 'Pendiente de revisión', estadoRaw: 'ENVIADA', observacion: null }
              : s
          ),
        }))
      );

      await Swal.fire({
        title: '¡Bitácora enviada!',
        html: `
          <div style="text-align:left; padding:8px 0;">
            <p style="margin:0 0 6px 0;">
              <strong>"${nombreSemana}"</strong> fue enviada al instructor.
            </p>
            <p style="margin:0; font-size:13px; color:#6b7280;">
              Estado actual: <strong>Pendiente de revisión</strong>
            </p>
          </div>
        `,
        icon: 'success',
        confirmButtonColor: '#3ca203',
        timer: 2500,
        timerProgressBar: true,
      });

      // Sincronizar con el backend (sin pantalla de carga)
      await cargarBitacoras(true);
    } catch (err) {
      console.error('Error al enviar bitácora:', err);
      Swal.fire({
        title: 'No se pudo enviar',
        text: err.message || 'Ocurrió un error al enviar la bitácora.',
        icon: 'error',
        confirmButtonColor: '#dc2626',
      });
    }
  };

  // ==========================================================
  // ELIMINAR BITÁCORA (solo BORRADOR)
  // ==========================================================
  const handleEliminarBitacora = async (bitacoraId, nombreSemana = 'Bitácora') => {
    const confirm = await Swal.fire({
      title: '¿Eliminar bitácora?',
      html: `
        <div style="text-align:left; padding:8px 0;">
          <p style="margin:0 0 8px 0; color:#374151;">
            Vas a eliminar <strong>"${nombreSemana}"</strong>.
          </p>
          <p style="margin:0; font-size:13px; color:#6b7280;">
            Solo se pueden eliminar bitácoras en estado <strong>Borrador</strong>.
            Esta acción no se puede deshacer.
          </p>
        </div>
      `,
      icon: 'warning',
      iconColor: '#dc2626',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
    });

    if (!confirm.isConfirmed) return;

    try {
      Swal.fire({
        title: 'Eliminando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      await bitacoraService.deleteBitacora(bitacoraId);

      // Quitar del estado local
      setBimestres((prev) =>
        prev.map((b) => ({
          ...b,
          semanas: (b.semanas || []).filter(
            (s) => s.id !== bitacoraId && s.bitacora_id !== bitacoraId
          ),
        }))
      );

      await Swal.fire({
        title: 'Bitácora eliminada',
        text: `"${nombreSemana}" fue eliminada correctamente.`,
        icon: 'success',
        confirmButtonColor: '#3ca203',
        timer: 2200,
        timerProgressBar: true,
      });

      await cargarBitacoras(true);
    } catch (err) {
      console.error('Error al eliminar bitácora:', err);
      Swal.fire({
        title: 'No se pudo eliminar',
        text:
          err.message ||
          'Solo se pueden eliminar bitácoras en estado Borrador, o no tienes permiso.',
        icon: 'error',
        confirmButtonColor: '#dc2626',
      });
    }
  };

  // ==========================================================
  // VER DETALLES
  // ==========================================================
  const esBorrador = (s) =>
    s.estado === 'Borrador' || s.estadoRaw === 'BORRADOR';

  const puedeEnviar = (s) =>
    esBorrador(s) ||
    s.estado === 'Requiere corrección' ||
    s.estadoRaw === 'CON_OBSERVACION' ||
    s.estadoRaw === 'CON_OBSERVACIONES';

  const handleVerDetalles = (bimestre) => {
    if (bimestre.estado === 'Próximo' && bimestre.semanas.length === 0) {
      Swal.fire({
        title: '🔒 Bimestre No Activo',
        text: `El ${bimestre.nombre} aún no ha comenzado.`,
        icon: 'warning',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#3ca203'
      });
      return;
    }

    const semanasHtml = bimestre.semanas.length === 0
      ? `<div style="text-align: center; padding: 30px; color: #9ca3af;">
           <i class="fas fa-inbox" style="font-size: 40px; margin-bottom: 10px;"></i>
           <p style="margin: 0;">No hay bitácoras cargadas en este bimestre</p>
         </div>`
      : bimestre.semanas.map((semana) => `
      <div style="background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-bottom: 10px; border: 1px solid #e5e7eb;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
          <div>
            <strong style="font-size: 14px; color: #1f2937;">${semana.nombre}</strong>
            <span style="font-size: 12px; color: #6b7280; margin-left: 10px;">
              <i class="fas fa-calendar-alt"></i> ${semana.fecha}
            </span>
          </div>
          <span style="font-size: 12px; font-weight: 500; padding: 2px 10px; border-radius: 12px; background: ${getColorEstado(semana.estado)}15; color: ${getColorEstado(semana.estado)};">
            <i class="fas ${getIconoEstado(semana.estado)}"></i> ${semana.estado}
          </span>
        </div>
        <p style="font-size: 13px; color: #6b7280; margin: 6px 0 0 0;">${semana.descripcion}</p>
        ${semana.observacion ? `
          <div style="margin-top: 6px; padding: 8px 12px; background: #fef3c7; border-radius: 6px; border-left: 3px solid #f59e0b; font-size: 12px; color: #92400e;">
            <i class="fas fa-comment"></i> ${semana.observacion}
          </div>
        ` : ''}
        ${semana.evidencias && semana.evidencias.length > 0 ? `
          <div style="margin-top: 8px;">
            <p style="font-size: 12px; font-weight: 600; color: #1f2937; margin: 0 0 5px 0;">
              <i class="fas fa-paperclip"></i> Evidencias (${semana.evidencias.length}):
            </p>
            ${semana.evidencias.map(ev => `
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <i class="fas fa-file-pdf" style="color: #dc2626; font-size: 14px;"></i>
                <span style="font-size: 12px; color: #6b7280;">${ev.nombre}</span>
                <button 
                  onclick="window.verPDFSimulado('${enc(ev.titulo)}', '${enc(ev.contenido)}', '${enc(ev.fecha)}')"
                  style="background: #3ca203; color: white; border: none; padding: 3px 8px; border-radius: 4px; font-size: 11px; cursor: pointer;"
                >
                  <i class="fas fa-eye"></i> Ver
                </button>
                <button 
                  onclick="window.descargarEvidenciaReal(${ev.id || 'null'}, '${(ev.nombre || '').replace(/'/g, "\\'")}', '${ev.titulo}', '${(ev.contenido || '').replace(/'/g, "\\'")}', '${ev.fecha}')"
                  style="background: #3ca203; color: white; border: none; padding: 3px 8px; border-radius: 4px; font-size: 11px; cursor: pointer;"
                >
                  <i class="fas fa-download"></i> Descargar
                </button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px;">
          ${semana.estado === 'Requiere corrección' ? `
            <button 
              onclick="window.reenviarBitacora(${semana.id}, ${bimestre.id})"
              style="background: #f59e0b; color: white; border: none; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;"
            >
              <i class="fas fa-undo-alt"></i> Reenviar con corrección
            </button>
          ` : ''}

          ${esBorrador(semana) ? `
            <button 
              onclick="window.editarBorrador(${semana.id}, ${bimestre.id})"
              style="background: #0ea5e9; color: white; border: none; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;"
            >
              <i class="fas fa-edit"></i> Editar
            </button>
          ` : ''}

          ${puedeEnviar(semana) ? `
            <button 
              onclick="window.enviarBitacora(${semana.id}, '${enc(semana.nombre)}')"
              style="background: #3ca203; color: white; border: none; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;"
            >
              <i class="fas fa-paper-plane"></i> Enviar
            </button>
          ` : ''}

          ${esBorrador(semana) ? `
            <button 
              onclick="window.eliminarBitacora(${semana.id}, '${enc(semana.nombre)}')"
              title="Eliminar bitácora (solo borrador)"
              style="background: #fee2e2; color: #dc2626; border: none; padding: 6px 14px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;"
            >
              <i class="fas fa-trash"></i> Eliminar
            </button>
          ` : ''}
        </div>
      </div>
    `).join('');

    // ---- Handlers globales usados por el HTML del modal ----
    const buscarSemana = (semanaId, bimestreId) =>
      bimestres.find(x => x.id === bimestreId)?.semanas.find(x => x.id === semanaId);

    window.reenviarBitacora = (semanaId, bimestreId) => {
      const sem = buscarSemana(semanaId, bimestreId);
      if (sem) handleReenviarBitacora(sem);
    };

    window.editarBorrador = (semanaId, bimestreId) => {
      const sem = buscarSemana(semanaId, bimestreId);
      if (sem) handleEditarBorrador(sem);
    };

    window.enviarBitacora = (id, nombre) => {
      handleEnviarBitacora(id, dec(nombre));
    };

    window.eliminarBitacora = (id, nombre) => {
      handleEliminarBitacora(id, dec(nombre));
    };

    window.verPDFSimulado = (titulo, contenido, fecha) => {
      verPDFSimulado(dec(titulo), dec(contenido), dec(fecha));
    };

    window.descargarPDFSimulado = (titulo, contenido, fecha, nombreArchivo) => {
      descargarPDFSimulado(dec(titulo), dec(contenido), dec(fecha), dec(nombreArchivo));
    };

    window.descargarEvidenciaReal = async (id, nombre, titulo, contenido, fecha) => {
      // Sin id = bitacora creada solo en pantalla (no guardada en el servidor)
      if (!id) {
        descargarPDFSimulado(titulo, contenido, fecha, nombre);
        return;
      }
      try {
        await bitacoraService.descargarEvidencia(id, nombre);
      } catch (err) {
        alert(err.message || 'No se pudo descargar el archivo');
      }
    };

    Swal.fire({
      title: `📊 ${bimestre.nombre}`,
      html: `
        <div style="text-align: left; padding: 5px 0; max-height: 500px; overflow-y: auto;">
          <div style="display: flex; gap: 15px; margin-bottom: 15px; flex-wrap: wrap;">
            <span style="font-size: 13px; color: #6b7280;">
              <i class="fas fa-calendar-alt"></i> ${bimestre.fechaInicio} - ${bimestre.fechaFin}
            </span>
            <span style="font-size: 13px; color: #6b7280;">
              <i class="fas fa-book"></i> ${bimestre.semanas.length} semanas
            </span>
            <span style="font-size: 13px; color: ${getColorEstadoBimestre(bimestre.estado)};">
              <i class="fas ${bimestre.estado === 'Completo' ? 'fa-check-circle' : bimestre.estado === 'En proceso' ? 'fa-spinner' : 'fa-clock'}"></i>
              ${bimestre.estado}
            </span>
          </div>
          <div style="border-top: 1px solid #e5e7eb; padding-top: 12px;">
            <p style="font-size: 13px; font-weight: 600; color: #1f2937; margin: 0 0 10px 0;">
              <i class="fas fa-list"></i> Semanas
            </p>
            ${semanasHtml}
          </div>
        </div>
      `,
      icon: 'info',
      confirmButtonText: '✅ Cerrar',
      confirmButtonColor: '#3ca203',
      width: '550px',
      padding: '1.5rem'
    });
  };

  // ==========================================================
  // COLORES
  // ==========================================================
  const getColorEstadoBimestre = (estado) => {
    if (estado === 'Completo') return '#10b981';
    if (estado === 'En proceso') return '#f59e0b';
    return '#6b7280';
  };

  const getColorEstado = (estado) => {
    if (estado === 'Aprobada') return '#10b981';
    if (estado === 'Requiere corrección') return '#ef4444';
    if (estado === 'Pendiente de revisión') return '#f59e0b';
    if (estado === 'Borrador') return '#0ea5e9';
    return '#6b7280';
  };

  const getIconoEstado = (estado) => {
    if (estado === 'Aprobada') return 'fa-check-circle';
    if (estado === 'Requiere corrección') return 'fa-exclamation-circle';
    if (estado === 'Pendiente de revisión') return 'fa-clock';
    if (estado === 'Borrador') return 'fa-pencil-alt';
    return 'fa-circle';
  };

  // ==========================================================
  // ESTADÍSTICAS
  // ==========================================================
  const totalSemanas = (semanas) => semanas.length;
  const aprobadas = (semanas) => semanas.filter(s => s.estado === 'Aprobada').length;
  const pendientes = (semanas) => semanas.filter(s => s.estado === 'Pendiente de revisión').length;
  const correcciones = (semanas) => semanas.filter(s => s.estado === 'Requiere corrección').length;
  const borradores = (semanas) => semanas.filter(s => s.estado === 'Borrador').length;

  // ==========================================================
  // RENDER: LOADING / ERROR
  // ==========================================================
  if (loading) {
    return (
      <div className="mis-bitacoras-container">
        <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>
          <i className="fas fa-spinner fa-spin" style={{ fontSize: '32px', color: '#3ca203' }}></i>
          <p style={{ marginTop: '15px' }}>Cargando bitácoras...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mis-bitacoras-container">
        <div style={{ padding: '60px', textAlign: 'center' }}>
          <i className="fas fa-exclamation-circle" style={{ fontSize: '40px', color: '#dc2626' }}></i>
          <h3 style={{ color: '#dc2626' }}>Error</h3>
          <p style={{ color: '#6b7280' }}>{error}</p>
          <button
            onClick={() => cargarBitacoras()}
            style={{ background: '#3ca203', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', marginTop: '15px' }}
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // ==========================================================
  // RENDER PRINCIPAL
  // ==========================================================
  return (
    <div className="mis-bitacoras-container">
      <nav className="breadcrumb">
        <ol>
          <li>
            <button 
              onClick={() => navigate('/aprendiz')}
              className="breadcrumb-link"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 'inherit' }}
            >
              <i className="fas fa-home"></i> Mi Proceso
            </button>
            <span className="separator"> &gt; </span>
          </li>
          <li className="active">
            <i className="fas fa-book"></i> Mis Bitácoras
          </li>
        </ol>
      </nav>

      <div className="bitacoras-header">
        <div>
          <h2>Mis Bitácoras</h2>
          <p className="subtitulo">
            Revisa el estado de tus bitácoras organizadas por bimestre.
          </p>
        </div>
        <button 
          className="btn-cargar-bitacora"
          onClick={handleCargarBitacora}
        >
          <i className="fas fa-upload"></i> Cargar Bitácora
        </button>
      </div>

      <div className="bimestres-grid">
        {bimestres.map((bimestre) => {
          const estadoCalculado = bimestre.estado;
          const total = totalSemanas(bimestre.semanas);
          const aprobadasCount = aprobadas(bimestre.semanas);
          const pendientesCount = pendientes(bimestre.semanas);
          const correccionesCount = correcciones(bimestre.semanas);
          const borradoresCount = borradores(bimestre.semanas);
          const color = getColorEstadoBimestre(estadoCalculado);

          // Los bimestres completos también se pueden consultar (solo los próximos quedan bloqueados)
          const esActivo = estadoCalculado !== 'Próximo';

          return (
            <div 
              key={bimestre.id} 
              className={`bimestre-card ${esActivo ? 'activo' : 'inactivo'}`}
              style={{
                opacity: estadoCalculado === 'En proceso' ? 1 : esActivo ? 0.85 : 0.6,
                filter: estadoCalculado === 'En proceso' ? 'none' : 'grayscale(60%)',
                pointerEvents: esActivo ? 'auto' : 'none'
              }}
            >
              <div className="bimestre-header">
                <div className="bimestre-titulo">
                  <span className="bimestre-numero">{bimestre.nombre}</span>
                  <h3>{bimestre.nombre}</h3>
                </div>
                <span 
                  className={`bimestre-estado ${estadoCalculado.toLowerCase().replace(' ', '-')}`}
                  style={{ background: `${color}15`, color: color }}
                >
                  <i className={`fas ${
                    estadoCalculado === 'Completo' ? 'fa-check-circle' : 
                    estadoCalculado === 'En proceso' ? 'fa-spinner' : 
                    'fa-clock'
                  }`}></i>
                  {estadoCalculado}
                </span>
              </div>

              <div className="bimestre-body">
                {estadoCalculado === 'Próximo' ? (
                  <>
                    <p className="bimestre-descripcion">{bimestre.descripcion}</p>
                    <div className="bimestre-fechas">
                      <span><i className="fas fa-calendar-alt"></i> Inicio: {bimestre.fechaInicio}</span>
                      <span><i className="fas fa-calendar-check"></i> Fin: {bimestre.fechaFin}</span>
                    </div>
                    <button className="btn-ver-detalles-bimestre" style={{ background: '#9ca3af', cursor: 'not-allowed' }} disabled>
                      <i className="fas fa-eye"></i> Se activará el {bimestre.fechaInicio}
                    </button>
                  </>
                ) : (
                  <>
                    <p className="bimestre-descripcion">{bimestre.descripcion}</p>
                    <div className="bimestre-fechas">
                      <span><i className="fas fa-calendar-alt"></i> Inicio: {bimestre.fechaInicio}</span>
                      <span><i className="fas fa-calendar-check"></i> Fin: {bimestre.fechaFin}</span>
                    </div>
                    <div className="bimestre-stats">
                      <span className="stat-item" style={{ color: '#10b981' }}>
                        <i className="fas fa-check-circle"></i> {aprobadasCount} aprobadas
                      </span>
                      <span className="stat-item" style={{ color: '#f59e0b' }}>
                        <i className="fas fa-clock"></i> {pendientesCount} pendientes
                      </span>
                      <span className="stat-item" style={{ color: '#ef4444' }}>
                        <i className="fas fa-exclamation-circle"></i> {correccionesCount} con corrección
                      </span>
                      <span className="stat-item" style={{ color: '#6b7280' }}>
                        <i className="fas fa-pencil-alt"></i> {borradoresCount} borradores
                      </span>
                      <span className="stat-item" style={{ color: '#6b7280' }}>
                        <i className="fas fa-book"></i> {total} total
                      </span>
                    </div>
                    <div className="bimestre-progreso">
                      <div className="progreso-info">
                        <span className="progreso-label">Progreso de bitácoras</span>
                        <span className="progreso-porcentaje" style={{ color: color }}>
                          {bimestre.progreso}%
                        </span>
                      </div>
                      <div className="progreso-barra">
                        <div className="progreso-llenado" style={{ width: `${bimestre.progreso}%`, background: color }} />
                      </div>
                    </div>
                    <button 
                      className="btn-ver-detalles-bimestre"
                      onClick={() => esActivo && handleVerDetalles(bimestre)}
                      disabled={!esActivo}
                      style={{ 
                        background: esActivo ? '#3ca203' : '#9ca3af', 
                        cursor: esActivo ? 'pointer' : 'not-allowed',
                        opacity: esActivo ? 1 : 0.7
                      }}
                      title={esActivo ? 'Ver detalles' : 'Este bimestre no está activo'}
                    >
                      <i className="fas fa-eye"></i> 
                      {!esActivo
                        ? `Se activará el ${bimestre.fechaInicio}`
                        : estadoCalculado === 'Completo'
                          ? 'Ver bitácoras del bimestre'
                          : 'Ver detalles del bimestre'}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MisBitacoras;