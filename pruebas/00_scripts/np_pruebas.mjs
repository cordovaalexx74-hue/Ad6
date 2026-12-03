// SC-01 · Pruebas nuevas NP-01 a NP-12 del cambio «Agregar PayPal» (RF-38).
// Requisitos: fixtures_crear.mjs ejecutado, backend en marcha y PayPal en modo sandbox en backend/.env.
//
//   node np_pruebas.mjs preparar   → tours QA, casos sin aprobación (NP-01, 02, 04, 06, 08, 11)
//                                    y enlaces que hay que aprobar en PayPal / pagar en Stripe
//   (aprobar los enlaces con la sesión de TuristiQ CERRADA, para que el retorno no confirme el pago)
//   node np_pruebas.mjs ejecutar   → NP-05, NP-07, NP-09
//   node np_pruebas.mjs final      → NP-03, NP-10, NP-12 (después de los flujos por la interfaz) y carga
//   node np_pruebas.mjs limpiar    → borra tours QA, órdenes y reservas de estas pruebas
//
// Salida: 01_resultados/np_resultados.json (mismo formato que resultados.json) y np_estado.json.
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { API, BACKEND, CLAVE_QA, CUENTAS, RESULTADOS, nuevoCliente } from './_comun.mjs';

const paso = process.argv[2];
const F_RES = path.join(RESULTADOS, 'np_resultados.json');
const F_EST = path.join(RESULTADOS, 'np_estado.json');
const resultados = fs.existsSync(F_RES) ? JSON.parse(fs.readFileSync(F_RES, 'utf8')) : [];
const estado = fs.existsSync(F_EST) ? JSON.parse(fs.readFileSync(F_EST, 'utf8')) : {};
const guardar = () => {
  fs.writeFileSync(F_RES, JSON.stringify(resultados, null, 2));
  fs.writeFileSync(F_EST, JSON.stringify(estado, null, 2));
};

const PP = process.env.PAYPAL_API_BASE || 'https://api-m.sandbox.paypal.com';
const SECRETO = process.env.PAYPAL_CLIENT_SECRET;
const CLIENT_ID = process.env.PAYPAL_CLIENT_ID;

const recortar = (v) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v, null, 2);
  return s.length > 2200 ? s.slice(0, 2200) + '\n… (recortado)' : s;
};

