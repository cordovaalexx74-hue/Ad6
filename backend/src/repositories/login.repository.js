import { pool } from '../database/connection.js';

export const obtenerUsuarioPorCorreoRepository = async (correo) => {
  const resultado = await pool.query(
    'SELECT * FROM cliente WHERE correo = $1',
    [correo]
  );
  return resultado.rows[0];
};

export const obtenerPersonalPorCorreoRepository = async (correo) => {
  const resultado = await pool.query(
    'SELECT idusuario, nombre, correo, contraseña AS password_db, rol, idasociado FROM personal_interno WHERE correo = $1',
    [correo]
  );
  return resultado.rows[0];
};
