import { verificarCompraRepo } from '../../repositories/opinion/opinion.repository.js';
import {
  getReservasPorClienteRepo,
  obtenerIdReservaRepo,
  insertarOpinionRepo,
  verificarPropietarioOpinionRepo,
  eliminarOpinionRepo,
} from '../../repositories/reserva/reserva.repository.js';

export const comentarTour = async (req, res) => {
  try {
    const { idcliente, idtour, calificacion, comentario } = req.body;
    const haComprado = await verificarCompraRepo(idcliente, idtour);
    if (!haComprado) {
      return res.status(403).json({
        ok: false,
        error: 'Solo puedes dejar una reseña si has comprado y reservado este tour.',
      });
    }
    const idreserva = await obtenerIdReservaRepo(idcliente, idtour);
    await insertarOpinionRepo(idreserva, calificacion, comentario);
    return res.status(201).json({ ok: true, mensaje: 'Reseña publicada con éxito.' });
  } catch (error) {
    console.error('Error al opinar:', error);
    return res.status(500).json({ ok: false, error: 'Error al guardar la reseña.' });
  }
};

export const verificarCompraTour = async (req, res) => {
  try {
    if (req.usuario && req.usuario.rol === 'superadmin') {
      return res.status(200).json({ ok: true, haComprado: false, esSuperadmin: true });
    }

    const { idtour, idcliente } = req.params;
    const haComprado = await verificarCompraRepo(Number(idcliente), Number(idtour));
    return res.status(200).json({ ok: true, haComprado: !!haComprado });
  } catch (error) {
    console.error('Error al verificar la compra:', error);
    return res.status(500).json({ ok: false, error: 'Error al verificar la compra.' });
  }
};

export const obtenerReservasPorCliente = async (req, res) => {
  try {
    const { idcliente } = req.params;
    const reservas = await getReservasPorClienteRepo(idcliente);
    res.json(reservas);
  } catch (error) {
    console.error('Error al obtener reservas por cliente:', error);
    res.status(500).json({ error: error.message });
  }
};

export const eliminarOpinon = async (req, res) => {
  try {
    const { idopinion } = req.params;
    const { idcliente } = req.body;

    const esPropietario = await verificarPropietarioOpinionRepo(idopinion, idcliente);

    if (!esPropietario) {
      return res.status(403).json({
        ok: false,
        mensaje: 'No tienes permiso para eliminar esta reseña.',
      });
    }

    await eliminarOpinionRepo(idopinion);
    return res.status(200).json({ ok: true, mensaje: 'Reseña eliminada con éxito.' });
  } catch (error) {
    console.error('Error al eliminar la opinión:', error);
    return res.status(500).json({ ok: false, error: 'Error al eliminar la reseña.' });
  }
};
