// src/modules/instructor/utils/reuniones.js
// Utilidades compartidas por Seguimientos.jsx y DetalleSeguimiento.jsx
import Swal from 'sweetalert2';
import { seguimientoService } from '@/core/services/seguimientoService';

export const NOMBRE_MOMENTO = {
  MOMENTO_1_INICIAL: 'Momento 1 - Inicial',
  MOMENTO_2_PARCIAL: 'Momento 2 - Parcial',
  MOMENTO_3_FINAL: 'Momento 3 - Final',
};

export const formatearFechaHora = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};

// ISO -> valor para <input type="datetime-local"> (YYYY-MM-DDTHH:mm, hora local)
const aInputLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const estadoReunion = (r) => {
  if (r.fecha_realizada) return { texto: 'Realizada', color: '#10b981' };
  if (new Date(r.fecha_programada) < new Date()) return { texto: 'Vencida', color: '#ef4444' };
  return { texto: 'Programada', color: '#f59e0b' };
};

const escapar = (txt) =>
  String(txt || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Abre el formulario de edición. Devuelve la reunión actualizada o null si se cancela. */
export const editarReunion = async (reunion) => {
  const { value } = await Swal.fire({
    title: 'Editar reunión de seguimiento',
    html: `
      <div style="text-align:left">
        <p style="margin:0 0 10px;color:#6b7280;font-size:13px">${NOMBRE_MOMENTO[reunion.momento] || reunion.momento}</p>
        <label style="font-size:13px;font-weight:600">Fecha programada *</label>
        <input id="rs-programada" type="datetime-local" class="swal2-input" style="margin:4px 0 12px;width:100%" />
        <label style="font-size:13px;font-weight:600">Fecha realizada</label>
        <input id="rs-realizada" type="datetime-local" class="swal2-input" style="margin:4px 0 4px;width:100%" />
        <p style="font-size:12px;color:#6b7280;margin:0 0 12px">Déjala vacía si la reunión aún no se ha realizado.</p>
        <label style="font-size:13px;font-weight:600">Enlace del F023 (evidencia)</label>
        <input id="rs-f023" type="url" class="swal2-input" style="margin:4px 0 12px;width:100%" placeholder="https://..." />
        <label style="font-size:13px;font-weight:600">Observaciones</label>
        <textarea id="rs-obs" class="swal2-textarea" style="margin:4px 0;width:100%" maxlength="1000">${escapar(reunion.observaciones)}</textarea>
      </div>`,
    didOpen: () => {
      document.getElementById('rs-programada').value = aInputLocal(reunion.fecha_programada);
      document.getElementById('rs-realizada').value = aInputLocal(reunion.fecha_realizada);
      document.getElementById('rs-f023').value = reunion.archivo_f023_url || '';
    },
    showCancelButton: true,
    confirmButtonText: 'Guardar cambios',
    cancelButtonText: 'Cancelar',
    confirmButtonColor: '#3ca203',
    focusConfirm: false,
    width: '520px',
    preConfirm: () => {
      const programada = document.getElementById('rs-programada').value;
      const realizada = document.getElementById('rs-realizada').value;
      const f023 = document.getElementById('rs-f023').value.trim();
      const observaciones = document.getElementById('rs-obs').value.trim();

      if (!programada) {
        Swal.showValidationMessage('La fecha programada es obligatoria');
        return false;
      }
      if (realizada && realizada < programada) {
        Swal.showValidationMessage('La fecha realizada no puede ser anterior a la programada');
        return false;
      }
      if (realizada && !f023 && !reunion.evidencia_archivo_id) {
        Swal.showValidationMessage('Para marcarla como realizada agrega el enlace del F023');
        return false;
      }
      if (f023 && !/^https?:\/\//i.test(f023)) {
        Swal.showValidationMessage('El enlace debe empezar por http:// o https://');
        return false;
      }
      const payload = {
        fecha_programada: `${programada}:00`,
        observaciones: observaciones || null,
      };
      if (realizada) payload.fecha_realizada = `${realizada}:00`;
      if (f023) payload.archivo_f023_url = f023;
      return payload;
    },
  });

  if (!value) return null;
  try {
    const actualizada = await seguimientoService.updateReunion(reunion.id, value);
    Swal.fire({ icon: 'success', title: 'Reunión actualizada', timer: 1500, showConfirmButton: false });
    return actualizada;
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'No se pudo actualizar', text: err.message, confirmButtonColor: '#dc2626' });
    return null;
  }
};

/** Pide confirmación y elimina (borrado lógico). Devuelve true si se eliminó. */
export const eliminarReunion = async (reunion) => {
  const { isConfirmed } = await Swal.fire({
    title: '¿Eliminar reunión?',
    text: `${NOMBRE_MOMENTO[reunion.momento] || reunion.momento} del ${formatearFechaHora(reunion.fecha_programada)}`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
    confirmButtonColor: '#dc2626',
  });
  if (!isConfirmed) return false;
  try {
    await seguimientoService.deleteReunion(reunion.id);
    Swal.fire({ icon: 'success', title: 'Reunión eliminada', timer: 1500, showConfirmButton: false });
    return true;
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'No se pudo eliminar', text: err.message, confirmButtonColor: '#dc2626' });
    return false;
  }
};
