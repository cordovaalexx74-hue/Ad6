// Guarda el estado de la base después de las pruebas NP (órdenes PayPal y reservas QA con su pasarela).
import fs from 'fs';
import path from 'path';
import { RESULTADOS, nuevoCliente } from './_comun.mjs';
const e = JSON.parse(fs.readFileSync(path.join(RESULTADOS, 'np_estado.json'), 'utf8'));
const db0 = nuevoCliente(); await db0.connect();
const tours = (await db0.query("SELECT idtour FROM tour WHERE nombre LIKE 'QA SC-01%'")).rows.map((r) => r.idtour);
await db0.end();
const db = nuevoCliente(); await db.connect();
const q = async (s, p) => (await db.query(s, p)).rows;
const foto = {
  fecha: new Date().toISOString(),
  esquema_reserva: await q("SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_name='reserva' AND column_name IN ('pasarela','referencia_pago')"),
  restricciones: await q("SELECT conname, pg_get_constraintdef(oid) AS definicion FROM pg_constraint WHERE conname IN ('reserva_pasarela_check','reserva_referencia_pago_key')"),
  pago_paypal: await q('SELECT idorden, idcliente, idtour, cantidad_cupos, total, estado, idreserva, codigo_qr, detalle FROM pago_paypal WHERE idtour = ANY($1) ORDER BY creado_en', [tours]),
  reservas: await q('SELECT r.idreserva, t.nombre AS tour, r.idcliente, r.cantidad_cupos, r.total_pago, r.estado, r.codigo_qr, r.pasarela, r.referencia_pago FROM reserva r JOIN tour t USING(idtour) WHERE r.idtour = ANY($1) ORDER BY r.idreserva', [tours]),
  cupos: await q('SELECT idtour, nombre, cupos_totales, cupos_disponibles FROM tour WHERE idtour = ANY($1) ORDER BY idtour', [tours]),
  reservas_previas_por_pasarela: await q("SELECT pasarela, count(*)::int AS reservas FROM reserva WHERE NOT (idtour = ANY($1)) GROUP BY pasarela", [tours]),
};
await db.end();
fs.writeFileSync(path.join(RESULTADOS, 'np_foto_bd.json'), JSON.stringify(foto, null, 2));
console.log('pago_paypal:', foto.pago_paypal.length, '· reservas QA:', foto.reservas.length, '· cupos:', JSON.stringify(foto.cupos.map((c) => [c.idtour, c.cupos_disponibles])));
