import { pool } from '../../database/connection.js';

export const obtenerTourParaPagoRepo = async (idtour) => {
  const query = 'SELECT idtour, nombre, precio, cupos_disponibles, estado FROM tour WHERE idtour = $1';
  const result = await pool.query(query, [idtour]);
  return result.rows[0];
};

// SC-02 / DEF-02: la reserva y la referencia de la sesión de Stripe se guardan en una
// sola transacción. referencia_pago es única (SC-01), así que una misma sesión nunca
// produce dos reservas ni descuenta los cupos dos veces.
export const registrarReservaPagadaRepo = async (idcliente, idtour, cantidadCupos, totalPago, codigoQr, sessionId) => {
  const cli = await pool.connect();
  try {
    await cli.query('BEGIN');
    const previa = await cli.query(
      'SELECT idreserva, codigo_qr FROM public.reserva WHERE referencia_pago = $1',
      [sessionId],
    );
    if (previa.rows[0]) {
      await cli.query('ROLLBACK');
      return { nueva: false, codigo_qr: previa.rows[0].codigo_qr };
    }
    await cli.query('CALL sp_registrar_reserva($1, $2, $3, $4, $5)', [
      idcliente,
      idtour,
      cantidadCupos,
      totalPago,
      codigoQr,
    ]);
    await cli.query(
      "UPDATE public.reserva SET pasarela = 'stripe', referencia_pago = $1 WHERE codigo_qr = $2",
      [sessionId, codigoQr],
    );
    await cli.query('COMMIT');
    return { nueva: true, codigo_qr: codigoQr };
  } catch (error) {
    await cli.query('ROLLBACK');
    // 23505: otra petición registró la misma sesión al mismo tiempo
    if (error.code === '23505') {
      const r = await pool.query('SELECT codigo_qr FROM public.reserva WHERE referencia_pago = $1', [sessionId]);
      if (r.rows[0]) return { nueva: false, codigo_qr: r.rows[0].codigo_qr };
    }
    throw error;
  } finally {
    cli.release();
  }
};

export const calcularTotalTourRepo = async (idtour, cantidadCupos) => {
  const query = 'SELECT fn_calcular_total_tour($1, $2) AS total';
  const resultado = await pool.query(query, [idtour, cantidadCupos]);
  return parseFloat(resultado.rows[0].total);
};
