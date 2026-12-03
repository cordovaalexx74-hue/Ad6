import { pool } from '../../database/connection.js';

export const obtenerUsuariosRepo = async () => {
  const query = `SELECT * FROM vista_usuarios_sistema ORDER BY idusuario ASC;`;
  const result = await pool.query(query);
  return result.rows;
};

export const eliminarUsuarioRepo = async (idusuario) => {
  const query = 'DELETE FROM personal_interno WHERE idusuario = $1 RETURNING *;';
  const result = await pool.query(query, [idusuario]);
  return result.rows[0];
};
