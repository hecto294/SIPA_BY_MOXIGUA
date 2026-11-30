import os
import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, Field
from fastapi.responses import FileResponse, RedirectResponse
from pathlib import Path
from urllib.parse import urlparse
from fastapi import status, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from app.core.database import get_db
from app.core.security import get_current_user, require_role, require_aprendiz
from app.core.constants import Roles
from app.core.config import settings
from app.core.file_validation import validate_upload_file
from app.models import (
    Usuario, Bitacora, ProcesoEtapaProductiva, Ficha,
    BitacoraEvidencia, EvidenciaArchivo,
)

router = APIRouter(prefix="/bitacoras", tags=["Bitácoras"])


# ============================================================
# HELPER: Bimestre de una bitácora
# ============================================================
MAX_BIMESTRES = 3  # La etapa productiva dura 6 meses = 3 bimestres


def calcular_bimestre(periodo_reportado: Optional[str], fecha_inicio_proceso: Optional[date]) -> int:
    """
    Bimestre (1..3) de una bitácora, contado desde el inicio del proceso:
    meses 1-2 del proceso = bimestre 1, meses 3-4 = bimestre 2, meses 5-6 = bimestre 3.
    Si el proceso no tiene fecha de inicio se usa el bimestre del calendario.
    """
    try:
        anio, mes = (int(x) for x in (periodo_reportado or "").split("-")[:2])
    except Exception:
        return 1

    if fecha_inicio_proceso:
        meses_transcurridos = (anio - fecha_inicio_proceso.year) * 12 + (mes - fecha_inicio_proceso.month)
        bimestre = meses_transcurridos // 2 + 1
    else:
        bimestre = (mes - 1) // 2 + 1

    return max(1, min(bimestre, MAX_BIMESTRES))


# ============================================================
# HELPER: Serializar bitácora para el frontend
# ============================================================

def _serializar_bitacora(b: Bitacora, db: Session) -> dict:
    proceso = db.query(ProcesoEtapaProductiva).filter(
        ProcesoEtapaProductiva.id == b.proceso_id
    ).first()

    # Archivos adjuntos
    archivos = []
    relaciones = (
        db.query(BitacoraEvidencia)
        .filter(
            BitacoraEvidencia.bitacora_id == b.id,
            BitacoraEvidencia.is_active == True,
        )
        .all()
    )
    for rel in relaciones:
        archivo = db.query(EvidenciaArchivo).filter(
            EvidenciaArchivo.id == rel.evidencia_archivo_id
        ).first()
        if archivo:
            archivos.append({
                "id": archivo.id,
                "nombre": archivo.nombre_archivo,
                "ruta_objeto": archivo.ruta_objeto,
                "mime_type": archivo.mime_type,
                "tamano_bytes": archivo.tamano_bytes,
                "tipo": archivo.mime_type or "application/pdf",
            })

    # Bimestre (1, 2, 3) contado desde el inicio del proceso
    bimestre = calcular_bimestre(b.periodo_reportado, proceso.fecha_inicio if proceso else None)

    estado_val = b.estado.value if hasattr(b.estado, "value") else str(b.estado)

    return {
        "id": b.id,
        "proceso_id": b.proceso_id,
        "numero_bitacora": b.numero_bitacora,
        "periodo_reportado": b.periodo_reportado,
        "titulo": b.titulo,
        "contenido": b.contenido,
        "estado": estado_val,
        "fecha_envio": b.fecha_envio.isoformat() if b.fecha_envio else None,
        "fecha_revision": b.fecha_revision.isoformat() if b.fecha_revision else None,
        "instructor_retroalimentacion": b.instructor_retroalimentacion,
        "archivo_f147_url": b.archivo_f147_url,
        "bimestre": bimestre,
        "archivos": archivos,
        "aprendiz_id": proceso.aprendiz_id if proceso else None,
        "aprendiz_nombre": proceso.aprendiz_nombre if proceso else None,
        "aprendiz_email": proceso.aprendiz_email if proceso else None,
        "aprendiz_documento": proceso.aprendiz_documento if proceso else None,
        "ficha_id": proceso.ficha_id if proceso else None,
        "ficha_numero": proceso.ficha_numero if proceso else None,
        "is_active": b.is_active,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "updated_at": b.updated_at.isoformat() if b.updated_at else None,
    }


