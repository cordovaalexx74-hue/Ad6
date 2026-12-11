import {
  obtenerToursPorAgenciaRepo,
  obtenerPasajerosPorTourRepo,
  registrarAsistenciaRepo,
  obtenerReservaPorQrRepo,
  registrarAsistenciaPorQrRepo,
  obtenerReservaPorIdRepo,
} from '../repositories/verificador.repository.js';

// Solo una reserva pagada puede registrar asistencia (DEF-06).
const ESTADO_PAGADO = 'Pagado';
const ESTADO_ASISTIO = 'Asistió';

export const obtenerToursPorAgencia = async (req, res) => {
  try {
    const { idasociado } = req.params;
    const tours = await obtenerToursPorAgenciaRepo(idasociado);
    res.json(tours);
  } catch (error) {
    console.error('Error al obtener tours:', error);
    res.status(500).json({ error: error.message });
  }
};

export const obtenerPasajerosPorTour = async (req, res) => {
  try {
    const { idtour } = req.params;
    const pasajeros = await obtenerPasajerosPorTourRepo(idtour);
    return res.status(200).json(pasajeros);
  } catch (error) {
    console.error('Error al obtener pasajeros:', error);
    return res.status(500).json({ ok: false, mensaje: 'Error interno en el servidor' });
  }
};

export const registrarAsistencia = async (req, res) => {
  try {
    const idreserva = Number(req.params.idreserva);
    if (!Number.isInteger(idreserva) || idreserva <= 0) {
      return res.status(400).json({ ok: false, mensaje: 'El identificador de la reserva no es válido.' });
    }

    const reserva = await obtenerReservaPorIdRepo(idreserva);
    if (!reserva) {
      return res.status(404).json({ ok: false, mensaje: 'La reserva no existe.' });
    }
    if (reserva.estado === ESTADO_ASISTIO) {
      return res.status(400).json({ ok: false, mensaje: 'La asistencia de esta reserva ya fue registrada.' });
    }
    if (reserva.estado !== ESTADO_PAGADO) {
      return res.status(400).json({ ok: false, mensaje: 'La reserva no está pagada; no se puede registrar la asistencia.' });
    }

    await registrarAsistenciaRepo(idreserva);
    return res.status(200).json({ ok: true, mensaje: 'Check-in realizado con éxito' });
  } catch (error) {
    console.error('Error al hacer check-in:', error);
    return res.status(500).json({ ok: false, mensaje: 'Error interno en el servidor' });
  }
};

export const registrarAsistenciaPorQr = async (req, res) => {
  try {
    const { codigo_qr } = req.body;

    if (!codigo_qr) {
      return res.status(400).json({ error: 'El código QR es obligatorio.' });
    }

    const reserva = await obtenerReservaPorQrRepo(codigo_qr);

    if (!reserva) {
      return res
        .status(404)
        .json({ error: 'El código QR no pertenece a ninguna reserva válida.' });
    }

    if (reserva.estado === ESTADO_ASISTIO) {
      return res.status(400).json({ error: 'Este código QR ya fue utilizado anteriormente.' });
    }

    if (reserva.estado !== ESTADO_PAGADO) {
      return res
        .status(400)
        .json({ error: 'La reserva no está pagada; no se puede registrar la asistencia.' });
    }

    await registrarAsistenciaPorQrRepo(reserva.idreserva);

    return res.status(200).json({
      ok: true,
      mensaje: 'Check-in realizado con éxito.',
      idreserva: reserva.idreserva,
    });
  } catch (error) {
    console.error('Error al procesar el check-in por QR:', error);
    return res
      .status(500)
      .json({ ok: false, error: 'Error interno en el servidor al validar el QR.' });
  }
};
