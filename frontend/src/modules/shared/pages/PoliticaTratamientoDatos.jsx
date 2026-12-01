import React from 'react';
import { useNavigate } from 'react-router-dom';

const PoliticaTratamientoDatos = () => {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 20px 60px', fontFamily: 'system-ui, sans-serif', color: '#1f2937', lineHeight: 1.6 }}>
      <button
        onClick={() => navigate(-1)}
        style={{ background: 'transparent', border: '1px solid #d1d5db', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', marginBottom: 20 }}
      >
        ← Volver
      </button>

      <h1 style={{ color: '#166534', marginBottom: 8 }}>Política de Tratamiento de Datos Personales</h1>
      <p style={{ color: '#6b7280', marginTop: 0 }}>Sistema SIPA — Seguimiento de Etapa Productiva · SENA</p>

      <section style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>1. Responsable del tratamiento</h2>
        <p>
          El <strong>Servicio Nacional de Aprendizaje – SENA</strong>, a través del centro de formación
          y del equipo de coordinación de etapa productiva, es el responsable del tratamiento de los
          datos personales recolectados en SIPA.
        </p>
        <p>
          <strong>Canal de consultas y reclamos (habeas data):</strong><br />
          Correo: <a href="mailto:protecciondatos@sena.edu.co">protecciondatos@sena.edu.co</a><br />
          También puede dirigirse al Coordinador de Etapa Productiva de su centro de formación.
        </p>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>2. Datos que se recolectan</h2>
        <ul>
          <li>Datos de identificación: nombres, apellidos, tipo y número de documento.</li>
          <li>Datos de contacto: correo electrónico, teléfono.</li>
          <li>Datos académicos: ficha, programa, centro, bitácoras, evidencias, seguimientos.</li>
          <li>Datos de etapa productiva: empresa, alternativa, fechas de inicio/fin.</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>3. Finalidad del tratamiento</h2>
        <ul>
          <li>Gestionar el proceso de etapa productiva de los aprendices.</li>
          <li>Registrar, revisar y aprobar bitácoras, evidencias y seguimientos.</li>
          <li>Generar reportes e indicadores de gestión académica.</li>
          <li>Comunicar novedades, alertas y requerimientos del proceso formativo.</li>
          <li>Cumplir obligaciones legales y de auditoría institucional.</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>4. Base legal</h2>
        <p>
          El tratamiento se realiza conforme a la <strong>Ley 1581 de 2012</strong>, el
          <strong> Decreto 1377 de 2013</strong> y demás normas de protección de datos
          personales en Colombia, con autorización del titular y/o en virtud de la
          relación formativa con el SENA.
        </p>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>5. Derechos del titular</h2>
        <p>Usted puede ejercer en cualquier momento los derechos de:</p>
        <ul>
          <li>Conocer, actualizar y rectificar sus datos personales.</li>
          <li>Solicitar prueba de la autorización otorgada.</li>
          <li>Ser informado sobre el uso que se ha dado a sus datos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li>
          <li>Revocar la autorización y/o solicitar la supresión del dato cuando proceda.</li>
        </ul>
        <p>
          Para ejercerlos, envíe su solicitud al correo de consultas y reclamos indicado arriba.
        </p>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>6. Seguridad</h2>
        <p>
          SIPA implementa medidas técnicas y organizativas para proteger la información personal
          (control de acceso por roles, autenticación, registros de auditoría, entre otros).
        </p>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18, color: '#166534' }}>7. Vigencia</h2>
        <p>
          Los datos se conservarán mientras exista la relación formativa y durante el tiempo
          adicional que exijan las normas de archivo y retención documental del SENA.
        </p>
      </section>

      <p style={{ marginTop: 36, fontSize: 13, color: '#6b7280' }}>
        Última actualización: diciembre 2025 · Cumplimiento RNF-056 (Ley 1581 de 2012 / Decreto 1377 de 2013)
      </p>
    </div>
  );
};

export default PoliticaTratamientoDatos;
