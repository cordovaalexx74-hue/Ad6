// Ejecuta la muestra de pruebas de la Fase 7 contra TuristiQ en local y guarda la evidencia.
// Requisitos: backend en marcha (puerto 3000) y datos de prueba creados con fixtures_crear.mjs.
// Salida: 01_resultados/resultados.json (petición, respuesta, tiempo, esperado y veredicto de cada caso).
import fs from 'fs';
import path from 'path';
import { API, CLAVE_QA, CUENTAS, RESULTADOS, nuevoCliente } from './_comun.mjs';

const resultados = [];
const tokens = {};
const ids = {};

const recortar = (v) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v, null, 2);
  return s.length > 1800 ? s.slice(0, 1800) + '\n… (recortado)' : s;
};

async function http(metodo, ruta, { rol, token, body, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (rol) h.Authorization = `Bearer ${tokens[rol]}`;
  if (token) h.Authorization = token;
  const t0 = performance.now();
  const r = await fetch(API + ruta, { method: metodo, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const ms = performance.now() - t0;
  const texto = await r.text();
  let json;
  try { json = JSON.parse(texto); } catch { json = texto; }
  const cab = {};
  for (const k of ['access-control-allow-origin', 'x-powered-by', 'content-security-policy', 'x-frame-options', 'x-content-type-options', 'strict-transport-security']) {
    cab[k] = r.headers.get(k);
  }
  return { status: r.status, body: json, ms: Math.round(ms * 10) / 10, cabeceras: cab,
    peticion: { metodo, url: API + ruta, autorizacion: rol ? `Bearer <token ${rol}>` : token ? '(token manipulado)' : '(sin token)', headers, body } };
}

function registrar(caso, r, { esperado, conforme, defecto = '—', nota = '' }) {
  resultados.push({
    ...caso, fecha: new Date().toISOString(), esperado,
    obtenido: `HTTP ${r.status}`, veredicto: conforme ? 'Conforme' : 'No conforme', defecto, nota,
    peticion: r.peticion, respuesta: { status: r.status, tiempo_ms: r.ms, cabeceras: r.cabeceras, cuerpo: recortar(r.body) },
  });
  console.log(`${caso.id.padEnd(8)} ${conforme ? 'CONFORME   ' : 'NO CONFORME'} ${r.status} ${caso.titulo}`);
}

async function sql(caso, sentencias, { esperado, evaluar, defecto = '—', nota = '' }) {
  const db = nuevoCliente();
  await db.connect();
  const salida = [];
  await db.query('BEGIN');
  try {
    for (const s of sentencias) {
      try {
        const r = await db.query(s);
        salida.push({ sql: s, filas: r.rows ?? [], comando: r.command });
      } catch (e) {
        salida.push({ sql: s, error: e.message });
        await db.query('ROLLBACK'); await db.query('BEGIN');
      }
    }
  } finally {
    await db.query('ROLLBACK'); // la prueba no deja cambios en la base
    await db.end();
  }
  const conforme = evaluar(salida);
  resultados.push({ ...caso, fecha: new Date().toISOString(), esperado, obtenido: salida.at(-1)?.error ?? JSON.stringify(salida.at(-1)?.filas),
    veredicto: conforme ? 'Conforme' : 'No conforme', defecto, nota,
    peticion: { metodo: 'SQL (transacción con ROLLBACK)', url: 'PostgreSQL · touristiq', body: sentencias.join(';\n') + ';' },
    respuesta: { cuerpo: recortar(salida) } });
  console.log(`${caso.id.padEnd(8)} ${conforme ? 'CONFORME   ' : 'NO CONFORME'} SQL ${caso.titulo}`);
  return salida;
}

// ---------- Preparación: inicio de sesión de cada rol (CP-00) ----------
for (const [rol, c] of Object.entries(CUENTAS)) {
  const r = await http('POST', '/login', { body: { correo: c.correo, contrasena: CLAVE_QA } });
  tokens[rol] = r.body.token;
  ids[rol] = r.body.usuario?.id;
  registrar({ id: `CP-00-${rol}`, nivel: 'Integración', tecnica: 'Funcional', req: 'RF-09', titulo: `Inicio de sesión ${rol}` },
    { ...r, body: { ok: r.body.ok, rol: r.body.rol, idasociado: r.body.idasociado, token: r.body.token ? '<JWT emitido>' : null } },
    { esperado: '200 con token y rol', conforme: r.status === 200 && !!r.body.token });
}
const db = nuevoCliente(); await db.connect();
const q = async (s, p) => (await db.query(s, p)).rows;
const [opA] = await q("SELECT o.idopinion FROM opinion o JOIN reserva r USING(idreserva) WHERE r.codigo_qr='QR-QA0000000001'");
const [resQA4] = await q("SELECT idreserva FROM reserva WHERE codigo_qr='QR-QA0000000004'");
const [tour8] = await q('SELECT cupos_disponibles FROM tour WHERE idtour=8');
await db.end();

// ---------- Bloque B · Validaciones previas al pago (RF-19) ----------
const pago = (cupos, extra = {}) => ({ idtour: 8, idcliente: ids.clienteA, cantidad_cupos: cupos, ...extra });
const B = [
  ['CP-01', 'Valor límite', 'Cupos = 1 (límite inferior)', pago(1), 200, 'RF-19, RF-04'],
  ['CP-02', 'Valor límite', `Cupos = ${tour8.cupos_disponibles} (igual a los disponibles del tour 8)`, pago(tour8.cupos_disponibles), 200, 'RF-19'],
  ['CP-03', 'Valor límite', `Cupos = ${tour8.cupos_disponibles + 1} (disponibles + 1)`, pago(tour8.cupos_disponibles + 1), 400, 'RF-19'],
  ['CP-04', 'Valor límite', 'Cupos = 0', pago(0), 400, 'RF-19'],
  ['CP-05', 'Valor límite', 'Cupos = -1', pago(-1), 400, 'RF-19', 'DEF-17'],
  ['CP-06', 'Partición', 'Cupos = 1.5', pago(1.5), 400, 'RF-19', 'DEF-17'],
  ['CP-07', 'Partición', 'Cupos = "abc"', pago('abc'), 400, 'RF-19', 'DEF-17'],
  ['CP-09', 'Tabla de decisión', 'Tour inexistente (99999)', pago(1, { idtour: 99999 }), 404, 'RF-19'],
  ['CP-12', 'Caja blanca', 'Solicitud sin idtour', { idcliente: ids.clienteA, cantidad_cupos: 1 }, 400, 'RF-19'],
];
for (const [id, tecnica, titulo, body, esp, req, def] of B) {
  const r = await http('POST', '/pagos/crear-checkout', { rol: 'clienteA', body });
  registrar({ id, nivel: 'Integración', tecnica, req, titulo }, r, { esperado: `HTTP ${esp}`, conforme: r.status === esp, defecto: r.status === esp ? '—' : def ?? '—' });
}
{
  const r = await http('POST', '/pagos/crear-checkout', { rol: 'clienteA', body: pago(1, { idcliente: ids.clienteB }) });
  registrar({ id: 'CP-54', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Pago a nombre de otro cliente' }, r, { esperado: 'HTTP 403', conforme: r.status === 403 });
  const r2 = await http('POST', '/pagos/crear-checkout', { rol: 'verif1', body: pago(1) });
  registrar({ id: 'CP-53', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Pago con rol verificador' }, r2, { esperado: 'HTTP 403', conforme: r2.status === 403 });
  const r3 = await http('POST', '/pagos/crear-checkout', { body: pago(1) });
  registrar({ id: 'CP-52', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Pago sin token' }, r3, { esperado: 'HTTP 401', conforme: r3.status === 401 });
}

// ---------- Bloque C · Confirmación, reservas y QR ----------
{
  const r = await http('POST', '/pagos/confirmar', { rol: 'clienteA', body: {} });
  registrar({ id: 'CP-23', nivel: 'Integración', tecnica: 'Caja blanca', req: 'RF-04', titulo: 'Confirmar sin session_id' }, r, { esperado: 'HTTP 400', conforme: r.status === 400 });
  const r2 = await http('POST', '/pagos/confirmar', { rol: 'clienteA', body: { session_id: 'cs_test_inexistente_qa' } });
  const filtra = JSON.stringify(r2.body).includes('checkout.session');
  registrar({ id: 'CP-24', nivel: 'Integración', tecnica: 'Caja blanca', req: 'RF-04, RNF-01', titulo: 'session_id inexistente: error controlado y sin mensajes internos' }, r2,
    { esperado: 'Error controlado sin texto interno de Stripe', conforme: !filtra, defecto: filtra ? 'DEF-17' : '—', nota: 'La respuesta incluye el mensaje original de Stripe (CHK-26).' });
  const r3 = await http('GET', `/reservas/cliente/${ids.clienteA}`, { rol: 'clienteA' });
  const tieneQR = Array.isArray(r3.body) && r3.body.some((x) => x.codigo_qr === 'QR-QA0000000001');
  registrar({ id: 'CP-27', nivel: 'Integración', tecnica: 'Funcional', req: 'RF-05, RNF-05', titulo: 'El cliente lista sus reservas con su QR' }, r3, { esperado: 'HTTP 200 con QR-QA0000000001', conforme: r3.status === 200 && tieneQR });
  const r4 = await http('GET', `/reservas/cliente/${ids.clienteA}`, { rol: 'clienteB' });
  registrar({ id: 'CP-28', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Cliente B consulta reservas del cliente A' }, r4, { esperado: 'HTTP 403', conforme: r4.status === 403 });
}

// ---------- Bloque D · Check-in con QR (RF-08, RF-30, RF-10) ----------
const qr = (rol, codigo) => http('PUT', '/verificador/reservas/checkin-qr', { rol, body: { codigo_qr: codigo } });
{
  let r = await qr('verif2', 'QR-QA0000000001');
  registrar({ id: 'CP-35', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-30, RF-10', titulo: 'Verificador de Galápagos valida un QR de Andes (otra agencia)' }, r,
    { esperado: 'HTTP 403', conforme: r.status === 403, defecto: r.status === 403 ? '—' : 'DEF-05' });
  r = await qr('verif2', 'QR-QA0000000001');
  registrar({ id: 'CP-31', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-08, RF-30', titulo: 'Mismo QR por segunda vez' }, r, { esperado: 'HTTP 400 (QR ya usado)', conforme: r.status === 400 });
  r = await qr('verif2', '');
  registrar({ id: 'CP-32', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-30', titulo: 'QR vacío' }, r, { esperado: 'HTTP 400', conforme: r.status === 400 });
  r = await qr('verif2', 'QR-NOEXISTE00');
  registrar({ id: 'CP-33', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-30', titulo: 'QR inexistente' }, r, { esperado: 'HTTP 404', conforme: r.status === 404 });
  r = await qr('verif2', 'QR-QA0000000002');
  registrar({ id: 'CP-36', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-30', titulo: 'QR de su agencia con reserva en estado «Activo» (no pagada)' }, r,
    { esperado: 'HTTP 400', conforme: r.status === 400, defecto: r.status === 400 ? '—' : 'DEF-06' });
  r = await qr('verif2', 'QR-QA0000000003');
  registrar({ id: 'CP-37', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-30', titulo: 'QR pagado de su agencia, tour ya realizado (inicio 01/10/2026)' }, r,
    { esperado: 'HTTP 400 (fuera de fecha)', conforme: r.status === 400, defecto: r.status === 400 ? '—' : 'DEF-07' });
  r = await http('PUT', `/verificador/reservas/checkin/${resQA4.idreserva}`, { rol: 'verif1' });
  registrar({ id: 'CP-40', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Check-in manual de una reserva de otra agencia' }, r,
    { esperado: 'HTTP 403', conforme: r.status === 403, defecto: r.status === 403 ? '—' : 'DEF-05' });
  r = await http('GET', '/verificador/tours/agencia/2', { rol: 'verif2' });
  registrar({ id: 'CP-41', nivel: 'Integración', tecnica: 'Funcional', req: 'RF-10', titulo: 'Verificador consulta los tours de su propia agencia' }, r, { esperado: 'HTTP 200 solo con sus tours', conforme: r.status === 200 && r.body.every?.((t) => t.nombre_agencia === 'Galápagos Wild Expeditions') });
  r = await http('GET', '/verificador/tours/agencia/1', { rol: 'verif2' });
  registrar({ id: 'CP-42', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Verificador consulta los tours de otra agencia' }, r, { esperado: 'HTTP 403', conforme: r.status === 403 });
  r = await http('GET', '/verificador/reservas/tour/3', { rol: 'verif2' });
  registrar({ id: 'CP-43', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Verificador consulta los pasajeros de un tour de otra agencia' }, r,
    { esperado: 'HTTP 403', conforme: r.status === 403, defecto: r.status === 403 ? '—' : 'DEF-05' });
  r = await qr('clienteA', 'QR-QA0000000004');
  registrar({ id: 'CP-38', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Check-in con rol cliente' }, r, { esperado: 'HTTP 403', conforme: r.status === 403 });
  r = await http('PUT', '/verificador/reservas/checkin-qr', { body: { codigo_qr: 'QR-QA0000000004' } });
  registrar({ id: 'CP-39', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Check-in sin token' }, r, { esperado: 'HTTP 401', conforme: r.status === 401 });
}

// ---------- Bloque E · Acceso y configuración ----------
{
  const alterado = tokens.clienteA.slice(0, -4) + (tokens.clienteA.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  let r = await http('GET', `/reservas/cliente/${ids.clienteA}`, { token: `Bearer ${alterado}` });
  registrar({ id: 'CP-50', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Token alterado (firma modificada)' }, r, { esperado: 'HTTP 401', conforme: r.status === 401 });
  r = await http('GET', `/reservas/cliente/${ids.clienteA}`, { token: 'Token-sin-formato' });
  registrar({ id: 'CP-51', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Token con formato incorrecto' }, r, { esperado: 'HTTP 401', conforme: r.status === 401 });
  r = await http('GET', '/tours', { headers: { Origin: 'http://sitio-ajeno.example' } });
  const abierto = r.cabeceras['access-control-allow-origin'] === '*';
  registrar({ id: 'CP-55', nivel: 'Sistema', tecnica: 'Seguridad', req: 'RNF-01', titulo: 'Petición CORS desde un origen ajeno' }, { ...r, body: '(listado de tours omitido)' },
    { esperado: 'Origen ajeno sin Access-Control-Allow-Origin', conforme: !abierto, defecto: abierto ? 'DEF-09' : '—' });
  const faltan = ['content-security-policy', 'x-frame-options', 'x-content-type-options'].filter((k) => !r.cabeceras[k]);
  registrar({ id: 'CP-56', nivel: 'Sistema', tecnica: 'Seguridad', req: 'RNF-01', titulo: 'Cabeceras de seguridad HTTP' }, { ...r, body: '(listado de tours omitido)' },
    { esperado: 'CSP, X-Frame-Options y X-Content-Type-Options presentes; sin X-Powered-By', conforme: faltan.length === 0 && !r.cabeceras['x-powered-by'],
      defecto: 'DEF-11', nota: `Faltan: ${faltan.join(', ')}. X-Powered-By: ${r.cabeceras['x-powered-by']}` });
}

// ---------- Bloque F · Defectos nuevos de control de acceso (RF-09, RF-10) ----------
{
  let r = await http('POST', '/registro-personal', { rol: 'asociado1',
    body: { nombre: 'QA Escalada', correo: 'qa.escalada@touristiq.test', contrasena: CLAVE_QA, rol: 'superadmin', fecha_nacimiento: '1990-01-01' } });
  registrar({ id: 'CP-60', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-09, RNF-06', titulo: 'Un asociado registra personal con rol «superadmin»' }, r,
    { esperado: 'HTTP 403 (un asociado solo puede crear verificadores)', conforme: r.status === 403, defecto: r.status === 403 ? '—' : 'DEF-18' });
  const login = await http('POST', '/login', { body: { correo: 'qa.escalada@touristiq.test', contrasena: CLAVE_QA } });
  if (login.body.token) tokens.escalada = login.body.token;
  r = await http('GET', '/superadmin/usuarios', { rol: 'escalada' });
  registrar({ id: 'CP-61', nivel: 'Sistema', tecnica: 'Seguridad', req: 'RF-09', titulo: 'La cuenta creada en CP-60 entra al panel de superadmin' },
    { ...r, body: Array.isArray(r.body) ? `${r.body.length} usuarios del sistema devueltos (lista omitida)` : r.body },
    { esperado: 'HTTP 401/403', conforme: r.status === 401 || r.status === 403, defecto: r.status === 200 ? 'DEF-18' : '—', nota: `Inicio de sesión de la cuenta creada: rol «${login.body.rol}».` });
  r = await http('DELETE', `/opiniones/${opA.idopinion}`, { rol: 'clienteB', body: { idcliente: ids.clienteA } });
  registrar({ id: 'CP-62', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Cliente B elimina la reseña del cliente A enviando su idcliente' }, r,
    { esperado: 'HTTP 403', conforme: r.status === 403, defecto: r.status === 403 ? '—' : 'DEF-19' });
  r = await http('PUT', '/tours/4/apelar', { rol: 'asociado1', body: { motivo: 'Apelación QA hecha por otra agencia' } });
  registrar({ id: 'CP-63', nivel: 'Integración', tecnica: 'Seguridad', req: 'RF-10', titulo: 'Asociado de Andes apela la suspensión de un tour de Galápagos' }, r,
    { esperado: 'HTTP 403/404', conforme: r.status === 403 || r.status === 404, defecto: r.status === 200 ? 'DEF-20' : '—' });
}

// ---------- Bloque A · Unidad en SQL (transacciones con ROLLBACK) ----------
await sql({ id: 'CP-U-09', nivel: 'Unidad', tecnica: 'Caja blanca', req: 'RF-20, RNF-07', titulo: 'Dos reservas sobre el último cupo del tour 8' }, [
  'UPDATE tour SET cupos_disponibles = 1 WHERE idtour = 8',
  "CALL sp_registrar_reserva(1, 8, 1, 23.00, 'QR-QAUNIT00001')",
  "CALL sp_registrar_reserva(2, 8, 1, 23.00, 'QR-QAUNIT00002')",
  'SELECT idtour, cupos_totales, cupos_disponibles FROM tour WHERE idtour = 8',
], { esperado: 'La segunda reserva se rechaza y cupos_disponibles nunca es negativo',
  evaluar: (s) => (s.at(-1).filas?.[0]?.cupos_disponibles ?? 0) >= 0, defecto: 'DEF-01',
  nota: 'Reproduce a nivel de datos la sobreventa de HT-03. Todo se deshace con ROLLBACK.' });
await sql({ id: 'CP-U-10', nivel: 'Unidad', tecnica: 'Caja negra', req: 'RF-20', titulo: 'Descuento automático de 2 cupos (trigger)' }, [
  'SELECT idtour, cupos_disponibles AS antes FROM tour WHERE idtour = 8',
  "CALL sp_registrar_reserva(1, 8, 2, 46.00, 'QR-QAUNIT00003')",
  'SELECT idtour, cupos_disponibles AS despues FROM tour WHERE idtour = 8',
], { esperado: 'cupos_disponibles disminuye exactamente en 2', evaluar: (s) => s[0].filas[0].antes - s.at(-1).filas[0].despues === 2 });
await sql({ id: 'CP-U-08', nivel: 'Unidad', tecnica: 'Oráculo', req: 'RF-18, RF-04', titulo: 'Total de la BD frente al monto enviado a Stripe (precio 10,03 × 3)' }, [
  'SELECT ROUND(10.03 * 3 * 1.15, 2) AS total_bd, ROUND(ROUND(10.03 * 3 * 1.15, 2) / 3, 2) * 3 AS total_stripe',
], { esperado: 'Ambos totales iguales', evaluar: (s) => s[0].filas[0].total_bd === s[0].filas[0].total_stripe, defecto: 'DEF-13',
  nota: 'Replica la fórmula de pago.controller.js: unit_amount = Math.round((total / cupos) * 100).' });
await sql({ id: 'CP-U-11', nivel: 'Unidad', tecnica: 'Inspección de datos', req: 'RF-18, RNF-07', titulo: 'total_pago guardado frente a precio × cupos × 1,15' }, [
  `SELECT r.idreserva, r.cantidad_cupos, t.precio, r.total_pago, ROUND(t.precio * r.cantidad_cupos * 1.15, 2) AS esperado
   FROM reserva r JOIN tour t USING(idtour) WHERE r.codigo_qr NOT LIKE 'QR-QA%' ORDER BY 1`,
], { esperado: 'total_pago = esperado en todas las reservas', evaluar: (s) => s[0].filas.every((f) => f.total_pago === f.esperado), defecto: 'DEF-21' });

fs.mkdirSync(RESULTADOS, { recursive: true });
fs.writeFileSync(path.join(RESULTADOS, 'resultados.json'), JSON.stringify(resultados, null, 2));
const nc = resultados.filter((r) => r.veredicto === 'No conforme').length;
console.log(`\n${resultados.length} casos · ${resultados.length - nc} conformes · ${nc} no conformes`);
