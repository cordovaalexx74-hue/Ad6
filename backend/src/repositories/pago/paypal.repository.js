import { pool } from '../../database/connection.js';

export const guardarOrdenPaypalRepo = async ({ idorden, idcliente, idtour, cantidad_cupos, total, moneda }) => {
  await pool.query(
    `INSERT INTO public.pago_paypal (idorden, idcliente, idtour, cantidad_cupos, total, moneda)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [idorden, idcliente, idtour, cantidad_cupos, total, moneda],
  );
};

export const obtenerOrdenPaypalRepo = async (idorden) => {
  const r = await pool.query('SELECT * FROM public.pago_paypal WHERE idorden = $1', [idorden]);
  return r.rows[0];
};

// Toma la orden de forma atómica: solo una petición puede pasar de CREADA a PROCESANDO (RIE-11).
export const tomarOrdenPaypalRepo = async (idorden) => {
  const r = await pool.query(
    `UPDATE public.pago_paypal SET estado = 'PROCESANDO', actualizado_en = NOW()
     WHERE idorden = $1 AND estado = 'CREADA' RETURNING *`,
    [idorden],
  );
  return r.rows[0];
};

export const liberarOrdenPaypalRepo = async (idorden, detalle) => {
  await pool.query(
    `UPDATE public.pago_paypal SET estado = 'CREADA', detalle = $2, actualizado_en = NOW()
     WHERE idorden = $1 AND estado = 'PROCESANDO'`,
    [idorden, detalle],
  );
};

export const marcarReembolsadaRepo = async (idorden, idcaptura, detalle) => {
  await pool.query(
    `UPDATE public.pago_paypal SET estado = 'REEMBOLSADA', idcaptura = $2, detalle = $3, actualizado_en = NOW()
     WHERE idorden = $1`,
    [idorden, idcaptura, detalle],
  );
};

// Registra la reserva en una transacción con el tour bloqueado: si ya no hay cupos,
// no se inserta nada y el controlador reembolsa (RF-20, sin cupos negativos).
export const registrarReservaPaypalRepo = async (orden, idcaptura, codigoQr) => {
  const cli = await pool.connect();
  try {
    await cli.query('BEGIN');
    const t = await cli.query(
      'SELECT cupos_disponibles FROM public.tour WHERE idtour = $1 FOR UPDATE',
      [orden.idtour],
    );
    if (!t.rows[0] || t.rows[0].cupos_disponibles < orden.cantidad_cupos) {
      await cli.query('ROLLBACK');
      return { ok: false, cupos: t.rows[0]?.cupos_disponibles ?? 0 };
    }
    const ins = await cli.query(
      `INSERT INTO public.reserva
         (idcliente, idtour, cantidad_cupos, total_pago, estado, codigo_qr, fecha_reserva, pasarela, referencia_pago)
       VALUES ($1, $2, $3, $4, 'Pagado', $5, NOW(), 'paypal', $6)
       RETURNING idreserva`,
      [orden.idcliente, orden.idtour, orden.cantidad_cupos, orden.total, codigoQr, orden.idorden],
    );
    const idreserva = ins.rows[0].idreserva;
    await cli.query(
      `UPDATE public.pago_paypal SET estado = 'CAPTURADA', idcaptura = $2, idreserva = $3,
         codigo_qr = $4, actualizado_en = NOW() WHERE idorden = $1`,
      [orden.idorden, idcaptura, idreserva, codigoQr],
    );
    await cli.query('COMMIT');
    return { ok: true, idreserva };
  } catch (e) {
    await cli.query('ROLLBACK');
    throw e;
  } finally {
    cli.release();
  }
};

export const ordenesPendientesRepo = async (idcliente = null) => {
  const r = await pool.query(
    `SELECT * FROM public.pago_paypal
     WHERE estado = 'CREADA' AND ($1::int IS NULL OR idcliente = $1)
     ORDER BY creado_en`,
    [idcliente],
  );
  return r.rows;
};
