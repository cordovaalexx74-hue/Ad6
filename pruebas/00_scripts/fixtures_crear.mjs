// Crea los datos de prueba de la auditoría (cuentas QA, reservas, reseña y suspensión).
// Uso: node fixtures_crear.mjs     (deshacer con: node fixtures_limpiar.mjs)
import { nuevoCliente, bcrypt, CLAVE_QA, CUENTAS, RESERVAS_QA } from './_comun.mjs';

const db = nuevoCliente();
await db.connect();
await db.query('BEGIN');
try {
  const hash = await bcrypt.hash(CLAVE_QA, 10);
  const ids = {};
  for (const [clave, c] of Object.entries(CUENTAS)) {
    if (c.tabla === 'cliente') {
      const r = await db.query(
        `INSERT INTO cliente (nombre, apellido, correo, contrasena, telefono)
         VALUES ($1,$2,$3,$4,'0999999999') RETURNING idcliente AS id`,
        [c.nombre, c.apellido, c.correo, hash],
      );
      ids[clave] = r.rows[0].id;
    } else {
      const r = await db.query(
        `INSERT INTO personal_interno (nombre, correo, "contraseña", metodo_registro, rol, idasociado)
         VALUES ($1,$2,$3,'qa-auditoria',$4,$5) RETURNING idusuario AS id`,
        [c.nombre, c.correo, hash, c.rol, c.idasociado],
      );
      ids[clave] = r.rows[0].id;
    }
  }
  // Las reservas se insertan directamente (sin Stripe); el trigger descuenta 1 cupo de cada tour.
  for (const r of RESERVAS_QA) {
    const res = await db.query(
      `INSERT INTO reserva (idtour, cantidad_cupos, total_pago, estado, codigo_qr, idcliente)
       SELECT $1::int, $2::int, ROUND(precio * $2::int * 1.15, 2), $3, $4, $5 FROM tour WHERE idtour = $1::int
       RETURNING idreserva`,
      [r.idtour, r.cupos, r.estado, r.qr, ids[r.cliente]],
    );
    ids[r.qr] = res.rows[0].idreserva;
  }
  const op = await db.query(
    `INSERT INTO opinion (idreserva, calificacion, comentario)
     VALUES ($1, 5, 'Reseña QA del cliente A') RETURNING idopinion`,
    [ids['QR-QA0000000001']],
  );
  ids.opinionA = op.rows[0].idopinion;
  const su = await db.query(
    `INSERT INTO suspension_tour (idtour, motivo) VALUES (4, 'Suspensión QA para prueba de apelación')
     RETURNING idsuspension`,
  );
  ids.suspensionTour4 = su.rows[0].idsuspension;
  await db.query('COMMIT');
  console.log(JSON.stringify(ids, null, 2));
} catch (e) {
  await db.query('ROLLBACK');
  console.error('No se crearon los datos:', e.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
