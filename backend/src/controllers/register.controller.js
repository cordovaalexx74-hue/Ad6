import bcrypt from 'bcrypt';
import {
  registrarClienteRepository,
  registrarPersonalRepository,
  registrarAgenciaRepository,
  actualizarClienteRepository
} from '../repositories/register.repository.js';

export const registrarClienteController = async (req, res) => {
  try {
    const { contrasena, ...restoDatos } = req.body;
    const saltRounds = 10;
    const contrasenaEncriptada = await bcrypt.hash(contrasena, saltRounds);
    const nuevoUsuario = await registrarClienteRepository({
      ...restoDatos,
      contrasena: contrasenaEncriptada,
    });
    res.status(201).json({
      ok: true,
      mensaje: '¡Cliente registrado con éxito!',
      usuario: nuevoUsuario,
    });
  } catch (error) {
    console.error('Error al registrar cliente:', error);
    if (error.code === '23505') {
      return res.status(400).json({ ok: false, mensaje: 'El correo electrónico ya está registrado.' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
  }
};

export const registrarPersonalController = async (req, res) => {
  try {
    const { contrasena, ...restoDatos } = req.body;
    const saltRounds = 10;
    const contrasenaEncriptada = await bcrypt.hash(contrasena, saltRounds);
    const idasociadoDelJefe = (req.usuario && req.usuario.idasociado) || req.body.idasociado;

    const nuevoPersonal = await registrarPersonalRepository(
      { ...restoDatos, contrasena: contrasenaEncriptada },
      idasociadoDelJefe
    );
    res.status(201).json({
      ok: true,
      mensaje: '¡Personal interno registrado con éxito!',
      usuario: nuevoPersonal,
    });
  } catch (error) {
    console.error('Error al registrar personal:', error);
    if (error.code === '23505') {
      return res.status(400).json({ ok: false, mensaje: 'El correo electrónico ya está registrado.' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
  }
};

export const registrarAgenciaController = async (req, res) => {
  try {
    const { nombreempresa, representante, ruc, correo } = req.body;
    if (!nombreempresa || !representante || !ruc || !correo) {
      return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios' });
    }
    const nuevaAgencia = await registrarAgenciaRepository(req.body);
    res.status(201).json({
      ok: true,
      mensaje: '¡Solicitud de agencia enviada con éxito!',
      agencia: nuevaAgencia,
    });
  } catch (error) {
    console.error('Error al registrar agencia:', error);
    if (error.code === '23505') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El RUC, la empresa o el correo ya se encuentran registrados.',
      });
    }
    res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' });
  }
};

export const actualizarPerfilClienteController = async (req, res) => {
  try {
    const { idcliente } = req.params;
    const { contrasena, ...restoDatos } = req.body;
    let datosAActualizar = { ...restoDatos };

    if (contrasena && contrasena.trim() !== '') {
      const saltRounds = 10;
      datosAActualizar.contrasena = await bcrypt.hash(contrasena, saltRounds);
    }

    const clienteActualizado = await actualizarClienteRepository(idcliente, datosAActualizar);

    if (!clienteActualizado) {
      return res.status(404).json({ ok: false, mensaje: 'Cliente no encontrado.' });
    }

    res.json({
      ok: true,
      mensaje: '¡Perfil actualizado con éxito!',
      usuario: clienteActualizado,
    });
  } catch (error) {
    console.error('Error al actualizar cliente:', error);
    if (error.code === '23505') {
      return res.status(400).json({ ok: false, mensaje: 'El correo ya está en uso por otro usuario.' });
    }
    res.status(500).json({ ok: false, mensaje: 'Error interno del servidor.' });
  }
};
