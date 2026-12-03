import React from 'react';
import { Link } from 'react-router-dom';

const PoliticaDatos = () => (
  <main style={{ maxWidth: 920, margin: '36px auto', padding: 28, background: '#fff', borderRadius: 14, boxShadow: '0 8px 30px #0f172a12', color: '#1f2937', lineHeight: 1.65 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
      <div><span style={{ color: '#15803d', fontWeight: 700 }}>SIPA · PRIVACIDAD</span><h1 style={{ margin: '6px 0' }}>Política de tratamiento de datos personales</h1><p style={{ color: '#64748b', marginTop: 0 }}>Versión 1.0 · 1 de diciembre de 2026</p></div>
      <Link to="/login" style={{ color: '#15803d', fontWeight: 700 }}>Volver al inicio de sesión</Link>
    </div>
    <p>Esta política informa cómo SIPA trata los datos personales de aprendices, instructores y demás usuarios, de acuerdo con la Ley 1581 de 2012 y su reglamentación aplicable, incluido el Decreto 1377 de 2013.</p>
    <h2>1. Responsable del tratamiento</h2><p>El responsable institucional del tratamiento es el Servicio Nacional de Aprendizaje – SENA, a través de la dependencia o centro de formación que administra el proceso. Para consultas y reclamos, el titular podrá dirigirse al Centro de Formación y solicitar que su petición sea remitida al área institucional encargada de protección de datos personales.</p>
    <h2>2. Datos tratados</h2><p>Se podrán tratar datos de identificación y contacto, información académica y de formación, datos relacionados con la etapa productiva, seguimiento, bitácoras, evidencias y documentos aportados al sistema.</p>
    <h2>3. Finalidades</h2><ul><li>Gestionar usuarios, fichas y procesos de etapa productiva.</li><li>Realizar seguimiento académico y administrativo.</li><li>Registrar, revisar y conservar bitácoras, observaciones y evidencias.</li><li>Enviar notificaciones relacionadas con el servicio.</li><li>Atender consultas, solicitudes y reclamos de los titulares.</li></ul>
    <h2>4. Derechos del titular</h2><p>El titular puede conocer, actualizar y rectificar sus datos; solicitar prueba de la autorización; conocer el uso dado a sus datos; presentar consultas o reclamos; y solicitar la revocatoria de la autorización o supresión cuando sea procedente conforme a la ley.</p>
    <h2>5. Autorización</h2><p>Al registrar o cargar un aprendiz, el sistema debe conservar constancia de la autorización, su fecha y la versión de esta política. La autorización debe ser previa, expresa e informada, salvo las excepciones legales.</p>
    <h2>6. Seguridad y conservación</h2><p>SIPA debe limitar el acceso a usuarios autorizados, aplicar controles de seguridad y conservar la información durante el tiempo necesario para cumplir las finalidades institucionales y los deberes legales o archivísticos.</p>
    <h2>7. Consultas y reclamos</h2><p>Las consultas y reclamos pueden presentarse ante el Centro de Formación correspondiente, indicando nombre, medio de contacto, descripción de la solicitud y datos necesarios para identificar el registro. La dependencia responsable de protección de datos del SENA dará trámite conforme a los términos legales.</p>
    <p style={{ background: '#f0fdf4', borderLeft: '4px solid #16a34a', padding: 14, borderRadius: 8 }}><strong>Importante:</strong> esta política debe ser validada y completada por el responsable institucional del SENA antes de su puesta en producción, especialmente en lo referente a los canales oficiales de atención, dirección y correo de contacto.</p>
  </main>
);
export default PoliticaDatos;
