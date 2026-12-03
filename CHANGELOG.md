# Historial de versiones de TuristiQ

El formato de versión es `MAYOR.MENOR.PARCHE`. Cada versión indica las solicitudes de cambio (SC) que incluye.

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
