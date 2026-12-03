// Prueba de carga para RNF-02 (rendimiento) y para el cambio inesperado (cinco veces la carga).
// Carga nominal: 10 usuarios concurrentes. Carga del cambio: 50 usuarios concurrentes (×5).
// Criterio: p95 ≤ 2 s con carga nominal; p95 ≤ 3 s y errores ≤ 1 % con ×5.
import fs from 'fs';
import path from 'path';
import { API, CLAVE_QA, CUENTAS, RESULTADOS } from './_comun.mjs';

const POR_ESCENARIO = 300;
const operaciones = {
  'GET /api/tours (catálogo)': () => fetch(`${API}/tours`),
  'GET /api/tours/4 (detalle)': () => fetch(`${API}/tours/4`),
  'POST /api/login (bcrypt)': () =>
    fetch(`${API}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: CUENTAS.clienteA.correo, contrasena: CLAVE_QA }) }),
};

const percentil = (arr, p) => arr[Math.min(arr.length - 1, Math.ceil((p / 100) * arr.length) - 1)];

async function escenario(nombre, op, concurrencia) {
  const tiempos = [];
  let errores = 0;
  const tipos = {};
  let siguiente = 0;
  const t0 = performance.now();
  const trabajador = async () => {
    while (siguiente < POR_ESCENARIO) {
      siguiente++;
      const t = performance.now();
      try {
        const r = await op();
        await r.arrayBuffer();
        if (r.status >= 400) { errores++; tipos[`HTTP ${r.status}`] = (tipos[`HTTP ${r.status}`] || 0) + 1; }
      } catch (e) {
        errores++;
        const k = e.cause?.code || e.message;
        tipos[k] = (tipos[k] || 0) + 1;
      }
      tiempos.push(performance.now() - t);
    }
  };
  await Promise.all(Array.from({ length: concurrencia }, trabajador));
  const total = (performance.now() - t0) / 1000;
  tiempos.sort((a, b) => a - b);
  const r = {
    operacion: nombre, usuarios_concurrentes: concurrencia, peticiones: tiempos.length,
    p50_ms: Math.round(percentil(tiempos, 50)), p95_ms: Math.round(percentil(tiempos, 95)),
    max_ms: Math.round(tiempos.at(-1)), errores, tipos_de_error: tipos, tasa_error_pct: +((errores / tiempos.length) * 100).toFixed(2),
    peticiones_por_segundo: +(tiempos.length / total).toFixed(1),
  };
  const umbral = concurrencia > 10 ? 3000 : 2000;
  r.criterio = `p95 ≤ ${umbral} ms y errores ≤ 1 %`;
  r.veredicto = r.p95_ms <= umbral && r.tasa_error_pct <= 1 ? 'Conforme' : 'No conforme';
  console.log(`${String(concurrencia).padStart(3)} usuarios · ${nombre.padEnd(28)} p50=${r.p50_ms}ms p95=${r.p95_ms}ms err=${r.tasa_error_pct}% ${r.peticiones_por_segundo} req/s → ${r.veredicto} ${errores ? JSON.stringify(tipos) : ''}`);
  return r;
}

const salida = { fecha: new Date().toISOString(), entorno: 'Local: Node.js + Express 5 + PostgreSQL, un solo equipo', escenarios: [] };
for (const c of [10, 50]) {
  for (const [n, op] of Object.entries(operaciones)) salida.escenarios.push(await escenario(n, op, c));
}
fs.writeFileSync(path.join(RESULTADOS, 'carga.json'), JSON.stringify(salida, null, 2));
