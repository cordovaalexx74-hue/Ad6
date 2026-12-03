# Matriz de configuración de TuristiQ

Registro que mantiene el gestor de configuración (Cristopher Macas) según el plan TQ-PGC.
Estado: después de integrar SC-02 (v1.1.1).

## Elementos de configuración

| ID | Elemento | Tipo | Ubicación | Responsable | Versión | Línea base | Control | Relacionado con |
|---|---|---|---|---|---|---|---|---|
| EC-01 | Especificación de requisitos | Documento | docs/TQ-ERS_v1.1.pdf | Jimmy Macas | 1.1 | LB-F1 | Alto | EC-14, EC-15 |
| EC-02 | Documento de arquitectura y diseño | Documento | docs/TQ-ARQ_v1.0.pdf | José Ramon | 1.0 | LB-D1 | Alto | EC-04, EC-05, EC-07 |
| EC-03 | Manual de instalación y configuración | Documento | docs/TQ-MAN-INST_v1.0.pdf | Cristopher Macas | 1.0 | LB-D1 | Medio | EC-08, EC-11 |
| EC-04 | Código fuente del frontend | Código fuente | src/app/ | José Ramon | 1.1.0 | LB-P2 | Alto | EC-09, EC-12, EC-14 |
| EC-05 | Código fuente del backend | Código fuente | backend/src/ | José Ramon | 1.1.1 | LB-P3 | Alto | EC-06, EC-07, EC-10, EC-15 |
| EC-06 | Middleware de autenticación | Código fuente | backend/src/middleware/auth.middleware.js | José Ramon | 1.0.0 | LB-P2 | Alto | EC-04, EC-05 |
| EC-07 | Esquema de la base de datos | Base de datos | database/tourBD.sql | José Ramon | 1.0 | LB-D1 | Alto | EC-05, EC-08 |
| EC-08 | Scripts de migración | Base de datos | backend/migraciones/ | José Ramon | 1.1 | LB-P3 | Alto | EC-05, EC-07 |
| EC-09 | Dependencias del frontend | Configuración | package.json, package-lock.json | Cristopher Macas | 1.0 | LB-P2 | Medio | EC-04 |
| EC-10 | Dependencias del backend | Configuración | backend/package.json, package-lock.json | Cristopher Macas | 1.0 | LB-P2 | Medio | EC-05 |
| EC-11 | Plantilla de variables de entorno | Configuración | backend/.env.example | Cristopher Macas | 1.0 | LB-P2 | Medio | EC-03, EC-05 |
| EC-12 | Configuración de Angular y TypeScript | Configuración | angular.json, tsconfig*.json, .prettierrc, .editorconfig | Cristopher Macas | 1.0 | LB-P2 | Bajo | EC-04 |
| EC-13 | Reglas de exclusión de Git | Configuración | .gitignore | Cristopher Macas | 1.2 | LB-D1 | Medio | Todo el repositorio |
| EC-14 | Pruebas unitarias del frontend | Prueba | src/app/**/*.spec.ts | Freddy Córdova | 1.0.0 | LB-P2 | Medio | EC-04 |
| EC-15 | Scripts de pruebas y resultados | Prueba | pruebas/ | Freddy Córdova | 1.2 | LB-P3 | Medio | EC-01, EC-05 |
| EC-16 | Informe de auditoría y plan SQA | Documento | docs/TQ-AUD-SQA_v2.0.pdf | Freddy Córdova | 2.0 | LB-D1 | Bajo | EC-01 |
| EC-17 | Plan de gestión de configuración | Documento | gestion-configuracion/ | Cristopher Macas | 1.0 | Ninguna | Alto | Todos |

## Líneas base

| Línea base | Tipo | Contenido | Fecha | Criterio de aprobación |
|---|---|---|---|---|
| LB-P1 | Producto v1.0.0 | v1.0.0 | 29/10/2026 | Código auditado; huella SHA-256 74842153…6375 |
| LB-P2 | Producto v1.1.0 | v1.1.0 | 05/11/2026 | SC-01 PayPal; 11 de 12 pruebas NP conformes y regresión 45/45 sin cambios |
| LB-F1 | Funcional | EC-01 v1.0 | 03/12/2026 | Revisión del comité, acta 01 |
| LB-D1 | Diseño | EC-02, EC-03, EC-07, EC-13 y EC-16 | 03/12/2026 | Revisión del comité, acta 01 |
| LB-P3 | Producto v1.1.1 | v1.1.1 | 03/12/2026 | SC-02; SC02-01 a SC02-03 conformes y regresión de 45 casos sin cambios |

## Control de cambios

| SC | Tipo | Prioridad | Solicitante | Elementos afectados | Horas | Riesgo | Decisión | Versión | Estado | Fecha de solicitud | Fecha de decisión | Votos | Motivo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SC-01 | Evolutivo | Alta | Docente de la materia | EC-04, 05, 08, 11, 13, 15 | 30 h | Alto | Aprobada | v1.1.0 | Cerrada | 03/11/2026 | 03/11/2026 | 4 a favor | Cambio pedido en el enunciado de la auditoría; se aceptó con pruebas propias |
| SC-02 | Correctivo | Alta | Freddy Córdova | EC-01, 05, 08, 15 | 6 h | Bajo | Aprobada | v1.1.1 | Cerrada | 03/12/2026 | 03/12/2026 | 3 a favor | Defecto de seguridad confirmado; camino urgente |
| SC-03 | Evolutivo | Media | Cristopher Macas | EC-01 a 05, 07, 08, 15 | 40 h | Alto | Pospuesta | v1.2.0 | En espera | 03/12/2026 | 03/12/2026 | 3 a favor de posponer | Corregir antes DEF-04 y DEF-06 |
| SC-04 | Adaptativo | Baja | José Ramon | EC-05, 07, 08, 10, 15 | > 120 h | Muy alto | Rechazada | Ninguna | Archivada | 03/12/2026 | 03/12/2026 | 3 en contra | Sin requisito que lo pida y con alto riesgo |

## Trazabilidad de cambios

| SC | Origen | Requisitos | Elementos | Rama o commit | Versión | Pruebas | Línea base |
|---|---|---|---|---|---|---|---|
| SC-01 | Enunciado de la auditoría | RF-38 nuevo, RF-04, RNF-08 | EC-04, 05, 08, 11, 13, 15 | main, commit 1a27c50 | 1.0.0 → 1.1.0 | NP-01 a NP-12 y regresión | LB-P2 |
| SC-02 | DEF-03 y DEF-02 | RF-04, RF-05, RF-10, RF-20, RNF-07 | EC-01, 05, 08, 15 | hotfix/SC-02-confirmar-pago | 1.1.0 → 1.1.1 | SC02-01 a SC02-03 y regresión | LB-P3 |
| SC-03 | Prueba de uso | RF-39 nuevo, RF-05, RF-08, RF-20, RF-22, RF-30 | EC-01 a 05, 07, 08, 15 | No creada | 1.2.0 prevista | Por definir | Ninguna |
| SC-04 | Propuesta técnica | Ninguno | Ninguno | No creada | Ninguna | No aplica | Ninguna |
