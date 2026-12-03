import { pool } from '../database/connection.js';

const limpiarRutaImagen = (tour) => {
  if (tour.imagenes && Array.isArray(tour.imagenes)) {
    tour.imagenes = tour.imagenes.map((img) => {
      if (img.ruta_imagen) {
        let limpia = img.ruta_imagen.replace(/\\/g, '/').replace(/^\/+/, '');
        if (!limpia.startsWith('uploads/')) {
          limpia = `uploads/${limpia}`;
        }
        img.ruta_imagen = `/${limpia}`;
      }
      return img;
    });
  }
  return tour;
};

export const obtenerToursRepository = async () => {
  const query = `SELECT * FROM vista_tours_completo ORDER BY fecha_inicio ASC;`;
  const resultado = await pool.query(query);
  return resultado.rows.map(limpiarRutaImagen);
};

export const obtenerToursDisponiblesRepository = async () => {
  const query = `SELECT * FROM vista_tours_completo WHERE estado != 'suspendido' ORDER BY fecha_inicio ASC;`;
  const resultado = await pool.query(query);
  return resultado.rows.map(limpiarRutaImagen);
};

export const obtenerTourPorIdRepo = async (idtour) => {
  const query = `SELECT * FROM vista_tours_completo WHERE idtour = $1;`;
  const resultado = await pool.query(query, [idtour]);
  const tour = resultado.rows[0];
  if (!tour) return null;
  return limpiarRutaImagen(tour);
};

export const obtenerDestinosRepository = async () => {
  const query = `SELECT DISTINCT iddestino, ciudad, provincia FROM destino;`;
  const resultado = await pool.query(query);
  return resultado.rows;
};

export const registrarApelacionTourRepo = async (idtour, motivo) => {
  const query = `
    UPDATE suspension_tour
    SET texto_apelacion = $1, fecha_apelacion = NOW()
    WHERE idtour = $2 AND fecha_habilitacion IS NULL
  `;
  const resultado = await pool.query(query, [motivo, idtour]);
  return resultado.rowCount;
};
