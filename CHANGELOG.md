# Historial de versiones de TuristiQ

El formato de versión es `MAYOR.MENOR.PARCHE`. Cada versión indica las solicitudes de cambio (SC) que incluye.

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
