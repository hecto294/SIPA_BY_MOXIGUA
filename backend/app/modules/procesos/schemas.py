from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models import (
    EstadoProceso,
    EstadoSofia,
    EstadoDocumento,
    TipoNovedad,
    EstadoMedidaFormativa,
    EstadoCorreoDesercion,
)


# ================== Proceso Etapa Productiva ==================
class ProcesoBase(BaseModel):
    aprendiz_id: int
    ficha_id: int
    modalidad_id: Optional[int] = None
    empresa_id: Optional[int] = None
    coordinador_empresa_id: Optional[int] = None
    instructor_id: int
    fecha_inicio: date
    fecha_fin: date
    observaciones: Optional[str] = Field(None, max_length=1000)


class ProcesoCreate(BaseModel):
    aprendiz_id: int
    ficha_id: int
    modalidad_id: int
    empresa_id: Optional[int] = None
    coordinador_empresa_id: Optional[int] = None
    instructor_id: int
    fecha_inicio: date
    fecha_fin: date
    observaciones: Optional[str] = Field(None, max_length=1000)


class ProcesoUpdate(BaseModel):
    empresa_id: Optional[int] = None
    coordinador_empresa_id: Optional[int] = None
    instructor_id: Optional[int] = None
    modalidad_id: Optional[int] = None
    fecha_inicio: Optional[date] = None
    fecha_fin: Optional[date] = None
    estado: Optional[EstadoProceso] = None
    estado_sofia: Optional[EstadoSofia] = None
    nota_empresa: Optional[float] = Field(None, ge=0, le=10)
    nota_instructor: Optional[float] = Field(None, ge=0, le=10)
    observaciones: Optional[str] = Field(None, max_length=1000)
    is_active: Optional[bool] = None


class ProcesoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    aprendiz_id: int
    ficha_id: int
    modalidad_id: Optional[int] = None
    empresa_id: Optional[int] = None
    coordinador_empresa_id: Optional[int] = None
    instructor_id: int
    fecha_inicio: date
    fecha_fin: date
    estado: EstadoProceso
    estado_sofia: EstadoSofia
    nota_empresa: Optional[float] = None
    nota_instructor: Optional[float] = None
    observaciones: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    aprendiz_nombre: Optional[str] = None
    aprendiz_email: Optional[str] = None
    aprendiz_documento: Optional[str] = None
    aprendiz_telefono: Optional[str] = None
    empresa_nombre: Optional[str] = None
    arl: Optional[str] = None
    ficha_numero: Optional[str] = None
    modalidad_nombre: Optional[str] = None
    programa_nombre: Optional[str] = None


# ================== Checklist Documental ==================
class ChecklistDocumentoBase(BaseModel):
    tipo_documento: str = Field(..., min_length=2, max_length=50)
    estado: EstadoDocumento = EstadoDocumento.PENDIENTE
    evidencia_archivo_id: Optional[int] = None


class ChecklistDocumentoCreate(ChecklistDocumentoBase):
    pass


class ChecklistDocumentoUpdate(BaseModel):
    tipo_documento: Optional[str] = Field(None, min_length=2, max_length=50)
    estado: Optional[EstadoDocumento] = None
    evidencia_archivo_id: Optional[int] = None
    is_active: Optional[bool] = None


class ChecklistDocumentoOut(ChecklistDocumentoBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    proceso_id: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None


# ================== Evaluación Final ==================
class EvaluacionFinalUpdate(BaseModel):
    estado_sofia: Optional[EstadoSofia] = None
    nota_empresa: Optional[float] = Field(None, ge=0, le=10)
    nota_instructor: Optional[float] = Field(None, ge=0, le=10)
    estado: Optional[EstadoProceso] = None
    observaciones: Optional[str] = Field(None, max_length=1000)


class EvaluacionFinalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    estado_sofia: EstadoSofia
    nota_empresa: Optional[float] = None
    nota_instructor: Optional[float] = None
    estado: EstadoProceso
    observaciones: Optional[str] = None


# ================== Novedades de Proceso ==================
class NovedadProcesoBase(BaseModel):
    tipo_novedad: TipoNovedad
    fecha_novedad: Optional[date] = None          # Opcional → backend pone hoy si no viene
    descripcion: str = Field(..., min_length=5, max_length=2000)
    documento_soporte_url: Optional[str] = None


class NovedadProcesoCreate(NovedadProcesoBase):
    pass


class NovedadProcesoUpdate(BaseModel):
    tipo_novedad: Optional[TipoNovedad] = None
    fecha_novedad: Optional[date] = None
    descripcion: Optional[str] = Field(None, min_length=5, max_length=2000)
    documento_soporte_url: Optional[str] = None
    is_active: Optional[bool] = None


class NovedadProcesoOut(NovedadProcesoBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    proceso_id: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    # ================== Avance de Proceso ==================
class ProcesoAvance(BaseModel):
    proceso_id: int
    avance: float
    momentos_completados: int
    total_momentos: int


# ================== Medidas formativas y correos de deserción ==================
class MedidasFormativasUpdate(BaseModel):
    llamado_atencion_estado: Optional[EstadoMedidaFormativa] = None
    plan_mejoramiento_estado: Optional[EstadoMedidaFormativa] = None
    correo_desercion_1_estado: Optional[EstadoCorreoDesercion] = None
    correo_desercion_2_estado: Optional[EstadoCorreoDesercion] = None
    fecha_llamado_atencion: Optional[date] = None
    fecha_plan_mejoramiento: Optional[date] = None
    fecha_correo_desercion_1: Optional[date] = None
    fecha_correo_desercion_2: Optional[date] = None
    observaciones: Optional[str] = Field(None, max_length=2000)


class MedidasFormativasOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    proceso_id: int
    llamado_atencion_estado: str = "PENDIENTE"
    plan_mejoramiento_estado: str = "PENDIENTE"
    correo_desercion_1_estado: str = "NO_APLICA"
    correo_desercion_2_estado: str = "NO_APLICA"
    fecha_llamado_atencion: Optional[date] = None
    fecha_plan_mejoramiento: Optional[date] = None
    fecha_correo_desercion_1: Optional[date] = None
    fecha_correo_desercion_2: Optional[date] = None
    observaciones: Optional[str] = None
    updated_at: Optional[datetime] = None
