// Genera las páginas de evidencia del cambio SC-01 (PayPal) para capturarlas.
// Entrada: 01_resultados/np_resultados.json, np_foto_bd.json y la copia «antes» de 03_cambio_SC-01.
// Salida: 01_resultados/html_sc01/ (NP-xx.html, index.html, BD.html, CODIGO.html)
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { BACKEND, RESULTADOS } from './_comun.mjs';

const dir = path.join(RESULTADOS, 'html_sc01');
fs.mkdirSync(dir, { recursive: true });
const casos = JSON.parse(fs.readFileSync(path.join(RESULTADOS, 'np_resultados.json'), 'utf8'))
  .sort((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true }));
const foto = JSON.parse(fs.readFileSync(path.join(RESULTADOS, 'np_foto_bd.json'), 'utf8'));
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const clase = (v) => (v === 'Conforme' ? 'ok' : v.startsWith('Inválido') ? 'inv' : 'nok');

const estilo = `<style>
body{font-family:Segoe UI,Arial,sans-serif;margin:0;background:#f4f6f8;color:#1d2433}
.hoja{max-width:980px;margin:18px auto;background:#fff;border:1px solid #d9dee5;border-radius:8px;overflow:hidden}
header{padding:14px 20px;background:#003087;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px}
header h1{font-size:19px;margin:0} header span{font-size:12px;opacity:.85}
.v{padding:4px 12px;border-radius:14px;font-weight:700;font-size:13px;white-space:nowrap}
.ok{background:#d8f3e0;color:#146c2e}.nok{background:#fde2e1;color:#a4161a}.inv{background:#fff1c2;color:#7a5200}
table{border-collapse:collapse;width:100%;font-size:13px} td,th{border-bottom:1px solid #e6e9ee;padding:7px 12px;text-align:left;vertical-align:top}
th{width:170px;background:#f7f9fb;color:#4a5568;font-weight:600}
pre{margin:0;background:#0f1724;color:#d6e2f0;padding:10px 12px;border-radius:6px;font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:430px;overflow:hidden}
.add{color:#7ee787}.del{color:#ff7b72}.hunk{color:#79c0ff}
footer{font-size:11px;color:#6b7280;padding:8px 20px;border-top:1px solid #e6e9ee}
h2{font-size:15px;margin:16px 20px 6px}
</style>`;
const pagina = (titulo, cuerpo, ancho = 980) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>${estilo}<style>.hoja{max-width:${ancho}px}</style></head><body><div class="hoja">${cuerpo}</div></body></html>`;

for (const c of casos) {
  const body = c.peticion?.body;
  fs.writeFileSync(path.join(dir, `${c.id}.html`), pagina(c.id, `
