# Retrospectivas de sprint — SIPA

> Plantilla. Cada retrospectiva la escribe el equipo al terminar el sprint, con lo que realmente pasó. La lista de chequeo pide **al menos dos sprints** registrados.

Formato: *¿Qué salió bien? · ¿Qué salió mal? · ¿Qué vamos a cambiar?* con acciones concretas, responsable y verificación en la siguiente retrospectiva.

---

## Sprint N — (fechas: dd/mm/aaaa – dd/mm/aaaa)

**Participantes:**
**Objetivo del sprint:**
**¿Se cumplió el objetivo?** Sí / Parcial / No — por qué:

### ¿Qué salió bien?

-

### ¿Qué salió mal?

-

### Acciones de mejora

| Acción | Responsable | Fecha límite | ¿Se cumplió? (se revisa en el siguiente sprint) |
|---|---|---|---|
| | | | |

### Seguimiento de las acciones del sprint anterior

| Acción anterior | Resultado |
|---|---|
| | |

### Métricas del sprint (opcional)

| Métrica | Valor |
|---|---|
| Historias / tareas terminadas | |
| PR fusionados | |
| Defectos encontrados / cerrados | |
| Cobertura backend / frontend | |

---

## Ideas para la discusión (hechos del cierre de T6)

Puntos observados en la revisión del repositorio que pueden servir de insumo; el equipo decide si aplican:

- Un cambio grande en el cliente HTTP (commit 9716189) rompió todas las subidas de archivos y no lo detectó ninguna prueba (DEF-02).
- Las pruebas del backend fallaban según el orden de ejecución porque compartían datos (DEF-03).
- 13 de los 47 commits de `develop` eran correcciones (`fix:`) y ninguno referenciaba un issue.
- La mayor parte de los commits los hizo un solo integrante.
- Se acumularon scripts de arreglos puntuales en la raíz del repositorio en lugar de cambios directos en el código.
