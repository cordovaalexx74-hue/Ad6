import { pool } from '../database/connection.js';

export const registrarClienteRepository = async (datos) => {
  const { nombre, apellido, correo, contrasena } = datos;

  const query = `
    INSERT INTO cliente (nombre, apellido, correo, contrasena, fecha_registro)
    VALUES ($1, $2, $3, $4, NOW())
    RETURNING idcliente, nombre, correo;
  `;

  const values = [nombre, apellido, correo, contrasena];
  const resultado = await pool.query(query, values);
  return resultado.rows[0];
};

export const registrarPersonalRepository = async (datos, idasociado) => {
  const { nombre, correo, contrasena, metodo_registro, fecha_nacimiento, rol } = datos;

  const query = `
    INSERT INTO personal_interno (nombre, correo, contraseña, metodo_registro, fecha_nacimiento, fecha_registro, rol, idasociado)
    VALUES ($1, $2, $3, $4, $5, NOW(), $6, $7)
    RETURNING idusuario, nombre, correo, rol, idasociado;
  `;

  const values = [
    nombre,
    correo,
    contrasena,
    metodo_registro || 'sistema',
    fecha_nacimiento,
    rol,
    idasociado || null
  ];

  const resultado = await pool.query(query, values);
  return resultado.rows[0];
};

export const registrarAgenciaRepository = async (datosAgencia) => {
  const { nombreempresa, representante, ruc, correo } = datosAgencia;

  const query = `
    INSERT INTO agencia_turistica (nombreempresa, representante, ruc, correo, estado_verificacion, fecha_registro)
    VALUES ($1, $2, $3, $4, 'pendiente', CURRENT_DATE) -- <-- 2. Añadido el parámetro $4 para el correo
    RETURNING *;
  `;

  const values = [nombreempresa, representante, ruc, correo];
  const resultado = await pool.query(query, values);
  return resultado.rows[0];
};
export const actualizarClienteRepository = async (idcliente, datos) => {
  const { nombre, apellido, correo, telefono, contrasena } = datos;

  if (contrasena) {
    const query = `
      UPDATE cliente
      SET nombre = $1, apellido = $2, correo = $3, telefono = $4, contrasena = $5
      WHERE idcliente = $6
      RETURNING idcliente, nombre, apellido, correo, telefono;
    `;
    const values = [nombre, apellido, correo, telefono || null, contrasena, idcliente];
    const resultado = await pool.query(query, values);
    return resultado.rows[0];
  } else {
    const query = `
      UPDATE cliente
      SET nombre = $1, apellido = $2, correo = $3, telefono = $4
      WHERE idcliente = $5
      RETURNING idcliente, nombre, apellido, correo, telefono;
    `;
    const values = [nombre, apellido, correo, telefono || null, idcliente];
    const resultado = await pool.query(query, values);
    return resultado.rows[0];
  }
};
