// Genera una página HTML por caso (para capturarla como evidencia) y un índice general.
// Entrada: 01_resultados/resultados.json y carga.json. Salida: 01_resultados/html/
import fs from 'fs';
import path from 'path';
import { RESULTADOS } from './_comun.mjs';

const dir = path.join(RESULTADOS, 'html');
fs.mkdirSync(dir, { recursive: true });
const casos = JSON.parse(fs.readFileSync(path.join(RESULTADOS, 'resultados.json'), 'utf8'));
const carga = JSON.parse(fs.readFileSync(path.join(RESULTADOS, 'carga.json'), 'utf8'));
const esc = (s) =>
  String(s ?? '')
    .replace(/("contrasena": )"[^"]*"/g, '$1"********"')
    .replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const estilo = `<style>
body{font-family:Segoe UI,Arial,sans-serif;margin:0;background:#f4f6f8;color:#1d2433}
.hoja{max-width:980px;margin:18px auto;background:#fff;border:1px solid #d9dee5;border-radius:8px;overflow:hidden}
header{padding:14px 20px;background:#1f3a5f;color:#fff;display:flex;justify-content:space-between;align-items:center}
header h1{font-size:19px;margin:0} header span{font-size:12px;opacity:.85}
.v{padding:4px 12px;border-radius:14px;font-weight:700;font-size:13px}
.ok{background:#d8f3e0;color:#146c2e}.nok{background:#fde2e1;color:#a4161a}
table{border-collapse:collapse;width:100%;font-size:13px} td,th{border-bottom:1px solid #e6e9ee;padding:7px 12px;text-align:left;vertical-align:top}
th{width:170px;background:#f7f9fb;color:#4a5568;font-weight:600}
pre{margin:0;background:#0f1724;color:#d6e2f0;padding:10px 12px;border-radius:6px;font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:330px;overflow:hidden}
footer{font-size:11px;color:#6b7280;padding:8px 20px;border-top:1px solid #e6e9ee}
</style>`;

for (const c of casos) {
  const ok = c.veredicto === 'Conforme';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(c.id)}</title>${estilo}</head><body><div class="hoja">
<header><div><h1>EV-F7-${esc(c.id)} · ${esc(c.titulo)}</h1><span>TuristiQ · Auditoría de calidad · ejecución ${esc(new Date(c.fecha).toLocaleString('es-EC'))}</span></div>
<span class="v ${ok ? 'ok' : 'nok'}">${esc(c.veredicto)}</span></header>
<table>
<tr><th>Requisito</th><td>${esc(c.req)}</td></tr>
<tr><th>Nivel · técnica</th><td>${esc(c.nivel)} · ${esc(c.tecnica)}</td></tr>
<tr><th>Petición</th><td><pre>${esc(c.peticion.metodo)} ${esc(c.peticion.url)}
Authorization: ${esc(c.peticion.autorizacion ?? '—')}${c.peticion.headers && Object.keys(c.peticion.headers).length ? '\n' + esc(JSON.stringify(c.peticion.headers)) : ''}${c.peticion.body !== undefined ? '\n\n' + esc(typeof c.peticion.body === 'string' ? c.peticion.body : JSON.stringify(c.peticion.body, null, 2)) : ''}</pre></td></tr>
<tr><th>Resultado esperado</th><td>${esc(c.esperado)}</td></tr>
<tr><th>Resultado obtenido</th><td><b>${esc(c.obtenido)}</b>${c.respuesta.tiempo_ms !== undefined ? ` · ${c.respuesta.tiempo_ms} ms` : ''}</td></tr>
<tr><th>Respuesta</th><td><pre>${esc(c.respuesta.cuerpo)}</pre></td></tr>
${c.respuesta.cabeceras ? `<tr><th>Cabeceras relevantes</th><td><pre>${esc(Object.entries(c.respuesta.cabeceras).map(([k, v]) => `${k}: ${v ?? '(ausente)'}`).join('\n'))}</pre></td></tr>` : ''}
<tr><th>Defecto vinculado</th><td>${esc(c.defecto)}</td></tr>
${c.nota ? `<tr><th>Nota</th><td>${esc(c.nota)}</td></tr>` : ''}
</table><footer>Generado por 00_scripts/run_pruebas.mjs · datos de prueba de fixtures_crear.mjs · resultado completo en 01_resultados/resultados.json</footer></div></body></html>`;
  fs.writeFileSync(path.join(dir, `${c.id}.html`), html);
}

const filas = carga.escenarios.map((e) => `<tr><td>${e.usuarios_concurrentes}</td><td>${esc(e.operacion)}</td><td>${e.peticiones}</td><td>${e.p50_ms}</td><td><b>${e.p95_ms}</b></td><td>${e.max_ms}</td><td>${e.tasa_error_pct} %</td><td>${e.peticiones_por_segundo}</td><td>${esc(e.criterio)}</td><td><span class="v ${e.veredicto === 'Conforme' ? 'ok' : 'nok'}">${e.veredicto}</span></td></tr>`).join('');
fs.writeFileSync(path.join(dir, 'CARGA.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Carga</title>${estilo}
<style>.hoja{max-width:1200px} th{width:auto}</style></head><body><div class="hoja">
<header><div><h1>EV-F7-CARGA · Rendimiento con carga nominal (10) y del cambio (50 = ×5)</h1><span>RNF-02 · ${esc(carga.entorno)} · ${esc(new Date(carga.fecha).toLocaleString('es-EC'))}</span></div></header>
<table><tr><th>Usuarios</th><th>Operación</th><th>Peticiones</th><th>p50 ms</th><th>p95 ms</th><th>Máx ms</th><th>Errores</th><th>req/s</th><th>Criterio</th><th>Veredicto</th></tr>${filas}</table>
<footer>Generado por 00_scripts/carga.mjs · datos en 01_resultados/carga.json</footer></div></body></html>`);

const indice = casos.map((c) => `<tr><td><a href="${c.id}.html">${esc(c.id)}</a></td><td>${esc(c.req)}</td><td>${esc(c.titulo)}</td><td>${esc(c.esperado)}</td><td>${esc(c.obtenido)}</td><td><span class="v ${c.veredicto === 'Conforme' ? 'ok' : 'nok'}">${esc(c.veredicto)}</span></td><td>${esc(c.defecto)}</td></tr>`).join('');
const nc = casos.filter((c) => c.veredicto !== 'Conforme').length;
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Resumen</title>${estilo}
<style>.hoja{max-width:1250px} th{width:auto}</style></head><body><div class="hoja">
<header><div><h1>EV-F7-RESUMEN · Ejecución de la muestra de pruebas</h1><span>${casos.length} casos · ${casos.length - nc} conformes · ${nc} no conformes</span></div></header>
<table><tr><th>Caso</th><th>REQ</th><th>Prueba</th><th>Esperado</th><th>Obtenido</th><th>Veredicto</th><th>Defecto</th></tr>${indice}</table></div></body></html>`);
console.log(`${casos.length} páginas + CARGA.html + index.html en ${dir}`);
