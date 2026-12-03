// SC-02 · Pruebas del cambio «Validar el dueño de la sesión de pago y registrar la reserva una sola vez».
// Requisitos: fixtures_crear.mjs ejecutado, backend en marcha y Stripe en modo de prueba en backend/.env.
//
//   node sc02_pruebas.mjs preparar   → crea dos sesiones de Stripe del cliente A (tour 3, 1 cupo)
//                                      y muestra los enlaces; se pagan con la tarjeta de prueba 4242
//   node sc02_pruebas.mjs ejecutar   → SC02-01, SC02-02 y SC02-03
//
// Salida: 01_resultados/sc02_resultados.json (mismo formato que resultados.json) y sc02_estado.json.
import fs from 'fs';
import path from 'path';
import { API, CLAVE_QA, CUENTAS, RESULTADOS, nuevoCliente } from './_comun.mjs';

const paso = process.argv[2];
const F_RES = path.join(RESULTADOS, 'sc02_resultados.json');
const F_EST = path.join(RESULTADOS, 'sc02_estado.json');
const estado = fs.existsSync(F_EST) ? JSON.parse(fs.readFileSync(F_EST, 'utf8')) : {};
const IDTOUR = 3;

const tokens = {};
const ids = {};
async function http(metodo, ruta, { rol, body } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (rol) h.Authorization = `Bearer ${tokens[rol]}`;
  const r = await fetch(API + ruta, { method: metodo, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const texto = await r.text();
  let json; try { json = JSON.parse(texto); } catch { json = texto; }
  return { status: r.status, body: json,
    peticion: { metodo, url: API + ruta, autorizacion: rol ? `Bearer <token ${rol}>` : '(sin token)', body } };
}

async function login() {
  for (const rol of ['clienteA', 'clienteB']) {
    const r = await http('POST', '/login', { body: { correo: CUENTAS[rol].correo, contrasena: CLAVE_QA } });
    if (!r.body.token) throw new Error(`No se pudo iniciar sesión con ${rol}. ¿Se ejecutó fixtures_crear.mjs?`);
    tokens[rol] = r.body.token;
    ids[rol] = r.body.usuario?.id;
  }
}

const sid = (url) => url.match(/(cs_test_[A-Za-z0-9]+)/)[1];

async function foto(db, sesion) {
  const reservas = (await db.query(
    'SELECT idreserva, idcliente, idtour, cantidad_cupos, estado, codigo_qr, pasarela, referencia_pago FROM reserva WHERE referencia_pago = $1',
    [sesion])).rows;
  const cupos = (await db.query('SELECT cupos_disponibles FROM tour WHERE idtour = $1', [IDTOUR])).rows[0].cupos_disponibles;
  return { reservas, cupos };
}

if (paso === 'preparar') {
  await login();
  const a = await http('POST', '/pagos/crear-checkout', { rol: 'clienteA', body: { idtour: IDTOUR, idcliente: ids.clienteA, cantidad_cupos: 1 } });
  const b = await http('POST', '/pagos/crear-checkout', { rol: 'clienteA', body: { idtour: IDTOUR, idcliente: ids.clienteA, cantidad_cupos: 1 } });
  if (a.status !== 200 || b.status !== 200) throw new Error('No se pudo crear la sesión de Stripe: ' + JSON.stringify([a.body, b.body]));
  Object.assign(estado, { sesion1: sid(a.body.url), url1: a.body.url, sesion2: sid(b.body.url), url2: b.body.url });
  fs.writeFileSync(F_EST, JSON.stringify(estado, null, 2));
  console.log('Pagar con la tarjeta 4242 4242 4242 4242 (cualquier fecha futura y CVC):');
  console.log('Sesión 1 (SC02-01 y SC02-03):', a.body.url);
  console.log('Sesión 2 (SC02-02):', b.body.url);
} else if (paso === 'ejecutar') {
  await login();
  const db = nuevoCliente(); await db.connect();
  const fecha = () => new Date().toISOString();
  const res = [];
  const base = { nivel: 'Integración', tecnica: 'Funcional', req: 'RF-10', defecto: '—', nota: '' };

  // SC02-01: el cliente B intenta confirmar una sesión pagada por el cliente A
  {
    const antes = await foto(db, estado.sesion1);
    const r = await http('POST', '/pagos/confirmar', { rol: 'clienteB', body: { session_id: estado.sesion1 } });
    const despues = await foto(db, estado.sesion1);
    const ok = r.status === 403 && despues.reservas.length === 0 && despues.cupos === antes.cupos;
    res.push({ ...base, tecnica: 'Seguridad', id: 'SC02-01', fecha: fecha(),
      titulo: 'Otro cliente intenta confirmar una sesión de pago ajena',
      esperado: '403 y ninguna reserva creada; los cupos del tour no cambian',
      obtenido: `HTTP ${r.status} · ${r.body.error || r.body.mensaje} · reservas ${despues.reservas.length} · cupos ${antes.cupos} → ${despues.cupos}`,
      veredicto: ok ? 'Conforme' : 'No conforme', nota: 'Cierra DEF-03.',
      peticion: r.peticion, respuesta: { api: r.body, antes, despues } });
  }

  // SC02-03: el dueño confirma su sesión pagada (flujo normal)
  {
    const antes = await foto(db, estado.sesion1);
    const r = await http('POST', '/pagos/confirmar', { rol: 'clienteA', body: { session_id: estado.sesion1 } });
    const despues = await foto(db, estado.sesion1);
    const rv = despues.reservas[0];
    const ok = r.status === 200 && despues.reservas.length === 1 && rv.pasarela === 'stripe' &&
      rv.codigo_qr === r.body.codigo_qr && rv.idcliente === ids.clienteA && despues.cupos === antes.cupos - 1;
    res.push({ ...base, id: 'SC02-03', fecha: fecha(),
      titulo: 'El cliente dueño confirma su pago con Stripe',
      esperado: '200 con el código QR; una reserva con pasarela stripe y la referencia de la sesión; se descuenta 1 cupo',
      obtenido: `HTTP ${r.status} · QR ${r.body.codigo_qr} · reservas ${despues.reservas.length} · pasarela ${rv?.pasarela} · cupos ${antes.cupos} → ${despues.cupos}`,
      veredicto: ok ? 'Conforme' : 'No conforme',
      peticion: r.peticion, respuesta: { api: r.body, antes, despues } });
  }

  // SC02-02: el dueño envía tres confirmaciones simultáneas de la misma sesión
  {
    const antes = await foto(db, estado.sesion2);
    const rs = await Promise.all([1, 2, 3].map(() =>
      http('POST', '/pagos/confirmar', { rol: 'clienteA', body: { session_id: estado.sesion2 } })));
    const despues = await foto(db, estado.sesion2);
    const qrs = new Set(rs.map((r) => r.body.codigo_qr));
    const ok = rs.every((r) => r.status === 200) && despues.reservas.length === 1 && qrs.size === 1 &&
      despues.cupos === antes.cupos - 1;
    res.push({ ...base, tecnica: 'Concurrencia', id: 'SC02-02', fecha: fecha(),
      titulo: 'Tres confirmaciones simultáneas de la misma sesión de pago',
      esperado: 'Las tres responden 200 con el mismo QR; existe una sola reserva y se descuenta 1 cupo',
      obtenido: `HTTP ${rs.map((r) => r.status).join(', ')} · QR distintos ${qrs.size} · reservas ${despues.reservas.length} · cupos ${antes.cupos} → ${despues.cupos}`,
      veredicto: ok ? 'Conforme' : 'No conforme', nota: 'Cierra DEF-02.',
      peticion: { ...rs[0].peticion, metodo: 'POST ×3 en paralelo' },
      respuesta: { api: rs.map((r) => r.body), antes, despues } });
  }

  await db.end();
  res.sort((x, y) => x.id.localeCompare(y.id));
  fs.writeFileSync(F_RES, JSON.stringify(res, null, 2));
  for (const r of res) console.log(`${r.id}  ${r.veredicto.padEnd(12)} ${r.obtenido}`);
} else if (paso === 'limpiar') {
  // devuelve los cupos y borra las reservas creadas por estas pruebas
  const db = nuevoCliente(); await db.connect();
  const sesiones = [estado.sesion1, estado.sesion2].filter(Boolean);
  const rv = (await db.query('SELECT idtour, cantidad_cupos FROM reserva WHERE referencia_pago = ANY($1)', [sesiones])).rows;
  for (const r of rv) await db.query('UPDATE tour SET cupos_disponibles = cupos_disponibles + $1 WHERE idtour = $2', [r.cantidad_cupos, r.idtour]);
  await db.query('DELETE FROM reserva WHERE referencia_pago = ANY($1)', [sesiones]);
  await db.end();
  console.log(`Reservas de SC-02 eliminadas: ${rv.length}`);
} else {
  console.log('Uso: node sc02_pruebas.mjs preparar | ejecutar | limpiar');
}
