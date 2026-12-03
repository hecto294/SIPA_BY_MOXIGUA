# Reflexión comparativa de backends — SIPA

## Contexto

La lista de chequeo de T6 pide comparar los cuatro backends construidos a lo largo del programa. **SIPA tiene un solo backend**: el proyecto comenzó en T5 y no pasó por los trimestres en que se construyeron los backends anteriores. Por eso esta reflexión compara el backend que construimos (FastAPI) con los otros dos del stack de referencia del programa (Express y Spring Boot), según lo que vivimos en SIPA. El 4.° backend queda planeado para T7 en la [visión de cierre](vision-cierre-t6-t7.md).

## Backend construido

| Aspecto | SIPA |
|---|---|
| Tecnología | Python 3.12, FastAPI 0.115, SQLAlchemy 2.1, Pydantic 2, Alembic |
| Base de datos | PostgreSQL 16, esquema `etapa_productiva`, 24 tablas, 7 migraciones |
| Responsabilidad | Toda la lógica de negocio: autenticación y roles, procesos de etapa productiva, bitácoras, seguimientos, novedades, charlas, certificados, reportes, importación masiva y notificaciones |
| Estructura | 24 módulos con la misma forma: `router` (HTTP) → `crud`/`services` (lógica) → `schemas` (validación) |
| Pruebas | 60 pruebas pytest (45 % total, 93 % en autenticación) y 29 casos de API en Postman |

## Comparación

| Criterio | FastAPI (SIPA) | Express (Node.js) | Spring Boot (Java) |
|---|---|---|---|
| Validación de datos | Automática con Pydantic: el esquema valida y responde 422 sin código extra. La política de contraseñas es un solo validador reutilizado en registro, recuperación y cambio | Manual o con librerías (Joi, Zod) que hay que conectar en cada ruta | Anotaciones de Bean Validation (`@NotNull`, `@Size`); robusto pero más verboso |
| Documentación de la API | Swagger en `/docs` generado del código, sin configuración extra | Hay que escribirla o mantener anotaciones (swagger-jsdoc) | Springdoc la genera, con dependencia y anotaciones |
| Autenticación y roles | JWT con `python-jose` y la dependencia `require_role(...)` en cada ruta: corto y fácil de leer | Middleware propio o Passport; flexible pero cada equipo lo arma distinto | Spring Security: el más completo, pero con la curva más alta |
| Acceso a datos | SQLAlchemy 2 + Alembic: migraciones versionadas y consultas en Python o SQL | Prisma, Sequelize o TypeORM; buen soporte para MongoDB (NoSQL) | JPA/Hibernate: muy maduro, pero oculta el SQL y cuesta depurarlo |
| Pruebas | pytest con fixtures, `TestClient` y transacciones que se revierten; fácil de aislar | Jest/Vitest + Supertest; similar a nuestro frontend | JUnit + MockMvc; potente pero lento de arrancar |
| Rendimiento | Asíncrono (ASGI/uvicorn), suficiente para la carga de un centro de formación | Muy bueno para muchas peticiones de entrada y salida | Muy bueno en cargas altas; consume más memoria |
| Curva para el equipo | Baja: el equipo ya conocía Python | Baja: mismo lenguaje que el frontend React | Alta: Java, anotaciones y configuración |
| Tamaño del contenedor | Imagen `python:3.12-slim` | Imagen `node` liviana | Necesita JVM; imagen más pesada |

## Por qué FastAPI fue la elección correcta para SIPA

1. **La mayor parte de SIPA es validación de formularios y reglas por rol.** Pydantic y `require_role` resolvieron eso con poco código, y los errores 422 llegan al frontend con un mensaje legible.
2. **Swagger automático** nos permitió probar la API sin el frontend y armar la colección Postman a partir de él.
3. **pytest** hizo posible aislar las pruebas con transacciones (DEF-03) y simular el correo con mocks.
4. El equipo ya trabajaba en Python, así que el tiempo se fue en los requerimientos y no en aprender el framework.

## Qué haríamos distinto

- Tipar las respuestas con `response_model` en todos los endpoints desde el inicio: solo 101 de 182 lo tienen; los demás devuelven diccionarios armados a mano y Swagger no documenta bien su respuesta.
- Usar las migraciones de Alembic desde el primer día y no crear tablas al arrancar, que fue lo que hicimos hasta noviembre.
- Escribir las pruebas de cada módulo al construirlo: los módulos grandes (usuarios, reportes, importación) quedaron con poca cobertura.

## Qué aporta cada tecnología a un 4.° backend (T7)

| Opción | Responsabilidad propuesta | Por qué |
|---|---|---|
| **Express + MongoDB (recomendada)** | Servicio de auditoría: registra quién hizo qué y cuándo, y lo consulta | Los registros de auditoría son documentos que crecen mucho y no necesitan relaciones; MongoDB encaja mejor que PostgreSQL. Además cubre RNF-053, que hoy está pendiente |
| Spring Boot | Servicio de reportes y certificados (PDF y Excel en lote) | Útil para procesos pesados en segundo plano, pero el equipo tendría que aprender Java |

El servicio validaría el mismo JWT de SIPA (misma `SECRET_KEY` y algoritmo), así que no necesita su propio inicio de sesión.

## Deuda técnica

La deuda técnica del backend está documentada y priorizada (P1 a P3) en [`docs/deuda-tecnica.md`](../deuda-tecnica.md). Los RNF pendientes que pasan a T7 están en la sección «Se lleva a T7» de la visión de cierre.