<header><div><h1>EV-SC01-${esc(c.id)} · ${esc(c.titulo)}</h1><span>TuristiQ · Solicitud de cambio SC-01 (PayPal, modo sandbox) · ejecución ${esc(new Date(c.fecha).toLocaleString('es-EC'))}</span></div>
<span class="v ${clase(c.veredicto)}">${esc(c.veredicto)}</span></header>
<table>
<tr><th>Requisito o riesgo</th><td>${esc(c.req)}</td></tr>
<tr><th>Nivel · técnica</th><td>${esc(c.nivel)} · ${esc(c.tecnica)}</td></tr>
<tr><th>Petición</th><td><pre>${esc(c.peticion?.metodo)} ${esc(c.peticion?.url)}${c.peticion?.autorizacion ? '\nAuthorization: ' + esc(c.peticion.autorizacion) : ''}${body !== undefined ? '\n\n' + esc(typeof body === 'string' ? body : JSON.stringify(body, null, 2)) : ''}</pre></td></tr>
<tr><th>Resultado esperado</th><td>${esc(c.esperado)}</td></tr>
<tr><th>Resultado obtenido</th><td><b>${esc(c.obtenido)}</b></td></tr>
<tr><th>Respuesta y datos</th><td><pre>${esc(c.respuesta?.cuerpo)}</pre></td></tr>
<tr><th>Defecto vinculado</th><td>${esc(c.defecto)}</td></tr>
${c.nota ? `<tr><th>Nota</th><td>${esc(c.nota)}</td></tr>` : ''}
</table><footer>Generado por 00_scripts/np_pruebas.mjs · resultado completo en 01_resultados/np_resultados.json</footer>`));
}

// ---- resumen ----
const validos = casos.filter((c) => /^NP-\d\d$/.test(c.id));
const conf = validos.filter((c) => c.veredicto === 'Conforme').length;
const filas = casos.map((c) => `<tr><td><b>${esc(c.id)}</b></td><td>${esc(c.req)}</td><td>${esc(c.titulo)}</td><td>${esc(c.esperado)}</td><td>${esc(c.obtenido)}</td><td><span class="v ${clase(c.veredicto)}">${esc(c.veredicto)}</span></td></tr>`).join('');
fs.writeFileSync(path.join(dir, 'index.html'), pagina('Resumen SC-01', `
<header><div><h1>EV-SC01-RESUMEN · Pruebas NP-01 a NP-12 del cambio PayPal</h1><span>${validos.length} pruebas · ${conf} conformes · ${validos.length - conf} no conformes · más 1 intento inválido repetido y la medición de carga</span></div></header>
<table><tr><th style="width:auto">ID</th><th style="width:auto">Requisito / riesgo</th><th style="width:auto">Prueba</th><th style="width:auto">Esperado</th><th style="width:auto">Obtenido</th><th style="width:auto">Veredicto</th></tr>${filas}</table>
<footer>PayPal en modo sandbox (api-m.sandbox.paypal.com) · Stripe en modo de prueba · datos QA de fixtures_crear.mjs y tours «QA SC-01» creados por np_pruebas.mjs</footer>`, 1400));

// ---- base de datos ----
const tabla = (filas) => {
  if (!filas.length) return '<p style="margin:0 20px">(sin filas)</p>';
  const cols = Object.keys(filas[0]);
  return `<table><tr>${cols.map((k) => `<th style="width:auto">${esc(k)}</th>`).join('')}</tr>${filas.map((f) => `<tr>${cols.map((k) => `<td>${esc(f[k])}</td>`).join('')}</tr>`).join('')}</table>`;
};
const ordenesCarga = foto.pago_paypal.filter((o) => o.estado === 'CREADA');
const ordenes = foto.pago_paypal.filter((o) => o.estado !== 'CREADA');
fs.writeFileSync(path.join(dir, 'BD.html'), pagina('Base de datos SC-01', `
<header><div><h1>EV-SC01-BD · Base de datos después de las pruebas</h1><span>PostgreSQL · touristiq · ${esc(new Date(foto.fecha).toLocaleString('es-EC'))}</span></div></header>
<h2>1. Columnas nuevas en reserva (migración SC-01_paypal.sql)</h2>${tabla(foto.esquema_reserva)}${tabla(foto.restricciones)}
<h2>2. Reservas anteriores al cambio, por pasarela</h2>${tabla(foto.reservas_previas_por_pasarela)}
<h2>3. Reservas de los tours QA: cada una indica su pasarela (RIE-16)</h2>${tabla(foto.reservas)}
<h2>4. Órdenes de PayPal capturadas o reembolsadas</h2>${tabla(ordenes)}
<p style="margin:6px 20px;font-size:12px;color:#4a5568">Además hay ${ordenesCarga.length} órdenes en estado CREADA (creadas por NP-01, NP-08, la cancelación y la medición de carga; nunca aprobadas, por lo que no hubo cobro).</p>
<h2>5. Cupos de los tours QA</h2>${tabla(foto.cupos)}
<footer>Generado por 00_scripts/np_foto_bd.mjs y reporte_np_html.mjs · el tour «Último cupo (repetición)» queda en −1 por la confirmación de Stripe en NP-07 b) (DEF-01)</footer>`, 1300));

// ---- código ----
const raiz = path.resolve(BACKEND, '..');
const antes = path.resolve(RESULTADOS, '..', '03_cambio_SC-01', 'antes');
const modificados = ['backend/src/routes/pago/pago.routes.js', 'backend/src/app.js', 'src/app/components/detalle-tour/detalle-tour.html', 'src/app/components/detalle-tour/detalle-tour.ts', 'src/app/components/pago-reserva/pago-reserva.ts', 'src/app/components/pago-reserva/pago-reserva.html', 'src/app/components/mis-reservas/mis-reservas.html', '.gitignore'];
const nuevos = ['backend/migraciones/SC-01_paypal.sql', 'backend/src/services/paypal.service.js', 'backend/src/repositories/pago/paypal.repository.js', 'backend/src/controllers/pago/paypal.controller.js', 'backend/.env.example'];
const loc = (f) => fs.readFileSync(path.join(raiz, f), 'utf8').split(/\r?\n/).filter((l) => l.trim() && !/^\s*(\/\/|--|\*|\/\*)/.test(l)).length;
const diff = (f) => {
  try { execSync(`git diff --no-index --unified=1 "${path.join(antes, f)}" "${path.join(raiz, f)}"`, { stdio: 'pipe' }); return ''; }
  catch (e) { return e.stdout.toString(); }
};
let totalMas = 0, totalMenos = 0;
const filasMod = modificados.map((f) => {
  const d = diff(f).split('\n');
  const mas = d.filter((l) => l.startsWith('+') && !l.startsWith('+++')).length;
  const menos = d.filter((l) => l.startsWith('-') && !l.startsWith('---')).length;
  totalMas += mas; totalMenos += menos;
  return `<tr><td>${esc(f)}</td><td>Modificado</td><td>+${mas} / −${menos}</td></tr>`;
}).join('');
let totalNuevo = 0;
const filasNuevas = nuevos.map((f) => { const n = loc(f); if (!f.endsWith('.example')) totalNuevo += n; return `<tr><td>${esc(f)}</td><td>Nuevo</td><td>${n} líneas de código</td></tr>`; }).join('');
const colorear = (t) => esc(t).split('\n').filter((l) => !/^(diff --git|index |warning|--- |\+\+\+ )/.test(l)).map((l) => l.startsWith('@@') ? `<span class="hunk">${l}</span>` : l.startsWith('+') ? `<span class="add">${l}</span>` : l.startsWith('-') ? `<span class="del">${l}</span>` : l).join('\n').replace(new RegExp(esc(antes.replace(/\\/g, '/')), 'g'), 'antes').replace(new RegExp(esc(raiz.replace(/\\/g, '/')), 'g'), 'después');
fs.writeFileSync(path.join(dir, 'CODIGO.html'), pagina('Código SC-01', `
<header><div><h1>EV-SC01-CODIGO · Cambios en el código de TuristiQ</h1><span>Comparación con la copia «antes» guardada en 03_cambio_SC-01/antes</span></div></header>
<table><tr><th style="width:auto">Archivo</th><th style="width:auto">Tipo</th><th style="width:auto">Tamaño del cambio</th></tr>${filasNuevas}${filasMod}
<tr><td><b>Total</b></td><td></td><td><b>${totalNuevo} líneas nuevas en 4 archivos de código · +${totalMas} / −${totalMenos} en ${modificados.length} archivos existentes</b></td></tr></table>
<h2>Rutas nuevas (pago.routes.js)</h2><div style="padding:0 20px 8px"><pre><span class="del">--- antes/backend/src/routes/pago/pago.routes.js</span>
<span class="add">+++ después/backend/src/routes/pago/pago.routes.js</span>
${colorear(diff('backend/src/routes/pago/pago.routes.js'))}</pre></div>
<h2>Botón «Pagar con PayPal» (detalle-tour.html)</h2><div style="padding:0 20px 14px"><pre><span class="del">--- antes/src/app/components/detalle-tour/detalle-tour.html</span>
<span class="add">+++ después/src/app/components/detalle-tour/detalle-tour.html</span>
${colorear(diff('src/app/components/detalle-tour/detalle-tour.html'))}</pre></div>
<footer>Generado por 00_scripts/reporte_np_html.mjs · el flujo de Stripe (pago.controller.js) no se modificó</footer>`, 1100));

console.log(`Páginas en ${dir}: ${casos.length} casos + index + BD + CODIGO · código nuevo ${totalNuevo} LOC · modificado +${totalMas}/−${totalMenos}`);

// ---- regresión de la Fase 7 después del cambio ----
{
  const a = JSON.parse(fs.readFileSync(path.join(RESULTADOS, 'resultados.json'), 'utf8'));
  const bPath = path.join(RESULTADOS, 'resultados_regresion_SC01.json');
  if (fs.existsSync(bPath)) {
    const b = new Map(JSON.parse(fs.readFileSync(bPath, 'utf8')).map((c) => [c.id, c]));
    const filasR = a.map((c) => { const d = b.get(c.id); const igual = d && d.veredicto === c.veredicto;
      return `<tr><td><b>${esc(c.id)}</b></td><td>${esc(c.titulo)}</td><td>${esc(c.veredicto)}</td><td>${esc(d?.veredicto ?? '—')}</td><td><span class="v ${igual ? 'ok' : 'nok'}">${igual ? 'Igual' : 'Cambió'}</span></td></tr>`; }).join('');
    const iguales = a.filter((c) => b.get(c.id)?.veredicto === c.veredicto).length;
    const fechaB = [...b.values()][0]?.fecha;
    fs.writeFileSync(path.join(dir, 'REGRESION.html'), pagina('Regresión SC-01', `
<header><div><h1>EV-SC01-REGRESION · Las 45 pruebas de la Fase 7 antes y después del cambio</h1><span>Antes: ejecución del 29/10/2026 · después: ${esc(new Date(fechaB).toLocaleString('es-EC'))} con PayPal integrado · ${iguales}/${a.length} veredictos iguales</span></div></header>
<table><tr><th style="width:auto">Caso</th><th style="width:auto">Prueba</th><th style="width:auto">Antes</th><th style="width:auto">Después</th><th style="width:auto">Comparación</th></tr>${filasR}</table>
<footer>run_pruebas.mjs ejecutado de nuevo sobre el código con SC-01 · resultado en 01_resultados/resultados_regresion_SC01.json</footer>`, 1100));
    console.log(`Regresión: ${iguales}/${a.length} iguales`);
  }
}
