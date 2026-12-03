import jwt from 'jsonwebtoken';
import { iniciarSesionService } from '../services/login.service.js';

export const iniciarSesionController = async (req, res) => {
  try {
    const { correo, contrasena } = req.body;

    const datosUsuario = await iniciarSesionService(correo, contrasena);

    const token = jwt.sign(
      {
        id: datosUsuario.idUsuarioReal,
        correo: datosUsuario.correo,
        nombre: datosUsuario.nombre,
        rol: datosUsuario.rol,
        idasociado: datosUsuario.idasociado,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '2h' }
    );

    return res.status(200).json({
      ok: true,
      token,
      rol: datosUsuario.rol,
      idasociado: datosUsuario.idasociado,
      idcliente: datosUsuario.idcliente,
      usuario: {
        id: datosUsuario.idUsuarioReal,
        correo: datosUsuario.correo,
        nombre: datosUsuario.nombre,
        apellido: datosUsuario.apellido,
        telefono: datosUsuario.telefono,
      }
    });

  } catch (error) {
    const status = error.status || 500;
    const mensaje = status === 500 ? 'Error interno en el servidor' : error.message;
    if (status === 500) console.error('Error en el login:', error);
    return res.status(status).json({ ok: false, mensaje });
  }
};
