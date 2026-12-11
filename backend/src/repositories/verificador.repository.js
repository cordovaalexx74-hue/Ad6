import { pool } from '../database/connection.js';

export const obtenerToursPorAgenciaRepo = async (id) => {
  const resultado = await pool.query(
    `SELECT idtour, nombre, cupos_totales, cupos_disponibles, fecha_inicio, fecha_retorno,
            nombreempresa AS nombre_agencia
     FROM vista_tours_completo
     WHERE idasociado = fn_resolver_agencia_verificador($1)`,
    [id],
  );
  return resultado.rows;
};

export const obtenerPasajerosPorTourRepo = async (idtour) => {
  const resultado = await pool.query(
    `SELECT idreserva, nombre_pasajero, correo, cantidad_cupos, estado
     FROM vista_pasajeros_reserva
     WHERE idtour = $1`,
    [idtour],
  );
  return resultado.rows;
};

export const registrarAsistenciaRepo = async (idreserva) => {
  await pool.query(
    "UPDATE reserva SET estado = 'Asistió' WHERE idreserva = $1",
    [idreserva]
  );
};

export const obtenerReservaPorQrRepo = async (codigo_qr) => {
  const resultado = await pool.query(
    'SELECT * FROM reserva WHERE codigo_qr = $1',
    [codigo_qr]
  );
  return resultado.rows[0];
};

export const registrarAsistenciaPorQrRepo = async (idreserva) => {
  await pool.query(
    "UPDATE reserva SET estado = 'Asistió' WHERE idreserva = $1",
    [idreserva]
  );
};

export const obtenerReservaPorIdRepo = async (idreserva) => {
  const resultado = await pool.query(
    'SELECT idreserva, estado FROM reserva WHERE idreserva = $1',
    [idreserva]
  );
  return resultado.rows[0];
};
