import {
  obtenerToursRepository,
  obtenerToursDisponiblesRepository,
  obtenerTourPorIdRepo,
  registrarApelacionTourRepo,
} from '../repositories/tour.repository.js';

export const obtenerToursController = async (req, res) => {
  try {
    const tours = await obtenerToursDisponiblesRepository();
    res.status(200).json(tours);
  } catch (error) {
    console.error('Error al obtener los tours:', error);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener los tours' });
  }
};

export const obtenerTourPorIdController = async (req, res) => {
  try {
    const { id } = req.params;
    const tour = await obtenerTourPorIdRepo(id);

    if (!tour) {
      return res.status(404).json({ ok: false, mensaje: 'Tour no encontrado' });
    }

    res.status(200).json(tour);
  } catch (error) {
    console.error('Error al obtener el tour por ID:', error);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener el tour' });
  }
};

export const apelarTourController = async (req, res) => {
  try {
    const { id } = req.params;
    const { motivo } = req.body;

    if (!motivo || !motivo.trim()) {
      return res.status(400).json({ ok: false, mensaje: 'El texto de la apelación es obligatorio.' });
    }

    const filasActualizadas = await registrarApelacionTourRepo(id, motivo);

    if (filasActualizadas === 0) {
      return res.status(404).json({ ok: false, mensaje: 'No hay una suspensión activa para este tour.' });
    }

    return res.status(200).json({ ok: true, mensaje: 'Apelación enviada correctamente.' });
  } catch (error) {
    console.error('Error al enviar apelación:', error);
    return res.status(500).json({ ok: false, mensaje: 'Error al enviar la apelación.' });
  }
};
