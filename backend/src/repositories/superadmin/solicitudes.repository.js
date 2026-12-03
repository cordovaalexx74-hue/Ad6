import { pool } from '../../database/connection.js';

export const obtenerSolicitudesPendientesRepo = async () => {
  const query = `SELECT * FROM vista_solicitudes_pendientes;`;
  const resultado = await pool.query(query);
  return resultado.rows;
};

export const actualizarEstadoAgenciaRepo = async (idAsociado, nuevoEstado) => {
  const query = `
    UPDATE agencia_turistica
    SET estado_verificacion = $1
    WHERE idasociado = $2
    RETURNING *;
  `;
  const resultado = await pool.query(query, [nuevoEstado, idAsociado]);
  return resultado.rows[0];
};

export const crearCuentaAsociadoRepo = async (nombre, correo, contraseñaHash, idAsociado) => {
  const query = `
    INSERT INTO personal_interno (nombre, correo, contraseña, metodo_registro, fecha_registro, rol, idasociado)
    VALUES ($1, $2, $3, 'sistema', NOW(), 'asociado', $4)
    RETURNING idusuario, nombre, correo, rol;
  `;
  const resultado = await pool.query(query, [nombre, correo, contraseñaHash, idAsociado]);
  return resultado.rows[0];
};

export const eliminarAgenciaRepo = async (idAsociado) => {
  const query = 'DELETE FROM agencia_turistica WHERE idasociado = $1 RETURNING *;';
  const resultado = await pool.query(query, [idAsociado]);
  return resultado.rows[0];
};
