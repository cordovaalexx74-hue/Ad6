# TuristiQ

Plataforma web para la venta y el control de tours. Las agencias publican tours con cupos, precio y fechas; los clientes reservan y pagan con Stripe o PayPal y reciben un código QR; el verificador de la agencia valida la asistencia leyendo ese código.

- Frontend: Angular 21 (`src/app`)
- Backend: Node.js con Express 5 (`backend/src`)
- Base de datos: PostgreSQL (`database/tourBD.sql` y `backend/migraciones`)

## Estructura del repositorio

| Carpeta | Contenido | Elementos de configuración |
|---|---|---|
| `src/` | Código del frontend y pruebas unitarias | EC-04, EC-14 |
| `backend/src/` | Código del backend | EC-05, EC-06 |
| `backend/migraciones/` | Scripts de cambio de esquema | EC-08 |
| `database/` | Volcado base de la base de datos | EC-07 |
| `docs/` | Requisitos, arquitectura, manual y auditoría | EC-01, EC-02, EC-03, EC-16 |
| `pruebas/` | Scripts de pruebas de la API y sus resultados | EC-15 |
| `gestion-configuracion/` | Plan, matriz de elementos, solicitudes de cambio y actas | EC-17 |

## Instalación

Los pasos completos están en `docs/TQ-MAN-INST_v1.0.pdf`. En resumen:

```bash
git checkout v1.1.1                    # o la versión que se quiera instalar
psql -d touristiq -f database/tourBD.sql
psql -d touristiq -f backend/migraciones/SC-01_paypal.sql
psql -d touristiq -f backend/migraciones/SC-02_referencia_pago.sql
cp backend/.env.example backend/.env   # completar los valores
cd backend && npm install && node src/app.js
cd .. && npm install && ng serve
```

## Versiones

Las versiones siguen versionado semántico y se marcan con etiquetas `vX.Y.Z`. El detalle de cada una está en `CHANGELOG.md`. Ningún cambio entra a `main` sin una solicitud de cambio aprobada (`gestion-configuracion/solicitudes`).

Para comprobar que una versión no fue alterada:

```bash
node gestion-configuracion/verificar_huella.mjs v1.0.0
```
