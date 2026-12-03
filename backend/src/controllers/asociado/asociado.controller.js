import {
  obtenerToursAsociadoRepo,
  crearTourAsociadoRepo,
  crearVerificadorRepo,
  obtenerEstadisticasAsociadoRepo,
  obtenerResenasAsociadoRepo,
  obtenerTourPorIdAsociadoRepo,
  actualizarTourAsociadoRepo,
  obtenerVerificadoresAsociadoRepo,
  eliminarImagenTourAsociadoRepo,
} from '../../repositories/asociado/asociado.repository.js';
import bcrypt from 'bcrypt';

export const listarToursAsociado = async (req, res) => {
  try {
    const { idusuario } = req.params;
    const tours = await obtenerToursAsociadoRepo(idusuario);
    res.json(tours);
  } catch (error) {
    console.error('Error al obtener tours del asociado:', error);
    res.status(500).json({ message: 'Error interno al obtener los tours' });
  }
};

export const listarVerificadoresAsociado = async (req, res) => {
  try {
    const { idusuario } = req.params;
    const verificadores = await obtenerVerificadoresAsociadoRepo(idusuario);
    res.json(verificadores);
  } catch (error) {
    console.error('Error al obtener verificadores:', error);
    res.status(500).json({ message: 'Error interno al obtener los verificadores' });
  }
};

export const obtenerTourAsociadoPorId = async (req, res) => {
  try {
    const { idusuario, idtour } = req.params;
    const tour = await obtenerTourPorIdAsociadoRepo(idusuario, idtour);
    if (!tour) {
      return res.status(404).json({ message: 'Tour no encontrado' });
    }
    res.json(tour);
  } catch (error) {
    console.error('Error al obtener el tour:', error);
    res.status(500).json({ message: 'Error interno al obtener el tour' });
  }
};

export const registrarTourAsociado = async (req, res) => {
  try {
    const { idusuario } = req.params;
    const files = req.files || [];
    const imagenesUrls = files.map((file) => `/uploads/${file.filename}`);

    const nuevoTour = await crearTourAsociadoRepo(req.body, idusuario, imagenesUrls);

    res.status(201).json({
      message: 'Tour creado exitosamente con imágenes',
      tour: nuevoTour,
    });
  } catch (error) {
    console.error('Error al crear tour:', error);
    res.status(500).json({ message: 'Error interno al registrar el tour' });
  }
};

export const actualizarTourAsociado = async (req, res) => {
  try {
    const { idusuario, idtour } = req.params;
    const files = req.files || [];
    const nuevasImagenesUrls = files.map((file) => `/uploads/${file.filename}`);

    const tourActualizado = await actualizarTourAsociadoRepo(
      idusuario,
      idtour,
      req.body,
      nuevasImagenesUrls,
    );

    if (!tourActualizado) {
      return res.status(404).json({ message: 'Tour no encontrado o no pertenece a este asociado' });
    }

    res.json({ message: 'Tour actualizado exitosamente', tour: tourActualizado });
  } catch (error) {
    console.error('Error al actualizar tour:', error);
    res.status(500).json({ message: 'Error interno al actualizar el tour' });
  }
};

export const registrarVerificadorAsociado = async (req, res) => {
  try {
    const { idusuario } = req.params;
    const { nombre, correo, contraseña } = req.body;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(contraseña, salt);

    const nuevoVerificador = await crearVerificadorRepo(nombre, correo, hashedPassword, idusuario);
    res
      .status(201)
      .json({ message: 'Verificador creado exitosamente', verificador: nuevoVerificador });
  } catch (error) {
    console.error('Error al registrar verificador:', error);
    res.status(500).json({ message: 'Error interno al registrar el verificador' });
  }
};

export const obtenerReportesAsociado = async (req, res) => {
  try {
    const { idusuario } = req.params;
    const estadisticas = await obtenerEstadisticasAsociadoRepo(idusuario);

    const datosFormateados = {
      total_tours: Number(estadisticas?.total_tours || 0),
      cupos_ocupados: Number(estadisticas?.cupos_ocupados || 0),
      ingresos_estimados: Number(estadisticas?.ingresos_estimados || 0),
    };

    res.json(datosFormateados);
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ message: 'Error interno al obtener reportes' });
  }
};

export const listarResenasAsociado = async (req, res) => {
  try {
    const { idusuario } = req.params;
    const resenas = await obtenerResenasAsociadoRepo(idusuario);
    res.json(resenas);
  } catch (error) {
    console.error('Error al obtener reseñas:', error);
    res.status(500).json({ message: 'Error interno al obtener las reseñas' });
  }
};

export const eliminarImagenTourAsociado = async (req, res) => {
  try {
    const { idusuario, idtour, idimagen } = req.params;
    await eliminarImagenTourAsociadoRepo(idusuario, idtour, idimagen);
    res.json({ message: 'Imagen eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar imagen:', error);
    res.status(500).json({ message: 'Error interno al eliminar la imagen' });
  }
};
