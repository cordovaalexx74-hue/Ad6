import { pool } from '../../database/connection.js';

export const getReservasPorClienteRepo = async (idcliente) => {
  const query = `SELECT * FROM vista_reservas_cliente WHERE idcliente = $1`;
  const result = await pool.query(query, [idcliente]);
  return result.rows;
};

export const obtenerIdReservaRepo = async (idcliente, idtour) => {
  const resultado = await pool.query(
    'SELECT idreserva FROM public.reserva WHERE idcliente = $1 AND idtour = $2 LIMIT 1',
    [idcliente, idtour],
  );
  return resultado.rows[0]?.idreserva;
};

export const insertarOpinionRepo = async (idreserva, calificacion, comentario) => {
  await pool.query(
    'INSERT INTO public.opinion (idreserva, calificacion, comentario, fecha_comentario) VALUES ($1, $2, $3, NOW())',
    [idreserva, calificacion, comentario],
  );
};

export const verificarPropietarioOpinionRepo = async (idopinion, idcliente) => {
  const query = `
    SELECT o.idopinion
    FROM public.opinion o
    JOIN public.reserva r ON o.idreserva = r.idreserva
    WHERE o.idopinion = $1 AND r.idcliente = $2
  `;
  const resultado = await pool.query(query, [idopinion, idcliente]);
  return resultado.rowCount > 0;
};

export const eliminarOpinionRepo = async (idopinion) => {
  await pool.query('DELETE FROM public.opinion WHERE idopinion = $1', [idopinion]);
};
