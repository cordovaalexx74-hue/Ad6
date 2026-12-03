import { pool } from '../database/connection.js';

export const registrarAgenciaRepository = async (datosAgencia) => {
  const { nombreempresa, representante, ruc, correo } = datosAgencia;
  const query = `
    INSERT INTO agencia_turistica (nombreempresa, representante, ruc, correo, estado_verificacion, fecha_registro)
    VALUES ($1, $2, $3, $4, 'pendiente', CURRENT_DATE)
    RETURNING *;
  `;
  const values = [nombreempresa, representante, ruc, correo];
  const resultado = await pool.query(query, values);
  return resultado.rows[0];
};
