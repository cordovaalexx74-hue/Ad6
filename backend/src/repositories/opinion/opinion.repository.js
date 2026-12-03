import { pool } from '../../database/connection.js';

export const verificarCompraRepo = async (idcliente, idtour) => {
  const query = `
    SELECT 1 FROM public.reserva r
    WHERE r.idcliente = $1 AND r.idtour = $2
    LIMIT 1;
  `;
  const result = await pool.query(query, [idcliente, idtour]);
  return result.rowCount > 0;
};
