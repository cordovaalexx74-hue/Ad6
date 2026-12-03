import bcrypt from 'bcrypt';
import {
  obtenerUsuarioPorCorreoRepository,
  obtenerPersonalPorCorreoRepository,
} from '../repositories/login.repository.js';

export const iniciarSesionService = async (correo, contrasena) => {
  if (!correo || !contrasena) {
    const error = new Error('Faltan datos obligatorios');
    error.status = 400;
    throw error;
  }

  let usuario = await obtenerUsuarioPorCorreoRepository(correo);
  let rol = 'cliente';

  if (!usuario) {
    usuario = await obtenerPersonalPorCorreoRepository(correo);

    if (!usuario) {
      const error = new Error('Credenciales incorrectas');
      error.status = 401;
      throw error;
    }

    rol = usuario.rol || 'personal';
  }

  const passwordReal = usuario.password_db || usuario.contraseña || usuario.contrasena;
  const esPasswordValida = await bcrypt.compare(contrasena, passwordReal);

  if (!esPasswordValida) {
    const error = new Error('Contraseña incorrecta');
    error.status = 401;
    throw error;
  }

  const idUsuarioReal = rol === 'cliente' ? usuario.idcliente : usuario.idusuario;

  return {
    idUsuarioReal,
    rol,
    correo: usuario.correo,
    nombre: usuario.nombre,
    idasociado: usuario.idasociado ?? null,
    idcliente: rol === 'cliente' ? usuario.idcliente : null,
    apellido: rol === 'cliente' ? (usuario.apellido || '') : '',
    telefono: rol === 'cliente' ? (usuario.telefono || '') : '',
  };
};
