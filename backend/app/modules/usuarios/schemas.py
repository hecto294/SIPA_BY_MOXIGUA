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