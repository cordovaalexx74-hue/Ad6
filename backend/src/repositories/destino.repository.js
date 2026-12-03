import { pool } from '../database/connection.js';

export const obtenerDestinosRepository = async () => {
  const resultado = await pool.query('SELECT * FROM destino');
  return resultado.rows;
};
