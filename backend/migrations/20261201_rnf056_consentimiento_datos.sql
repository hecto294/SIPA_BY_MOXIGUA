-- RNF-056: evidencia de autorización de tratamiento de datos personales
ALTER TABLE etapa_productiva.usuarios
  ADD COLUMN IF NOT EXISTS consentimiento_datos BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS fecha_consentimiento_datos TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS version_politica_datos VARCHAR(20) NULL;
