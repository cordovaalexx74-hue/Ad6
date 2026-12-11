# Pruebas de la API de TuristiQ (EC-15)

| Carpeta | Contenido |
|---|---|
| `00_scripts/` | Scripts que crean los datos de prueba, ejecutan los casos y generan los reportes |
| `01_resultados/` | Resultados en JSON y una página HTML por caso |
| `02_capturas/` | Capturas de cada caso y de la aplicación |

Requisitos: PostgreSQL con la base `touristiq`, el backend en marcha en el puerto 3000 y `backend/.env` completo. Los scripts usan las dependencias del backend, así que no instalan nada.

## Regresión (45 casos)

```bash
cd pruebas/00_scripts
node fixtures_crear.mjs     # cuentas QA y reservas de prueba
node run_pruebas.mjs        # escribe 01_resultados/resultados.json
node fixtures_limpiar.mjs   # deja la base como estaba
```

## Pruebas por solicitud de cambio

`sc06_pruebas.mjs` crea sus propias reservas en el tour 3 (una pagada y una pendiente) y las borra al terminar, devolviendo los cupos. Necesita `fixtures_crear.mjs` para la cuenta del verificador.

| Solicitud | Script | Resultado |
|---|---|---|
| SC-01 PayPal | `np_pruebas.mjs` (NP-01 a NP-12) | `01_resultados/np_resultados.json` |
| SC-02 Dueño de la sesión de pago | `sc02_pruebas.mjs` (SC02-01 a SC02-03) | `01_resultados/sc02_resultados.json` y `resultados_regresion_SC02.json` |
| SC-05 Check-in solo de reservas pagadas | `sc06_pruebas.mjs` (SC06-01 a SC06-06) | `01_resultados/sc06_resultados.json` y `resultados_regresion_SC05.json` |

Las cuentas de prueba son ficticias y solo existen en el entorno local. La comparación del código antes y después de cada cambio se obtiene con Git, por ejemplo `git diff v1.0.0 v1.1.0` o `git diff v1.1.0 v1.1.1`.
