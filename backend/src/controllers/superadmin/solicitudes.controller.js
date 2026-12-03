import bcrypt from 'bcrypt';
import {
  obtenerSolicitudesPendientesRepo,
  actualizarEstadoAgenciaRepo,
  crearCuentaAsociadoRepo,
  eliminarAgenciaRepo,
} from '../../repositories/superadmin/solicitudes.repository.js';
import { enviarCorreoCredenciales } from '../../services/email.service.js';

export const listarSolicitudes = async (req, res) => {
  try {
    const solicitudes = await obtenerSolicitudesPendientesRepo();
    return res.status(200).json(solicitudes);
  } catch (error) {
    console.error('Error al obtener solicitudes:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al listar solicitudes' });
  }
};

export const rechazarSolicitud = async (req, res) => {
  const { idasociado } = req.params;

  try {
    const agenciaEliminada = await eliminarAgenciaRepo(idasociado);

    if (!agenciaEliminada) {
      return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
    }

    return res.status(200).json({
      mensaje: 'Solicitud rechazada y eliminada correctamente',
      agencia: agenciaEliminada,
    });
  } catch (error) {
    console.error('DETALLE DEL ERROR AL RECHAZAR:', error);
    return res.status(500).json({ mensaje: 'Error interno al rechazar la solicitud' });
  }
};

export const aceptarSolicitud = async (req, res) => {
  const { idasociado } = req.params;

  try {
    const agenciaActualizada = await actualizarEstadoAgenciaRepo(idasociado, 'Aprobado');
    if (!agenciaActualizada) {
      return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
    }

    const passwordTemporal = Math.random().toString(36).slice(-8);
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(passwordTemporal, salt);

    const nuevoUsuario = await crearCuentaAsociadoRepo(
      agenciaActualizada.representante,
      agenciaActualizada.correo,
      passwordHash,
      agenciaActualizada.idasociado,
    );

    await enviarCorreoCredenciales(
      agenciaActualizada.correo,
      agenciaActualizada.representante,
      passwordTemporal,
    );

    return res.status(200).json({
      mensaje: 'Solicitud aprobada, cuenta creada y correo enviado exitosamente',
      agencia: agenciaActualizada,
      usuarioAsociado: nuevoUsuario,
    });
  } catch (error) {
    console.error('Error al aceptar solicitud:', error);
    return res
      .status(500)
      .json({ mensaje: 'Error interno al procesar la solicitud y enviar el correo' });
  }
};