# ============================================================
# LISTADO CON FILTROS
# ============================================================

@router.get("/")
def get_bitacoras(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    proceso_id: Optional[int] = None,
    ficha_id: Optional[int] = None,
    aprendiz_id: Optional[int] = None,
    estado: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    query = db.query(Bitacora).filter(Bitacora.is_active == True)

    if current_user.rol_id == Roles.APRENDIZ:
        procesos = db.query(ProcesoEtapaProductiva).filter(
            ProcesoEtapaProductiva.aprendiz_id == current_user.id,
            ProcesoEtapaProductiva.is_active == True,
        ).all()
        proceso_ids = [p.id for p in procesos]
        query = query.filter(Bitacora.proceso_id.in_(proceso_ids))

    if proceso_id:
        query = query.filter(Bitacora.proceso_id == proceso_id)

    if ficha_id or aprendiz_id:
        procs_q = db.query(ProcesoEtapaProductiva).filter(
            ProcesoEtapaProductiva.is_active == True
        )
        if ficha_id:
            procs_q = procs_q.filter(ProcesoEtapaProductiva.ficha_id == ficha_id)
        if aprendiz_id:
            procs_q = procs_q.filter(ProcesoEtapaProductiva.aprendiz_id == aprendiz_id)
        proc_ids = [p.id for p in procs_q.all()]
        query = query.filter(Bitacora.proceso_id.in_(proc_ids))

    if estado:
        query = query.filter(Bitacora.estado == estado)

    bitacoras = query.order_by(Bitacora.created_at.desc()).offset(skip).limit(limit).all()
    return [_serializar_bitacora(b, db) for b in bitacoras]


# ============================================================
# BITÁCORAS POR FICHA (agrupadas por aprendiz)
# ============================================================

@router.get("/ficha/{ficha_id}")
def get_bitacoras_by_ficha(
    ficha_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    """Devuelve las bitácoras agrupadas por aprendiz para una ficha."""
    ficha = db.query(Ficha).filter(Ficha.id == ficha_id).first()
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha no encontrada")

    # Programa
    from app.models import ProgramaFormacion
    programa = db.query(ProgramaFormacion).filter(
        ProgramaFormacion.id == ficha.programa_id
    ).first()

    procesos = db.query(ProcesoEtapaProductiva).filter(
        ProcesoEtapaProductiva.ficha_id == ficha_id,
        ProcesoEtapaProductiva.is_active == True,
    ).all()

    aprendices_data = []
    for p in procesos:
        bitacoras = (
            db.query(Bitacora)
            .filter(Bitacora.proceso_id == p.id, Bitacora.is_active == True)
            .order_by(Bitacora.numero_bitacora.asc())
            .all()
        )

        aprendices_data.append({
            "aprendiz_id": p.aprendiz_id,
            "proceso_id": p.id,
            "nombre": p.aprendiz_nombre or "Sin nombre",
            "email": p.aprendiz_email or "—",
            "documento": p.aprendiz_documento or "—",
            "bitacoras": [_serializar_bitacora(b, db) for b in bitacoras],
            "total_bitacoras": len(bitacoras),
        })

    return {
        "ficha_id": ficha.id,
        "numero_ficha": ficha.numero_ficha,
        "programa": programa.nombre if programa else "",
        "aprendices": aprendices_data,
    }


# ============================================================
# BITÁCORAS POR APRENDIZ
# ============================================================

@router.get("/aprendiz/{aprendiz_id}")
def get_bitacoras_by_aprendiz(
    aprendiz_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    procesos = db.query(ProcesoEtapaProductiva).filter(
        ProcesoEtapaProductiva.aprendiz_id == aprendiz_id,
        ProcesoEtapaProductiva.is_active == True,
    ).all()

    proceso_ids = [p.id for p in procesos]
    if not proceso_ids:
        return []

    bitacoras = (
        db.query(Bitacora)
        .filter(Bitacora.proceso_id.in_(proceso_ids), Bitacora.is_active == True)
        .order_by(Bitacora.numero_bitacora.asc())
        .all()
    )

    return [_serializar_bitacora(b, db) for b in bitacoras]


# ============================================================
# DETALLE
# ============================================================

@router.get("/{bitacora_id}")
def get_bitacora(
    bitacora_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    bitacora = db.query(Bitacora).filter(Bitacora.id == bitacora_id).first()
    if not bitacora:
        raise HTTPException(status_code=404, detail="Bitácora no encontrada")
    return _serializar_bitacora(bitacora, db)


# ============================================================
# EVIDENCIAS
# ============================================================

@router.get("/{bitacora_id}/evidencias")
def get_evidencias_bitacora(
    bitacora_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
):
    bitacora = db.query(Bitacora).filter(Bitacora.id == bitacora_id).first()
    if not bitacora:
        raise HTTPException(status_code=404, detail="Bitácora no encontrada")

    relaciones = (
        db.query(BitacoraEvidencia)
        .filter(
            BitacoraEvidencia.bitacora_id == bitacora_id,
            BitacoraEvidencia.is_active == True,
        )
        .all()
    )

    resultado = []
    for rel in relaciones:
        archivo = db.query(EvidenciaArchivo).filter(
            EvidenciaArchivo.id == rel.evidencia_archivo_id
        ).first()
        if archivo:
            resultado.append({
                "id": archivo.id,
                "nombre": archivo.nombre_archivo,
                "ruta_objeto": archivo.ruta_objeto,
                "tipo_documento": archivo.tipo_documento,
                "mime_type": archivo.mime_type,
                "tamano_bytes": archivo.tamano_bytes,
            })
    return resultado


# ============================================================
# CRUD
# ============================================================

class BitacoraCreate(BaseModel):
    titulo: str = Field(..., min_length=3, max_length=200)
    contenido: str = Field(..., min_length=5)
    periodo_reportado: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}$", description="AAAA-MM")
    enviar: bool = False  # False = queda en BORRADOR


class BitacoraUpdate(BaseModel):
    titulo: Optional[str] = Field(None, min_length=3, max_length=200)
    contenido: Optional[str] = Field(None, min_length=5)
    periodo_reportado: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}$")
    enviar: bool = False  # True = pasa de BORRADOR / CON_OBSERVACIONES a ENVIADA


ESTADOS_EDITABLES = {"BORRADOR", "CON_OBSERVACIONES"}


def _estado_str(bitacora: Bitacora) -> str:
    return bitacora.estado.value if hasattr(bitacora.estado, "value") else str(bitacora.estado)


def _bitacora_del_aprendiz(db: Session, bitacora_id: int, aprendiz: Usuario) -> Bitacora:
    bitacora = (
        db.query(Bitacora)
        .join(ProcesoEtapaProductiva, ProcesoEtapaProductiva.id == Bitacora.proceso_id)
        .filter(Bitacora.id == bitacora_id, Bitacora.is_active == True)
        .first()
    )
    if not bitacora:
        raise HTTPException(status_code=404, detail="Bitácora no encontrada")
    if bitacora.proceso.aprendiz_id != aprendiz.id:
        raise HTTPException(status_code=403, detail="Esta bitácora no es tuya")
    return bitacora


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_bitacora(
    data: BitacoraCreate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    """Crea una bitácora del aprendiz. Por defecto queda en BORRADOR para seguir editándola."""
    proceso = db.query(ProcesoEtapaProductiva).filter(
        ProcesoEtapaProductiva.aprendiz_id == current_user.id,
        ProcesoEtapaProductiva.estado == "ACTIVO",
        ProcesoEtapaProductiva.is_active == True,
    ).first()
    if not proceso:
        raise HTTPException(status_code=400, detail="No tienes un proceso activo")

    # Siguiente número (incluye las eliminadas: hay restricción única proceso + número)
    ultimo = (
        db.query(Bitacora.numero_bitacora)
        .filter(Bitacora.proceso_id == proceso.id)
        .order_by(Bitacora.numero_bitacora.desc())
        .first()
    )
    numero = (ultimo[0] if ultimo else 0) + 1

    bitacora = Bitacora(
        proceso_id=proceso.id,
        numero_bitacora=numero,
        periodo_reportado=data.periodo_reportado or date.today().strftime("%Y-%m"),
        titulo=data.titulo.strip(),
        contenido=data.contenido.strip(),
        estado="ENVIADA" if data.enviar else "BORRADOR",
        fecha_envio=datetime.now(timezone.utc) if data.enviar else None,
        is_active=True,
    )
    db.add(bitacora)
    db.commit()
    db.refresh(bitacora)
    return _serializar_bitacora(bitacora, db)


@router.put("/{bitacora_id}")
def update_bitacora(
    bitacora_id: int,
    data: BitacoraUpdate,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    """Edita una bitácora en BORRADOR (o CON_OBSERVACIONES) y opcionalmente la envía."""
    bitacora = _bitacora_del_aprendiz(db, bitacora_id, current_user)
    if _estado_str(bitacora) not in ESTADOS_EDITABLES:
        raise HTTPException(
            status_code=400,
            detail="Solo puedes editar bitácoras en borrador o con observaciones",
        )

    if data.titulo is not None:
        bitacora.titulo = data.titulo.strip()
    if data.contenido is not None:
        bitacora.contenido = data.contenido.strip()
    if data.periodo_reportado is not None:
        bitacora.periodo_reportado = data.periodo_reportado
    if data.enviar:
        bitacora.estado = "ENVIADA"
        bitacora.fecha_envio = datetime.now(timezone.utc)

    db.commit()
    db.refresh(bitacora)
    return _serializar_bitacora(bitacora, db)


@router.post("/{bitacora_id}/enviar")
def enviar_bitacora(
    bitacora_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    """Envía al instructor una bitácora en BORRADOR o CON_OBSERVACIONES (pasa a ENVIADA)."""
    bitacora = _bitacora_del_aprendiz(db, bitacora_id, current_user)
    if _estado_str(bitacora) not in ESTADOS_EDITABLES:
        raise HTTPException(status_code=400, detail="Esta bitácora ya fue enviada")
    bitacora.estado = "ENVIADA"
    bitacora.fecha_envio = datetime.now(timezone.utc)
    db.commit()
    db.refresh(bitacora)
    return _serializar_bitacora(bitacora, db)


@router.delete("/{bitacora_id}")
def delete_bitacora(
    bitacora_id: int,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    """El aprendiz solo puede eliminar sus bitácoras en borrador."""
    bitacora = _bitacora_del_aprendiz(db, bitacora_id, current_user)
    if _estado_str(bitacora) != "BORRADOR":
        raise HTTPException(status_code=400, detail="Solo puedes eliminar bitácoras en borrador")
    bitacora.is_active = False
    bitacora.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return {"message": "Bitácora eliminada exitosamente"}


@router.post("/{bitacora_id}/evidencias", status_code=status.HTTP_201_CREATED)
async def subir_evidencias_pdf(
    bitacora_id: int,
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_aprendiz),
):
    """Adjunta evidencias en PDF a una bitácora del aprendiz."""
    bitacora = _bitacora_del_aprendiz(db, bitacora_id, current_user)
    if _estado_str(bitacora) not in ESTADOS_EDITABLES:
        raise HTTPException(status_code=400, detail="La bitácora ya fue enviada; no se pueden agregar evidencias")

    carpeta = Path(settings.UPLOAD_DIR) / "bitacoras" / str(bitacora.id)
    carpeta.mkdir(parents=True, exist_ok=True)

    # Primero se validan todos; si uno falla no se guarda ninguno
    leidos = []
    for f in files:
        validate_upload_file(
            f,
            max_size_mb=settings.MAX_UPLOAD_SIZE_MB,
            allowed_mime_types={"application/pdf"},
            allowed_extensions={".pdf"},
        )
        contenido = await f.read()
        if not contenido.startswith(b"%PDF"):
            raise HTTPException(status_code=400, detail=f"{f.filename} no es un PDF válido")
        leidos.append((f, contenido))

    guardadas = []
    for f, contenido in leidos:
        destino = carpeta / f"{uuid.uuid4().hex}.pdf"
        destino.write_bytes(contenido)

        evidencia = EvidenciaArchivo(
            nombre_archivo=os.path.basename(f.filename or "evidencia.pdf"),
            ruta_objeto=str(destino),
            mime_type="application/pdf",
            tamano_bytes=len(contenido),
            tipo_documento="Evidencia bitácora",
            uploaded_by=current_user.id,
        )
        db.add(evidencia)
        db.flush()
        db.add(BitacoraEvidencia(bitacora_id=bitacora.id, evidencia_archivo_id=evidencia.id, is_active=True))
        guardadas.append({"id": evidencia.id, "nombre": evidencia.nombre_archivo})

    db.commit()
    return {"message": f"{len(guardadas)} evidencia(s) adjuntada(s)", "evidencias": guardadas}


@router.get("/evidencias/{evidencia_id}/descargar")
async def descargar_evidencia(
    evidencia_id: int,
    inline: bool = False,
    db: Session = Depends(get_db),
):
    """
    RF-083: Descargar los archivos de una bitácora.
    Sirve el archivo físico almacenado en el servidor.
    """
    evidencia = db.query(EvidenciaArchivo).filter(EvidenciaArchivo.id == evidencia_id).first()
    if not evidencia:
        raise HTTPException(status_code=404, detail="Evidencia no encontrada")

    # Si es un enlace (RF-065), redirigir a la URL
    if evidencia.enlace_url:
        return RedirectResponse(url=evidencia.enlace_url)

    # Si es un archivo físico, servirlo
    ruta_archivo = Path(evidencia.ruta_objeto)
    if not ruta_archivo.exists():
        raise HTTPException(status_code=404, detail="El archivo físico no existe en el servidor")

    return FileResponse(
        path=ruta_archivo,
        filename=evidencia.nombre_archivo,
        media_type=evidencia.mime_type or 'application/octet-stream',
        content_disposition_type="inline" if inline else "attachment",
    )


class EvaluacionBitacora(BaseModel):
    estado: str = Field(..., pattern="^(APROBADA|CON_OBSERVACIONES)$")
    retroalimentacion: Optional[str] = Field(None, max_length=2000)


def _bitacora_para_revisar(db: Session, bitacora_id: int, usuario: Usuario) -> Bitacora:
    """Bitácora activa que el usuario puede revisar (instructor del proceso, coordinador o admin)."""
    bitacora = db.query(Bitacora).filter(Bitacora.id == bitacora_id, Bitacora.is_active == True).first()
    if not bitacora:
        raise HTTPException(status_code=404, detail="Bitácora no encontrada")
    if usuario.rol_id == Roles.INSTRUCTOR and bitacora.proceso.instructor_id != usuario.id:
        raise HTTPException(status_code=403, detail="Esta bitácora no es de un aprendiz suyo")
    return bitacora


@router.patch("/{bitacora_id}/evaluar")
def evaluar_bitacora(
    bitacora_id: int,
    data: EvaluacionBitacora,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(Roles.ADMIN, Roles.COORDINADOR, Roles.INSTRUCTOR)),
):
    """
    RF-081: el instructor aprueba una bitácora enviada o la devuelve con observaciones.
    Al devolverla (CON_OBSERVACIONES) la retroalimentación es obligatoria y el aprendiz
    puede corregirla y reenviarla.
    """
    bitacora = _bitacora_para_revisar(db, bitacora_id, current_user)
    if _estado_str(bitacora) not in ("ENVIADA", "CON_OBSERVACIONES"):
        raise HTTPException(status_code=400, detail="Solo se pueden evaluar bitácoras enviadas por el aprendiz")

    retro = (data.retroalimentacion or "").strip()
    if data.estado == "CON_OBSERVACIONES" and len(retro) < 5:
        raise HTTPException(status_code=422, detail="Escriba la observación para devolver la bitácora (mínimo 5 caracteres)")

    bitacora.estado = data.estado
    if retro:
        bitacora.instructor_retroalimentacion = retro
    bitacora.fecha_revision = datetime.now(timezone.utc)
    db.commit()
    db.refresh(bitacora)
    return _serializar_bitacora(bitacora, db)


@router.patch("/{bitacora_id}/observacion", status_code=200)
async def actualizar_observacion(
    bitacora_id: int,
    observacion: str,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(require_role(Roles.ADMIN, Roles.COORDINADOR, Roles.INSTRUCTOR)),
):
    """
    Registra o actualiza la observación del instructor sin cambiar el estado de la bitácora.
    Antes escribía en un atributo inexistente (bitacora.observacion) y no guardaba nada.
    """
    bitacora = _bitacora_para_revisar(db, bitacora_id, current_user)
    texto = (observacion or "").strip()
    if not texto:
        raise HTTPException(status_code=422, detail="La observación no puede estar vacía")

    bitacora.instructor_retroalimentacion = texto
    bitacora.fecha_revision = datetime.now(timezone.utc)
    db.commit()
    db.refresh(bitacora)

    return {"message": "Observación actualizada correctamente", "bitacora_id": bitacora_id, "observacion": texto}
