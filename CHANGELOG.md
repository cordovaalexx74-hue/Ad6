# Historial de versiones de TuristiQ

El formato de versión es `MAYOR.MENOR.PARCHE`. Cada versión indica las solicitudes de cambio (SC) que incluye.

## [1.1.2] - 11/12/2026

Primera versión trabajada en GitHub (repositorio Ad6) con una rama por integrante, pull requests revisados e issues como solicitudes de cambio. Etiqueta `v1.1.2`.

### Corregido
- SC-05 (#1, PR #5): el check-in por QR y el check-in manual rechazan las reservas que no están en estado «Pagado» (DEF-06). El check-in manual también valida el identificador y responde 404 si la reserva no existe.
- SC-05 (#1, PR #6): se corrigió el `try/catch` y el import de `obtenerReservaPorIdRepo` que dejaron el controlador del verificador sin compilar después de fusionar el PR #5.

### Pruebas
- SC-06 (#2, PR #6): `pruebas/00_scripts/sc06_pruebas.mjs` con los casos SC06-01 a SC06-06 (6 de 6 conformes; 1 de 6 antes de SC-05). En la regresión de 45 casos, CP-36 pasa de No conforme a Conforme.

### Integración continua
- SC-07 (#3, PR #8): flujo `.github/workflows/ci.yml` que compila el frontend y revisa la sintaxis del backend en cada push y pull request a `main` y `develop`.
- SC-07 (#3, PR #8): presupuesto de tamaño del build en `angular.json` ajustado para que la compilación pase.
- SC-07 (#3, PR #8): matriz de configuración corregida (línea base de EC-06, EC-09, EC-10, EC-12 y EC-14).

### Documentación
- SC-08 (#4, PR #7): guía de colaboración `CONTRIBUTING.md` y plantilla de issue «Solicitud de cambio».
- Ejercicio de conflictos: `pruebas/conflicto/prueba_conflicto.md`. El conflicto entre los PR #6 y #8 se resolvió conservando las dos filas de revisores.

## [1.1.1] - 03/12/2026

Línea base LB-P3. Huella SHA-256 del inventario: `f52453609fd26590d085cef265ebb4f1a66f67b6db2cc73dc7ab850e6b7a807f`.

### Corregido
- SC-02: `POST /api/pagos/confirmar` responde 403 cuando la sesión de Stripe pertenece a otro cliente (DEF-03).
- SC-02: la reserva y la referencia de la sesión se guardan en una sola transacción; una sesión ya registrada devuelve el mismo código QR y no descuenta cupos otra vez (DEF-02).
- SC-02: `reserva.referencia_pago` pasa a `VARCHAR(255)` (`backend/migraciones/SC-02_referencia_pago.sql`).

### Documentación
- SC-02: TQ-ERS v1.1, RF-10 incluye el caso del cliente ajeno.

## [1.1.0] - 05/11/2026

Línea base LB-P2.

### Agregado
- SC-01: pago con PayPal como pasarela alternativa a Stripe (RF-38).
- SC-01: tabla `pago_paypal` y columnas `pasarela` y `referencia_pago` en `reserva` (`backend/migraciones/SC-01_paypal.sql`).
- SC-01: conciliación periódica de órdenes de PayPal aprobadas.
- SC-01: plantilla `backend/.env.example`.

### Corregido
- SC-01: `backend/.env` excluido en `.gitignore` (DEF-08).

## [1.0.0] - 29/10/2026

Línea base LB-P1. Versión revisada en la auditoría de calidad. La huella SHA-256 de los 10 archivos del inventario es `74842153363f82b6c2c48355231a57227a1f60364bdbb73d82d8d2b7f6e56375` y se comprueba con `node gestion-configuracion/verificar_huella.mjs v1.0.0`.