// ---------- utilidades ----------
const tokens = {};
const ids = {};
async function http(metodo, ruta, { rol, body } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (rol) h.Authorization = `Bearer ${tokens[rol]}`;
  const t0 = performance.now();
  const r = await fetch(API + ruta, { method: metodo, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const ms = Math.round((performance.now() - t0) * 10) / 10;
  const texto = await r.text();
  let json; try { json = JSON.parse(texto); } catch { json = texto; }
  return { status: r.status, body: json, ms, texto,
    peticion: { metodo, url: API + ruta, autorizacion: rol ? `Bearer <token ${rol}>` : '(sin token)', body } };
}

let ppToken;
async function paypal(metodo, ruta) {
  if (!ppToken) {
    const r = await fetch(`${PP}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${CLIENT_ID}:${SECRETO}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    ppToken = (await r.json()).access_token;
  }
  const r = await fetch(PP + ruta, { method: metodo, headers: { Authorization: `Bearer ${ppToken}` } });
  return r.json();
}
const resumenOrden = (o) => ({
  id: o.id, status: o.status,
  amount: o.purchase_units?.[0]?.amount,
  captures: (o.purchase_units?.[0]?.payments?.captures ?? []).map((c) => ({ id: c.id, status: c.status, amount: c.amount })),
  refunds: (o.purchase_units?.[0]?.payments?.refunds ?? []).map((c) => ({ id: c.id, status: c.status, amount: c.amount })),
});

async function q(sql, p = []) {
  const db = nuevoCliente(); await db.connect();
  try { return (await db.query(sql, p)).rows; } finally { await db.end(); }
}

function registrar(caso, { esperado, obtenido, conforme, peticion, respuesta, defecto = '—', nota = '', veredicto }) {
  const i = resultados.findIndex((x) => x.id === caso.id);
  const fila = { ...caso, fecha: new Date().toISOString(), esperado, obtenido,
    veredicto: veredicto ?? (conforme ? 'Conforme' : 'No conforme'), defecto, nota,
    peticion, respuesta: { cuerpo: recortar(respuesta) } };
  if (i >= 0) resultados[i] = fila; else resultados.push(fila);
  console.log(`${caso.id.padEnd(9)} ${fila.veredicto.padEnd(12)} ${caso.titulo}`);
  guardar();
}

async function login() {
  for (const [rol, c] of Object.entries(CUENTAS)) {
    const r = await http('POST', '/login', { body: { correo: c.correo, contrasena: CLAVE_QA } });
    if (!r.body.token) throw new Error(`No se pudo iniciar sesión con ${rol}. ¿Se ejecutó fixtures_crear.mjs?`);
    tokens[rol] = r.body.token;
    ids[rol] = r.body.usuario?.id;
  }
}

const orden = (rol, idtour, cupos) =>
  http('POST', '/pagos/paypal/crear-orden', { rol, body: { idtour, idcliente: ids[rol], cantidad_cupos: cupos } });
const sesionStripe = (rol, idtour, cupos) =>
  http('POST', '/pagos/crear-checkout', { rol, body: { idtour, idcliente: ids[rol], cantidad_cupos: cupos } });
const capturar = (rol, idorden) => http('POST', '/pagos/paypal/capturar', { rol, body: { idorden } });
const cupos = async (idtour) => (await q('SELECT cupos_disponibles FROM tour WHERE idtour=$1', [idtour]))[0].cupos_disponibles;
const reservasDe = (idorden) => q('SELECT idreserva, idcliente, idtour, cantidad_cupos, total_pago, estado, codigo_qr, pasarela, referencia_pago FROM reserva WHERE referencia_pago=$1', [idorden]);
const fila = (idorden) => q('SELECT idorden, idcliente, idtour, cantidad_cupos, total, moneda, estado, idcaptura, idreserva, codigo_qr, detalle FROM pago_paypal WHERE idorden=$1', [idorden]);

// =====================================================================
if (paso === 'preparar') {
  await login();
  // Tours QA de la agencia 1 (Andes), copiando destino y clasificación del tour 3.
  const crearTour = async (nombre, cuposIni, estadoTour) => (await q(
    `INSERT INTO tour (idasociado, idclasificacion, nombre, descripcion, cupos_totales, cupos_disponibles, precio,
                       fecha_inicio, fecha_retorno, ubicacion_maps, estado, iddestino)
     SELECT 1, idclasificacion, $1, 'Tour de prueba de la auditoría (SC-01)', $2, $2, 30.00,
            CURRENT_DATE + 7, CURRENT_DATE + 8, ubicacion_maps, $3, iddestino FROM tour WHERE idtour = 3
     RETURNING idtour`, [nombre, cuposIni, estadoTour]))[0].idtour;
  estado.tourPP = await crearTour('QA SC-01 Tour PayPal', 20, 'Disponible');
  estado.tourUltimo = await crearTour('QA SC-01 Último cupo', 1, 'Disponible');
  estado.tourSusp = await crearTour('QA SC-01 Tour suspendido', 10, 'Suspendido');
  const T = estado.tourPP;
  console.log('Tours QA:', estado.tourPP, estado.tourUltimo, estado.tourSusp);

  // ---- NP-01 · crear orden válida ----
  {
    const r = await orden('clienteA', T, 2);
    const [{ total }] = await q('SELECT fn_calcular_total_tour($1, 2) AS total', [T]);
    const pp = r.body.idorden ? resumenOrden(await paypal('GET', `/v2/checkout/orders/${r.body.idorden}`)) : null;
    const coincide = pp && Number(pp.amount.value) === Number(total);
    const enlace = String(r.body.url || '');
    estado.ordenNP01 = r.body.idorden;
    registrar({ id: 'NP-01', nivel: 'Integración', tecnica: 'Funcional', req: 'RF-38, RF-18', titulo: 'Crear una orden de PayPal con datos válidos (2 cupos)' }, {
      esperado: '200 con el enlace de aprobación de PayPal; el monto de la orden coincide con fn_calcular_total_tour',
      obtenido: `HTTP ${r.status} · enlace ${enlace.includes('sandbox.paypal.com') ? 'sandbox.paypal.com' : '—'} · PayPal ${pp?.amount.value} ${pp?.amount.currency_code} · fn_calcular_total_tour ${total}`,
      conforme: r.status === 200 && enlace.includes('sandbox.paypal.com') && coincide,
      peticion: r.peticion, respuesta: { api_turistiq: r.body, orden_en_paypal: pp, fn_calcular_total_tour: total } });
  }

  // ---- NP-02 · validaciones previas ----
  {
    const antes = (await q('SELECT count(*)::int n FROM pago_paypal'))[0].n;
    const base = { idtour: T, idcliente: ids.clienteA };
    const casos = [
      ['a', 'Datos faltantes (sin idtour)', { idcliente: ids.clienteA, cantidad_cupos: 1 }, 400],
      ['b', 'Tour inexistente (99999)', { ...base, idtour: 99999, cantidad_cupos: 1 }, 404],
      ['c', 'Tour suspendido', { ...base, idtour: estado.tourSusp, cantidad_cupos: 1 }, 400],
      ['d', 'Cupos de más (21 con 20 disponibles)', { ...base, cantidad_cupos: 21 }, 400],
      ['e', 'Cantidad = -1', { ...base, cantidad_cupos: -1 }, 400],
      ['f', 'Cantidad = 0', { ...base, cantidad_cupos: 0 }, 400],
      ['g', 'Cantidad = 1.5', { ...base, cantidad_cupos: 1.5 }, 400],
      ['h', 'Cantidad = "abc"', { ...base, cantidad_cupos: 'abc' }, 400],
    ];
    const salida = [];
    for (const [k, t, body, esp] of casos) {
      const r = await http('POST', '/pagos/paypal/crear-orden', { rol: 'clienteA', body });
      salida.push({ subcaso: `NP-02${k}`, prueba: t, enviado: body, esperado: esp, obtenido: r.status, mensaje: r.body.error, ok: r.status === esp });
    }
    const despues = (await q('SELECT count(*)::int n FROM pago_paypal'))[0].n;
    const todos = salida.every((s) => s.ok) && antes === despues;
    registrar({ id: 'NP-02', nivel: 'Integración', tecnica: 'Valores límite y tabla de decisión', req: 'RF-19, DEF-17', titulo: 'Validaciones previas con PayPal (8 subcasos)' }, {
      esperado: '400 o 404 con mensaje claro y sin orden creada',
      obtenido: `${salida.filter((s) => s.ok).length}/8 subcasos con el código esperado · órdenes nuevas: ${despues - antes}`,
      conforme: todos, peticion: { metodo: 'POST', url: API + '/pagos/paypal/crear-orden', autorizacion: 'Bearer <token clienteA>', body: '8 cuerpos (ver respuesta)' },
      respuesta: { subcasos: salida, filas_pago_paypal_antes: antes, despues }, nota: 'Mismos valores que CP-01 a CP-12 de Stripe; en Stripe CP-05, 06 y 07 devuelven 500 (DEF-17).' });
  }

  // ---- NP-04 · capturar una orden no aprobada ----
  {
    const r = await capturar('clienteA', estado.ordenNP01);
    const reservas = await reservasDe(estado.ordenNP01);
    const pp = resumenOrden(await paypal('GET', `/v2/checkout/orders/${estado.ordenNP01}`));
    registrar({ id: 'NP-04', nivel: 'Integración', tecnica: 'Tabla de decisión', req: 'RF-05, RF-38', titulo: 'Capturar una orden no aprobada por el comprador' }, {
      esperado: '400 y ninguna reserva nueva', obtenido: `HTTP ${r.status} · estado en PayPal ${pp.status} · reservas ${reservas.length}`,
      conforme: r.status === 400 && reservas.length === 0, peticion: r.peticion,
      respuesta: { api_turistiq: r.body, orden_en_paypal: pp, reservas_con_esta_orden: reservas, fila_pago_paypal: await fila(estado.ordenNP01) },
      nota: 'La orden cancelada en PayPal queda en el mismo estado (no aprobada); su retorno por la interfaz se muestra en EV-SC01-UI-05.' });
  }

  // ---- NP-06 · capturar la orden de otro cliente ----
  {
    const r = await capturar('clienteB', estado.ordenNP01);
    const reservas = await reservasDe(estado.ordenNP01);
    registrar({ id: 'NP-06', nivel: 'Integración', tecnica: 'Seguridad', req: 'RIE-12, RF-10', titulo: 'Cliente B intenta capturar la orden del cliente A' }, {
      esperado: '403 y ninguna reserva nueva', obtenido: `HTTP ${r.status} · reservas ${reservas.length}`,
      conforme: r.status === 403 && reservas.length === 0, peticion: r.peticion,
      respuesta: { api_turistiq: r.body, dueño_de_la_orden: (await fila(estado.ordenNP01))[0]?.idcliente, cliente_B: ids.clienteB, reservas_con_esta_orden: reservas },
      nota: 'Contraste con Stripe: /pagos/confirmar no compara el dueño de la sesión (DEF-03).' });
  }

  // ---- NP-08 · total mostrado vs. PayPal vs. base de datos ----
  {
    const [{ precio }] = await q('SELECT precio FROM tour WHERE idtour=$1', [T]);
    const filas = [];
    for (const n of [1, 3, 7]) {
      const r = await orden('clienteA', T, n);
      const pp = resumenOrden(await paypal('GET', `/v2/checkout/orders/${r.body.idorden}`));
      const [{ total }] = await q('SELECT fn_calcular_total_tour($1, $2) AS total', [T, n]);
      // misma fórmula que detalle-tour.ts (subtotal + 15 %) y el formato de 2 decimales de la pantalla
      const mostrado = (Number(precio) * n + Number(precio) * n * 0.15).toFixed(2);
      filas.push({ cupos: n, total_mostrado: mostrado, monto_paypal: pp.amount.value, fn_calcular_total_tour: Number(total).toFixed(2), total_guardado_orden: (await fila(r.body.idorden))[0].total,
        coincide: mostrado === pp.amount.value && pp.amount.value === Number(total).toFixed(2) });
    }
    registrar({ id: 'NP-08', nivel: 'Integración', tecnica: 'Valores límite', req: 'RIE-14, RF-18, DEF-13', titulo: 'Total mostrado, monto en PayPal y total guardado con 1, 3 y 7 cupos' }, {
      esperado: 'Los tres valores coinciden al centavo', obtenido: filas.map((f) => `${f.cupos} cupo(s): ${f.total_mostrado} / ${f.monto_paypal} / ${f.fn_calcular_total_tour}`).join(' · '),
      conforme: filas.every((f) => f.coincide), peticion: { metodo: 'POST', url: API + '/pagos/paypal/crear-orden', autorizacion: 'Bearer <token clienteA>', body: 'cantidad_cupos = 1, 3 y 7 sobre el tour QA (precio 30,00)' },
      respuesta: filas, nota: 'Al capturar, el controlador vuelve a comparar el monto cobrado con el total guardado y reembolsa si difiere.' });
  }

  // ---- NP-11 · credenciales y modo ----
  {
    const raiz = path.resolve(BACKEND, '..');
    const rastreados = execSync('git ls-files', { cwd: raiz }).toString().split('\n').filter(Boolean);
    const envRastreado = rastreados.filter((f) => /(^|\/)\.env$/.test(f));
    const ignorado = execSync('git check-ignore -v backend/.env', { cwd: raiz }).toString().trim();
    // Busca el secreto en todos los archivos del proyecto (sin node_modules ni el propio .env)
    const conSecreto = [];
    const recorrer = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (['node_modules', '.git', '.angular', 'uploads'].includes(e.name)) continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) recorrer(p);
        else if (e.name !== '.env' && fs.statSync(p).size < 2e6 && fs.readFileSync(p, 'utf8').includes(SECRETO)) conSecreto.push(path.relative(raiz, p));
      }
    };
    recorrer(raiz);
    const respuestas = JSON.stringify(resultados);
    const enRespuestas = respuestas.includes(SECRETO) || respuestas.includes(CLIENT_ID);
    const est = await http('GET', '/pagos/paypal/estado');
    const ok = envRastreado.length === 0 && ignorado.includes('.gitignore') && conSecreto.length === 0 && !enRespuestas && est.body.modo === 'sandbox' && PP.includes('sandbox');
    registrar({ id: 'NP-11', nivel: 'Sistema', tecnica: 'Inspección y seguridad', req: 'RIE-15, RNF-01, DEF-08', titulo: 'Credenciales de PayPal fuera del repositorio y de las respuestas; modo de pruebas' }, {
      esperado: 'Sin secretos expuestos y sin mezcla de modos', obtenido: `.env rastreado por git: ${envRastreado.length ? 'sí' : 'no'} · archivos con el secreto: ${conSecreto.length} · secreto o Client ID en respuestas: ${enRespuestas ? 'sí' : 'no'} · modo: ${est.body.modo}`,
      conforme: ok, peticion: { metodo: 'Inspección + GET', url: `git ls-files · git check-ignore · búsqueda del secreto en ${raiz} · ${API}/pagos/paypal/estado` },
      respuesta: { archivos_env_rastreados: envRastreado, regla_gitignore: ignorado, archivos_con_el_secreto: conSecreto, secreto_en_respuestas_api: enRespuestas, estado_paypal: est.body, PAYPAL_API_BASE: PP },
      nota: 'El secreto no se imprime; solo se busca. .env.example documenta las variables sin valores.' });
  }

  // ---- órdenes y sesiones que hay que aprobar a mano ----
  const o05 = await orden('clienteA', T, 2);
  const o09 = await orden('clienteA', T, 1);
  const o07a = await orden('clienteA', estado.tourUltimo, 1);
  const o07b = await orden('clienteA', estado.tourUltimo, 1);
  const s07a = await sesionStripe('clienteB', estado.tourUltimo, 1);
  const s07b = await sesionStripe('clienteB', estado.tourUltimo, 1);
  Object.assign(estado, { ordenNP05: o05.body.idorden, ordenNP09: o09.body.idorden, ordenNP07a: o07a.body.idorden, ordenNP07b: o07b.body.idorden,
    stripeNP07a: s07a.body.url, stripeNP07b: s07b.body.url, ids });
  guardar();
  console.log('\nAprobar en PayPal (sesión de TuristiQ cerrada):');
  for (const [k, r] of [['NP-05', o05], ['NP-09', o09], ['NP-07a', o07a], ['NP-07b', o07b]]) console.log(k, r.body.url);
  console.log('\nPagar en Stripe con la tarjeta de prueba 4242 (sesión de TuristiQ cerrada):');
  console.log('NP-07a', s07a.body.url); console.log('NP-07b', s07b.body.url);
}

// =====================================================================
if (paso === 'ejecutar') {
  await login();
  const T = estado.tourPP;

  // ---- NP-05 · doble captura ----
  {
    const id = estado.ordenNP05;
    const cAntes = await cupos(T);
    const ppAntes = resumenOrden(await paypal('GET', `/v2/checkout/orders/${id}`));
    const paralelas = await Promise.all(Array.from({ length: 5 }, () => capturar('clienteA', id)));
    const s1 = await capturar('clienteA', id);
    const s2 = await capturar('clienteA', id);
    const reservas = await reservasDe(id);
    const cDespues = await cupos(T);
    const ppDespues = resumenOrden(await paypal('GET', `/v2/checkout/orders/${id}`));
    const ok = reservas.length === 1 && cAntes - cDespues === 2 && ppDespues.captures.length === 1;
    estado.qrNP05 = reservas[0]?.codigo_qr;
    registrar({ id: 'NP-05', nivel: 'Integración', tecnica: 'Concurrencia', req: 'RIE-11, DEF-02', titulo: 'Capturar la misma orden cinco veces en paralelo y dos seguidas' }, {
      esperado: 'Una sola reserva y los cupos descontados una vez',
      obtenido: `Paralelas: ${paralelas.map((r) => r.status).join(', ')} · seguidas: ${s1.status}, ${s2.status} · reservas ${reservas.length} · cupos ${cAntes} → ${cDespues} (orden de 2) · capturas en PayPal ${ppDespues.captures.length}`,
      conforme: ok, peticion: { metodo: 'POST ×7', url: API + '/pagos/paypal/capturar', autorizacion: 'Bearer <token clienteA>', body: { idorden: id } },
      respuesta: { orden_antes: ppAntes, respuestas_paralelas: paralelas.map((r) => ({ status: r.status, body: r.body })), seguidas: [s1, s2].map((r) => ({ status: r.status, body: r.body })), reservas_con_esta_orden: reservas, orden_despues: ppDespues, fila_pago_paypal: await fila(id) } });
  }

  // ---- NP-09 · aprobado pero el cliente no volvió ----
  {
    const id = estado.ordenNP09;
    const ppAntes = resumenOrden(await paypal('GET', `/v2/checkout/orders/${id}`));
    const filaAntes = await fila(id);
    const resAntes = await reservasDe(id);
    const conc = await http('POST', '/pagos/paypal/conciliar', { rol: 'clienteA' });
    const ppDespues = resumenOrden(await paypal('GET', `/v2/checkout/orders/${id}`));
    const resDespues = await reservasDe(id);
    const ok = ppAntes.status === 'APPROVED' && ppAntes.captures.length === 0 && resAntes.length === 0 && resDespues.length === 1 && ppDespues.status === 'COMPLETED';
    registrar({ id: 'NP-09', nivel: 'Sistema', tecnica: 'Recuperación', req: 'RIE-13, DEF-04', titulo: 'Pago aprobado en PayPal sin volver a la aplicación' }, {
      esperado: 'Hay reserva o reembolso; nunca un cobro sin boleto',
      obtenido: `Antes: PayPal ${ppAntes.status}, capturas ${ppAntes.captures.length}, reservas ${resAntes.length} (no hubo cobro) · conciliación HTTP ${conc.status} · después: PayPal ${ppDespues.status}, reservas ${resDespues.length}`,
      conforme: ok, peticion: conc.peticion,
      respuesta: { orden_antes: ppAntes, fila_antes: filaAntes, reservas_antes: resAntes, conciliacion: conc.body, orden_despues: ppDespues, reservas_despues: resDespues },
      nota: 'Se aprobó el pago con la sesión de TuristiQ cerrada, de modo que el retorno no confirmó nada (equivale a cerrar el navegador). Con intent CAPTURE, PayPal no cobra hasta la captura. La conciliación también corre sola cada PAYPAL_CONCILIAR_MIN minutos (5 por defecto; se subió durante las pruebas para controlar el momento).' });
  }
}

// =====================================================================
// NP-07 en su propia fase: el primer intento (dentro de «ejecutar») quedó inválido porque la
// conciliación de NP-09 procesó también las órdenes pendientes de NP-07 (ver NP-07-I1).
if (paso === 'prep07') {
  await login();
  estado.tourUltimo2 = (await q(
    `INSERT INTO tour (idasociado, idclasificacion, nombre, descripcion, cupos_totales, cupos_disponibles, precio,
                       fecha_inicio, fecha_retorno, ubicacion_maps, estado, iddestino)
     SELECT 1, idclasificacion, 'QA SC-01 Último cupo (repetición)', 'Tour de prueba de la auditoría (SC-01)', 1, 1, 30.00,
            CURRENT_DATE + 7, CURRENT_DATE + 8, ubicacion_maps, 'Disponible', iddestino FROM tour WHERE idtour = 3
     RETURNING idtour`))[0].idtour;
  const U = estado.tourUltimo2;
  const oa = await orden('clienteA', U, 1), ob = await orden('clienteA', U, 1);
  const sa = await sesionStripe('clienteB', U, 1), sb = await sesionStripe('clienteB', U, 1);
  Object.assign(estado, { ordenNP07a2: oa.body.idorden, ordenNP07b2: ob.body.idorden, stripeNP07a2: sa.body.url, stripeNP07b2: sb.body.url });
  guardar();
  console.log('Tour', U, '\nPayPal a:', oa.body.idorden, '\nPayPal b:', ob.body.idorden, '\nStripe a:', sa.body.url, '\nStripe b:', sb.body.url);
}

if (paso === 'ej07') {
  await login();
  estado.tourUltimo = estado.tourUltimo2;
  estado.ordenNP07a = estado.ordenNP07a2; estado.ordenNP07b = estado.ordenNP07b2;
  estado.stripeNP07a = estado.stripeNP07a2; estado.stripeNP07b = estado.stripeNP07b2;
  // ---- NP-07 · última plaza entre Stripe y PayPal ----
  {
    const U = estado.tourUltimo;
    const sid = (url) => url.match(/cs_test_[A-Za-z0-9]+/)[0];
    const confirmarStripe = (url) => http('POST', '/pagos/confirmar', { rol: 'clienteB', body: { session_id: sid(url) } });
    // a) Stripe confirma primero, luego PayPal
    const a0 = await cupos(U);
    const aS = await confirmarStripe(estado.stripeNP07a);
    const a1 = await cupos(U);
    const aP = await capturar('clienteA', estado.ordenNP07a);
    const a2 = await cupos(U);
    const aPP = resumenOrden(await paypal('GET', `/v2/checkout/orders/${estado.ordenNP07a}`));
    const aOk = aS.status === 200 && aP.status === 409 && a2 === 0 && aPP.refunds.length + (aPP.captures[0]?.status === 'REFUNDED' ? 1 : 0) > 0;
    // b) se repone 1 cupo (preparación) y PayPal confirma primero, luego Stripe
    await q('UPDATE tour SET cupos_disponibles = 1 WHERE idtour = $1', [U]);
    const b0 = await cupos(U);
    const bP = await capturar('clienteA', estado.ordenNP07b);
    const b1 = await cupos(U);
    const bS = await confirmarStripe(estado.stripeNP07b);
    const b2 = await cupos(U);
    const reservasU = await q('SELECT idreserva, idcliente, cantidad_cupos, pasarela, referencia_pago, codigo_qr FROM reserva WHERE idtour=$1 ORDER BY idreserva', [U]);
    const bOk = b2 >= 0;
    registrar({ id: 'NP-07', nivel: 'Sistema', tecnica: 'Concurrencia entre pasarelas', req: 'RF-20, DEF-01', titulo: 'Última plaza: un cliente paga con Stripe y otro con PayPal' }, {
      esperado: 'Una sola reserva y cupos_disponibles nunca negativo',
      obtenido: `a) Stripe primero: Stripe ${aS.status}, PayPal ${aP.status} (reembolso), cupos ${a0}→${a1}→${a2} · b) PayPal primero: PayPal ${bP.status}, Stripe ${bS.status}, cupos ${b0}→${b1}→${b2}`,
      conforme: aOk && bOk, peticion: { metodo: 'POST', url: `${API}/pagos/confirmar (clienteB) y ${API}/pagos/paypal/capturar (clienteA)`, body: 'tour QA con 1 cupo' },
      respuesta: { a: { stripe: aS.body, paypal: aP.body, orden_paypal: aPP, cupos: [a0, a1, a2] }, b: { paypal: bP.body, stripe: bS.body, cupos: [b0, b1, b2] }, reservas_del_tour: reservasU },
      defecto: aOk && bOk ? '—' : 'DEF-01',
      nota: 'El camino de PayPal bloquea el tour y reembolsa si ya no hay cupo. El camino de Stripe no se modificó (fuera del alcance de SC-01) y conserva DEF-01: si confirma después, deja el cupo en negativo.' });
  }
}

// =====================================================================
if (paso === 'final') {
  await login();
  const T = estado.tourPP;
  const reservasT = await q("SELECT idreserva, idcliente, cantidad_cupos, total_pago, estado, codigo_qr, pasarela, referencia_pago, fecha_reserva FROM reserva WHERE idtour=$1 ORDER BY idreserva", [T]);
  // ---- NP-03 · captura de orden aprobada por la interfaz ----
  {
    const ui = reservasT.filter((r) => r.pasarela === 'paypal' && r.idcliente === ids.clienteA && ![estado.ordenNP05, estado.ordenNP09].includes(r.referencia_pago)).at(-1);
    const f = ui ? await fila(ui.referencia_pago) : [];
    const pp = ui ? resumenOrden(await paypal('GET', `/v2/checkout/orders/${ui.referencia_pago}`)) : null;
    estado.qrNP03 = ui?.codigo_qr; estado.ordenNP03 = ui?.referencia_pago;
    registrar({ id: 'NP-03', nivel: 'Sistema', tecnica: 'Funcional (interfaz)', req: 'RF-38, RF-05, RF-03', titulo: 'Capturar una orden aprobada (flujo completo por la interfaz)' }, {
      esperado: '200 con código QR (QR- más 12 hexadecimales) y una fila nueva en reserva',
      obtenido: ui ? `Reserva ${ui.idreserva} · ${ui.codigo_qr} · pasarela ${ui.pasarela} · PayPal ${pp.status} ${pp.captures[0]?.amount.value} USD` : 'Sin reserva',
      conforme: !!ui && /^QR-[0-9A-F]{12}$/.test(ui.codigo_qr) && pp.status === 'COMPLETED' && Number(pp.captures[0].amount.value) === Number(ui.total_pago),
      peticion: { metodo: 'Interfaz', url: 'Detalle del tour → «Pagar con PayPal» → PayPal sandbox → /pago-reserva → POST /api/pagos/paypal/capturar' },
      respuesta: { reserva: ui, fila_pago_paypal: f, orden_en_paypal: pp }, nota: 'Capturas EV-SC01-UI-01 a UI-04.' });
  }
  // ---- NP-10 · check-in de un QR pagado por PayPal frente a uno pagado por Stripe ----
  {
    const qrPP = estado.qrNP03;
    const st = reservasT.filter((r) => r.pasarela === 'stripe').at(-1);
    const qrST = st?.codigo_qr;
    const secuencia = async (codigo) => {
      const pasos = [];
      for (const [rol, t] of [['verif2', 'Verificador de otra agencia'], ['verif1', 'Verificador de la agencia, segunda lectura']]) {
        const r = await http('PUT', '/verificador/reservas/checkin-qr', { rol, body: { codigo_qr: codigo } });
        pasos.push({ paso: t, status: r.status, body: r.body });
      }
      return pasos;
    };
    const sPP = await secuencia(qrPP);
    const sST = await secuencia(qrST);
    const iguales = sPP.every((p, i) => p.status === sST[i].status);
    registrar({ id: 'NP-10', nivel: 'Integración', tecnica: 'Regresión', req: 'RF-08, RF-30, DEF-05 a DEF-07', titulo: 'Check-in de un QR pagado por PayPal frente a uno pagado por Stripe' }, {
      esperado: 'Las mismas reglas que con un QR pagado por Stripe',
      obtenido: `PayPal: ${sPP.map((p) => p.status).join(' → ')} · Stripe: ${sST.map((p) => p.status).join(' → ')}`,
      conforme: iguales, peticion: { metodo: 'PUT ×4', url: API + '/verificador/reservas/checkin-qr', body: { qr_paypal: qrPP, qr_stripe: qrST } },
      respuesta: { paypal: sPP, stripe: sST },
      defecto: sPP[0].status === 200 ? 'DEF-05 (sigue abierto en ambas pasarelas)' : '—',
      nota: 'El QR de PayPal se comporta igual que el de Stripe. Las reglas en sí siguen con DEF-05 (otra agencia puede validar), igual que en CP-35; el cambio no las empeora ni las corrige.' });
  }
  // ---- NP-12 · regresión de Stripe y pasarela guardada ----
  {
    const st = reservasT.filter((r) => r.pasarela === 'stripe' && r.idcliente === ids.clienteB).at(-1);
    const todas = await q("SELECT r.idreserva, t.nombre AS tour, r.pasarela, r.referencia_pago, r.codigo_qr, r.total_pago FROM reserva r JOIN tour t USING(idtour) WHERE r.idtour = ANY($1) ORDER BY r.idreserva", [[T, estado.tourUltimo, estado.tourUltimo2]]);
    const vista = await http('GET', `/reservas/cliente/${ids.clienteB}`, { rol: 'clienteB' });
    const ok = !!st && todas.every((r) => ['stripe', 'paypal'].includes(r.pasarela)) && Array.isArray(vista.body) && vista.body.some((x) => x.codigo_qr === st.codigo_qr && x.pasarela === 'stripe');
    registrar({ id: 'NP-12', nivel: 'Sistema', tecnica: 'Regresión (interfaz)', req: 'RF-04, RIE-16', titulo: 'Flujo completo con Stripe después del cambio y pasarela de cada reserva' }, {
      esperado: 'Stripe funciona igual y cada reserva indica su pasarela',
      obtenido: st ? `Reserva Stripe ${st.idreserva} (${st.codigo_qr}) · ${todas.length} reservas QA, todas con pasarela · «Mis reservas» devuelve la pasarela` : 'Sin reserva de Stripe',
      conforme: ok, peticion: { metodo: 'Interfaz + GET', url: `Detalle del tour → «Pagar con tarjeta (Stripe)» → checkout.stripe.com → /pago-reserva · GET ${API}/reservas/cliente/${ids.clienteB}` },
      respuesta: { reserva_stripe: st, reservas_qa_con_pasarela: todas, mis_reservas_cliente_B: vista.body }, nota: 'Capturas EV-SC01-UI-06 a UI-08.' });
  }
  // ---- Carga sobre el flujo nuevo (aclaración 8) ----
  {
    const escenarios = [];
    for (const n of [10, 50]) {
      const tiempos = []; let errores = 0;
      const t0 = performance.now();
      await Promise.all(Array.from({ length: n }, async () => {
        const r = await orden('clienteA', T, 1);
        tiempos.push(r.ms); if (r.status !== 200) errores++;
      }));
      const dur = (performance.now() - t0) / 1000;
      tiempos.sort((a, b) => a - b);
      const p = (x) => tiempos[Math.min(tiempos.length - 1, Math.ceil(x * tiempos.length) - 1)];
      escenarios.push({ usuarios_concurrentes: n, operacion: 'POST /pagos/paypal/crear-orden', peticiones: n, p50_ms: p(0.5), p95_ms: p(0.95), max_ms: tiempos.at(-1), tasa_error_pct: Math.round((errores / n) * 1000) / 10, peticiones_por_segundo: Math.round((n / dur) * 10) / 10 });
    }
    const ok = escenarios.every((e) => e.tasa_error_pct === 0);
    registrar({ id: 'NP-CARGA', nivel: 'Sistema', tecnica: 'Rendimiento', req: 'RNF-02', titulo: 'Crear órdenes de PayPal con 10 y 50 usuarios concurrentes' }, {
      esperado: '0 % de errores; tiempos registrados como línea base del flujo nuevo',
      obtenido: escenarios.map((e) => `${e.usuarios_concurrentes} usuarios: p95 ${e.p95_ms} ms, errores ${e.tasa_error_pct} %`).join(' · '),
      conforme: ok, peticion: { metodo: 'POST concurrente', url: API + '/pagos/paypal/crear-orden', body: '1 cupo del tour QA' }, respuesta: escenarios,
      nota: 'Incluye la llamada a la API sandbox de PayPal. Complementa EV-F7-CARGA (catálogo e inicio de sesión).' });
  }
}

// =====================================================================
if (paso === 'limpiar') {
  const db = nuevoCliente(); await db.connect();
  // Todos los tours QA de SC-01 se identifican por su nombre (incluye el del intento inválido NP-07-I1).
  const tours = (await db.query("SELECT idtour FROM tour WHERE nombre LIKE 'QA SC-01%'")).rows.map((r) => r.idtour);
  await db.query('BEGIN');
  const r1 = await db.query('DELETE FROM pago_paypal WHERE idtour = ANY($1)', [tours]);
  const r2 = await db.query('DELETE FROM reserva WHERE idtour = ANY($1)', [tours]);
  const r3 = await db.query('DELETE FROM tour WHERE idtour = ANY($1)', [tours]);
  await db.query('COMMIT'); await db.end();
  console.log(`Borrado: ${r1.rowCount} órdenes PayPal, ${r2.rowCount} reservas, ${r3.rowCount} tours QA`);
}

if (!['preparar', 'ejecutar', 'prep07', 'ej07', 'final', 'limpiar'].includes(paso)) console.log('Uso: node np_pruebas.mjs preparar|ejecutar|prep07|ej07|final|limpiar');
