from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    apellido: str
    email: str  # más tolerante en listados
    tipo_documento: Optional[str] = None
    documento_identidad: Optional[str] = None
    telefono: Optional[str] = None
    avatar_url: Optional[str] = None
    rol_id: int
    is_active: bool
    preferencias_ui: Optional[dict] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    @field_validator("preferencias_ui", mode="before")
    @classmethod
    def _preferencias_por_defecto(cls, v):
        return v if isinstance(v, dict) else {}


class UsuarioConRol(UsuarioOut):
    rol_nombre: Optional[str] = None


class PreferenciasUpdate(BaseModel):
    preferencias_ui: dict


class UsuarioFilter(BaseModel):
    search: Optional[str] = None
    rol_id: Optional[int] = None
    is_active: Optional[bool] = True
    skip: int = 0
    limit: int = 100


class UsuarioListResponse(BaseModel):
    total: int
    items: List[UsuarioOut]


# ============================================================
# CARGA MASIVA
# ============================================================
class ErrorFilaBulk(BaseModel):
    fila: int
    error: str
    data: dict = {}


class AdvertenciaFilaBulk(BaseModel):
    fila: int
    advertencia: str
    email: Optional[str] = None


class ResultadoBulkUpload(BaseModel):
    total: int
    exitosos: int
    fallidos: int
    advertencias: int = 0
    errores: List[ErrorFilaBulk] = []
    detalle_advertencias: List[AdvertenciaFilaBulk] = []


class BulkUploadResponse(BaseModel):
    message: str
    filename: str
    resultados: ResultadoBulkUpload
    filas_insertadas: Optional[int] = None
    filas_con_advertencia: Optional[int] = None
    filas_rechazadas: Optional[int] = None
    detalle_advertencias: Optional[List] = None
    detalle_rechazadas: Optional[List] = None
    total_filas: Optional[int] = None


# ============================================================
# REGISTRO DE APRENDIZ (COORDINADOR)  ← de fix/tareas-pendientes
# ============================================================
class RegistrarAprendizRequest(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    apellido: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    ficha_id: int
    jornada: Optional[str] = Field(None, max_length=50)
    instructor_id: Optional[int] = None
    modalidad_id: Optional[int] = None
    fecha_inicio: Optional[date] = None




# ============================================================
# Clases de Roles
# ============================================================
class RolBase(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=50)
    descripcion: Optional[str] = Field(None, max_length=255)
    is_active: Optional[bool] = True


class RolCreate(RolBase):
    pass


class RolUpdate(BaseModel):
    nombre: Optional[str] = Field(None, min_length=2, max_length=50)
    descripcion: Optional[str] = Field(None, max_length=255)
    is_active: Optional[bool] = None


class RolOut(RolBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ============================================================
# Clases de Usuario (Create / Update)
# ============================================================
class UsuarioCreate(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    apellido: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=150)
    tipo_documento: Optional[str] = None
    documento_identidad: Optional[str] = None
    telefono: Optional[str] = None
    password: str = Field(..., min_length=6)
    rol_id: int
    is_active: Optional[bool] = True
    preferencias_ui: Optional[dict] = None


class UsuarioUpdate(BaseModel):
    nombre: Optional[str] = Field(None, min_length=2, max_length=100)
    apellido: Optional[str] = Field(None, min_length=2, max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    tipo_documento: Optional[str] = None
    documento_identidad: Optional[str] = None
    telefono: Optional[str] = None
    password: Optional[str] = Field(None, min_length=6)
    rol_id: Optional[int] = None
    is_active: Optional[bool] = None
    avatar_url: Optional[str] = None
    preferencias_ui: Optional[dict] = None


# ============================================================
# Respuesta de registrar aprendiz
# ============================================================
class RegistrarAprendizResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    usuario: UsuarioOut
    proceso_id: int
    ficha_id: int
    ficha_numero: str
    jornada: Optional[str] = None
    message: str

def validar_fortaleza_password(v: str) -> str:
    """Valida que la contraseña tenga al menos 8 caracteres,
    una mayúscula, una minúscula y un número."""
    if not v or len(v) < 8:
        raise ValueError("La contraseña debe tener al menos 8 caracteres")
    if not any(c.isupper() for c in v):
        raise ValueError("La contraseña debe tener al menos una mayúscula")
    if not any(c.islower() for c in v):
        raise ValueError("La contraseña debe tener al menos una minúscula")
    if not any(c.isdigit() for c in v):
        raise ValueError("La contraseña debe tener al menos un número")
    return v
