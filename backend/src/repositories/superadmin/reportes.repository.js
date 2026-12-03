import { pool } from '../../database/connection.js';

export const obtenerReportesRepo = async () => {
  try {
    const resultado = await pool.query('SELECT fn_reportes_sistema() AS reportes;');
    const data = resultado.rows[0].reportes;

    return {
      totalAgencias: parseInt(data.totalAgencias, 10),
      totalTours: parseInt(data.totalTours, 10),
      totalDestinos: parseInt(data.totalDestinos, 10),
      usuariosPorRol: data.usuariosPorRol,
    };
  } catch (error) {
    console.error("Error al obtener reportes:", error);
    throw error;
  }
};
