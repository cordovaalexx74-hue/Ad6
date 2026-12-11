// SC-06 · Pruebas del cambio SC-05 «El check-in exige una reserva pagada» (DEF-06).
// Requisitos: fixtures_crear.mjs ejecutado y backend en marcha en el puerto 3000.
//
//   node sc06_pruebas.mjs
//
// Crea dos reservas propias en el tour 3 (una pagada y una pendiente), ejecuta los casos
// SC06-01 a SC06-06 con el verificador de la agencia 1 y al final borra esas reservas y
// devuelve los cupos. Salida: 01_resultados/sc06_resultados.json.
import fs from 'fs';
import path from 'path';
import { API, CLAVE_QA, CUENTAS, RESULTADOS, nuevoCliente } from './_comun.mjs';

const IDTOUR = 3;
const QR_PAGADA = 'QR-SC06-PAGADA';
const QR_PENDIENTE = 'QR-SC06-PENDIENTE';
const F_RES = path.join(RESULTADOS, 'sc06_resultados.json');

let token;
async function http(metodo, ruta, body) {
  const h = { Authorization: `Bearer ${token}` };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const r = await fetch(API + ruta, { method: metodo, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const texto = await r.text();
  let json; try { json = JSON.parse(texto); } catch { json = texto; }
  return { status: r.status, body: json, peticion: { metodo, url: API + ruta, autorizacion: 'Bearer <token verif1>', body } };
}

const login = await fetch(API + '/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ correo: CUENTAS.verif1.correo, contrasena: CLAVE_QA }),
}).then((r) => r.json());
if (!login.token) throw new Error('No se pudo iniciar sesión con verif1. ¿Se ejecutó fixtures_crear.mjs?');
token = login.token;

const db = nuevoCliente();
await db.connect();
const estadoDe = async (id) => (await db.query('SELECT estado FROM reserva WHERE idreserva = $1', [id])).rows[0]?.estado;
const crear = async (qr, estado) => (await db.query(
  `INSERT INTO reserva (idtour, cantidad_cupos, total_pago, estado, codigo_qr, idcliente)
   SELECT $1::int, 1, precio, $2, $3, (SELECT idcliente FROM cliente WHERE correo = $4)
   FROM tour WHERE idtour = $1::int RETURNING idreserva`,
  [IDTOUR, estado, qr, CUENTAS.clienteA.correo])).rows[0].idreserva;

const pagada = await crear(QR_PAGADA, 'Pagado');
const pendiente = await crear(QR_PENDIENTE, 'Pendiente');
const resultados = [];
const base = { nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-08, RF-30', defecto: 'DEF-06' };

async function caso(id, titulo, esperado, fn, conforme) {
  const r = await fn();
  const ok = await conforme(r);
  resultados.push({ ...base, id, titulo, fecha: new Date().toISOString(), esperado,
    obtenido: `HTTP ${r.status} · ${r.body.mensaje || r.body.error || ''}`.trim(),
    veredicto: ok ? 'Conforme' : 'No conforme', peticion: r.peticion, respuesta: r.body });
}

try {
  await caso('SC06-01', 'Check-in por QR de una reserva pendiente de pago',
    'HTTP 400 y la reserva sigue en estado Pendiente',
    () => http('PUT', '/verificador/reservas/checkin-qr', { codigo_qr: QR_PENDIENTE }),
    async (r) => r.status === 400 && (await estadoDe(pendiente)) === 'Pendiente');
  await caso('SC06-02', 'Check-in manual de una reserva pendiente de pago',
    'HTTP 400 y la reserva sigue en estado Pendiente',
    () => http('PUT', `/verificador/reservas/checkin/${pendiente}`),
    async (r) => r.status === 400 && (await estadoDe(pendiente)) === 'Pendiente');
  await caso('SC06-03', 'Check-in manual de una reserva que no existe',
    'HTTP 404', () => http('PUT', '/verificador/reservas/checkin/999999'), async (r) => r.status === 404);
  await caso('SC06-04', 'Check-in manual con un identificador que no es número',
    'HTTP 400', () => http('PUT', '/verificador/reservas/checkin/abc'), async (r) => r.status === 400);
  await caso('SC06-05', 'Check-in por QR de una reserva pagada',
    'HTTP 200 y la reserva pasa a Asistió',
    () => http('PUT', '/verificador/reservas/checkin-qr', { codigo_qr: QR_PAGADA }),
    async (r) => r.status === 200 && (await estadoDe(pagada)) === 'Asistió');
  await caso('SC06-06', 'Segundo check-in manual de la misma reserva',
    'HTTP 400 (asistencia ya registrada)',
    () => http('PUT', `/verificador/reservas/checkin/${pagada}`), async (r) => r.status === 400);
} finally {
  // borra las reservas de esta prueba y devuelve los cupos que descontó el trigger
  const borradas = await db.query('DELETE FROM reserva WHERE codigo_qr = ANY($1) RETURNING cantidad_cupos',
    [[QR_PAGADA, QR_PENDIENTE]]);
  const cupos = borradas.rows.reduce((t, r) => t + r.cantidad_cupos, 0);
  await db.query('UPDATE tour SET cupos_disponibles = cupos_disponibles + $1 WHERE idtour = $2', [cupos, IDTOUR]);
  await db.end();
}

fs.writeFileSync(F_RES, JSON.stringify(resultados, null, 2));
for (const r of resultados) console.log(`${r.id}  ${r.veredicto.padEnd(12)} ${r.obtenido}`);
const fallos = resultados.filter((r) => r.veredicto !== 'Conforme').length;
console.log(`\n${resultados.length - fallos} de ${resultados.length} casos conformes`);
process.exitCode = fallos ? 1 : 0;
