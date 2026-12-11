import {
  obtenerToursPorAgenciaRepo,
  obtenerPasajerosPorTourRepo,
  registrarAsistenciaRepo,
  obtenerReservaPorQrRepo,
  registrarAsistenciaPorQrRepo,
} from '../repositories/verificador.repository.js';

export const obtenerToursPorAgencia = async (req, res) => {
  try {
    const { idasociado } = req.params;
    console.log('ID de asociado recibido:', idasociado);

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
  const { idreserva } = req.params;
  const reserva = await obtenerReservaPorIdRepo(idreserva);
  if (!reserva) {
  return res.status(404).json({ ok: false, mensaje: 'La reserva no existe.' });
  }
  if (reserva.estado !== 'Pagado') {
  return res.status(400).json({ ok: false, mensaje: 'La reserva no está pagada.' });
  }
  await registrarAsistenciaRepo(idreserva);
    return res.status(200).json({ ok: true, mensaje: 'Check-in realizado con éxito' }); catch (error) {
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

    if (reserva.estado === 'Asistió') {
      return res.status(400).json({ error: 'Este código QR ya fue utilizado anteriormente.' });
    }
    if (reserva.estado !== 'Pagado') {
      return res.status(400).json({ error: 'La reserva no está pagada.' });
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
