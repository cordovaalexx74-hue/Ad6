// Elimina los datos de prueba de la auditoría y devuelve los cupos descontados por el trigger.
import { nuevoCliente, CUENTAS, RESERVAS_QA } from './_comun.mjs';

const db = nuevoCliente();
await db.connect();
await db.query('BEGIN');
try {
  const qrs = RESERVAS_QA.map((r) => r.qr);
  const reservas = await db.query(
    'SELECT idtour, SUM(cantidad_cupos)::int AS cupos FROM reserva WHERE codigo_qr = ANY($1) GROUP BY idtour',
    [qrs],
  );
  for (const r of reservas.rows) {
    await db.query('UPDATE tour SET cupos_disponibles = cupos_disponibles + $1 WHERE idtour = $2', [r.cupos, r.idtour]);
  }
  await db.query('DELETE FROM reserva WHERE codigo_qr = ANY($1)', [qrs]); // borra opiniones en cascada
  await db.query(
    "DELETE FROM suspension_tour WHERE idtour = 4 AND motivo = 'Suspensión QA para prueba de apelación'",
  );
  const correosCliente = Object.values(CUENTAS).filter((c) => c.tabla === 'cliente').map((c) => c.correo);
  await db.query('DELETE FROM cliente WHERE correo = ANY($1)', [correosCliente]);
  // También borra cualquier cuenta creada durante la prueba de escalada de privilegios.
  await db.query("DELETE FROM personal_interno WHERE correo LIKE 'qa.%@touristiq.test'");
  await db.query('COMMIT');
  console.log('Datos de prueba eliminados. Cupos devueltos:', reservas.rows);
} catch (e) {
  await db.query('ROLLBACK');
  console.error('No se pudo limpiar:', e.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
