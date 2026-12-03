import { pool } from '../../database/connection.js';

export const obtenerTourParaPagoRepo = async (idtour) => {
  const query = 'SELECT idtour, nombre, precio, cupos_disponibles, estado FROM tour WHERE idtour = $1';
  const result = await pool.query(query, [idtour]);
  return result.rows[0];
};

export const registrarReservaPagadaRepo = async (idcliente, idtour, cantidadCupos, totalPago, codigoQr) => {
  await pool.query('CALL sp_registrar_reserva($1, $2, $3, $4, $5)', [
    idcliente,
    idtour,
    cantidadCupos,
    totalPago,
    codigoQr,
  ]);
};

export const calcularTotalTourRepo = async (idtour, cantidadCupos) => {
  const query = 'SELECT fn_calcular_total_tour($1, $2) AS total';
  const resultado = await pool.query(query, [idtour, cantidadCupos]);
  return parseFloat(resultado.rows[0].total);
};
