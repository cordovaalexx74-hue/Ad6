import { pool } from '../../database/connection.js';

export const obtenerTodosLosToursRepo = async () => {
  const query = `SELECT * FROM vista_tours_completo ORDER BY fecha_inicio ASC;`;
  const resultado = await pool.query(query);

  return resultado.rows.map((tour) => {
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
  });
};

export const obtenerApelacionesRepo = async () => {
  const query = `SELECT * FROM vista_apelaciones_tours ORDER BY fecha_apelacion DESC;`;
  const resultado = await pool.query(query);
  return resultado.rows;
};

export const suspenderTourRepo = async (idtour, motivo) => {
  await pool.query(`UPDATE tour SET estado = 'suspendido' WHERE idtour = $1`, [idtour]);
  const resultado = await pool.query(
    `INSERT INTO suspension_tour (idtour, motivo) VALUES ($1, $2) RETURNING *`,
    [idtour, motivo],
  );
  return resultado.rows[0];
};

export const habilitarTourRepo = async (idtour) => {
  await pool.query(`UPDATE tour SET estado = 'activo' WHERE idtour = $1`, [idtour]);
  await pool.query(
    `UPDATE suspension_tour SET fecha_habilitacion = NOW() WHERE idtour = $1 AND fecha_habilitacion IS NULL`,
    [idtour],
  );
};

export const obtenerDatosParaCorreoRepo = async (idtour) => {
  const query = `
    SELECT t.nombre AS nombre_tour, a.correo AS correo_agencia, a.nombreempresa
    FROM tour t
    JOIN agencia_turistica a ON t.idasociado = a.idasociado
    WHERE t.idtour = $1
  `;
  const resultado = await pool.query(query, [idtour]);
  return resultado.rows[0] || null;
};
