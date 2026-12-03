import {
  obtenerTodosLosToursRepo,
  suspenderTourRepo,
  habilitarTourRepo,
  obtenerDatosParaCorreoRepo,
  obtenerApelacionesRepo,
} from '../../repositories/superadmin/tours.repository.js';
import { enviarCorreoSuspensionTour, enviarCorreoHabilitacionTour } from '../../services/email.service.js';

export const listarTodosLosToursController = async (req, res) => {
  try {
    const tours = await obtenerTodosLosToursRepo();
    res.status(200).json(tours);
  } catch (error) {
    console.error('Error al listar tours (superadmin):', error);
    res.status(500).json({ ok: false, mensaje: 'Error al listar los tours' });
  }
};

export const suspenderTourController = async (req, res) => {
  try {
    const { idtour } = req.params;
    const { motivo } = req.body;

    if (!motivo || !motivo.trim()) {
      return res.status(400).json({ ok: false, mensaje: 'El motivo de suspensión es obligatorio' });
    }

    await suspenderTourRepo(idtour, motivo);

    const datos = await obtenerDatosParaCorreoRepo(idtour);
    if (datos && datos.correo_agencia) {
      try {
        await enviarCorreoSuspensionTour(
          datos.correo_agencia,
          datos.nombreempresa,
          datos.nombre_tour,
          motivo,
        );
      } catch (mailError) {
        console.error('El tour se suspendió pero el correo falló:', mailError);
      }
    }

    return res.status(200).json({ ok: true, mensaje: 'Tour suspendido correctamente' });
  } catch (error) {
    console.error('Error al suspender el tour:', error);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, mensaje: 'Error al suspender el tour' });
    }
  }
};

export const listarApelacionesController = async (req, res) => {
  try {
    const apelaciones = await obtenerApelacionesRepo();
    res.status(200).json(apelaciones);
  } catch (error) {
    console.error('Error al listar apelaciones:', error);
    res.status(500).json({ ok: false, mensaje: 'Error al listar las apelaciones' });
  }
};

export const habilitarTourController = async (req, res) => {
  try {
    const { idtour } = req.params;

    const datos = await obtenerDatosParaCorreoRepo(idtour);

    await habilitarTourRepo(idtour);

    if (datos && datos.correo_agencia) {
      try {
        await enviarCorreoHabilitacionTour(datos.correo_agencia, datos.nombreempresa, datos.nombre_tour);
      } catch (mailError) {
        console.error('El tour se habilitó pero el correo falló:', mailError);
      }
    }

    return res.status(200).json({ ok: true, mensaje: 'Tour habilitado correctamente' });
  } catch (error) {
    console.error('Error al habilitar el tour:', error);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, mensaje: 'Error al habilitar el tour' });
    }
  }
};
