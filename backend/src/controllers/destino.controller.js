import { obtenerDestinosRepository } from '../repositories/destino.repository.js';

export const obtenerDestinosController = async (req, res) => {
  try {
    const destinos = await obtenerDestinosRepository();
    res.status(200).json({
      ok: true,
      destinos
    });
  } catch (error) {
    console.error('Error al obtener destinos:', error);
    res.status(500).json({ ok: false, mensaje: 'Error al obtener las ciudades' });
  }
};
