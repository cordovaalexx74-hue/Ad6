import { pool } from '../../database/connection.js';

export const obtenerToursAsociadoRepo = async (idusuario) => {
  const query = `
    SELECT * FROM vista_tours_completo
    WHERE idasociado = fn_resolver_idasociado($1)
    ORDER BY fecha_inicio ASC;
  `;
  const result = await pool.query(query, [idusuario]);
  return result.rows;
};

export const obtenerTourPorIdAsociadoRepo = async (idusuario, idtour) => {
  const query = `
    SELECT * FROM vista_tours_completo
    WHERE idasociado = fn_resolver_idasociado($1) AND idtour = $2;
  `;
  const result = await pool.query(query, [idusuario, idtour]);
  return result.rows[0] || null;
};

export const crearTourAsociadoRepo = async (tourData, idusuario, imagenesUrls) => {
  const {
    iddestino,
    nombre,
    descripcion,
    cupos_totales,
    precio,
    fecha_inicio,
    fecha_retorno,
    ubicacion_maps,
  } = tourData;

  const queryTour = `
    INSERT INTO tour (
      idasociado,
      iddestino,
      nombre,
      descripcion,
      cupos_totales,
      cupos_disponibles,
      precio,
      fecha_inicio,
      fecha_retorno,
      ubicacion_maps,
      estado
    )
    VALUES (fn_resolver_idasociado($1), $2, $3, $4, $5, $5, $6, $7, $8, $9, 'activo')
    RETURNING *;
  `;

  const valuesTour = [
    idusuario,
    iddestino || null,
    nombre,
    descripcion,
    cupos_totales,
    precio,
    fecha_inicio || null,
    fecha_retorno || null,
    ubicacion_maps,
  ];

  const resultTour = await pool.query(queryTour, valuesTour);
  const nuevoTour = resultTour.rows[0];

  if (imagenesUrls && imagenesUrls.length > 0) {
    for (let i = 0; i < imagenesUrls.length; i++) {
      const queryImagen = `
        INSERT INTO imagen_tour (idtour, ruta_imagen, es_principal)
        VALUES ($1, $2, $3);
      `;
      const esPrincipal = i === 0;
      await pool.query(queryImagen, [nuevoTour.idtour, imagenesUrls[i], esPrincipal]);
    }
  }

  return nuevoTour;
};

export const actualizarTourAsociadoRepo = async (
  idusuario,
  idtour,
  tourData,
  nuevasImagenesUrls,
) => {
  const {
    iddestino,
    nombre,
    descripcion,
    cupos_totales,
    precio,
    fecha_inicio,
    fecha_retorno,
    ubicacion_maps,
  } = tourData;

  const query = `
    UPDATE tour SET
      iddestino = $1,
      nombre = $2,
      descripcion = $3,
      cupos_totales = $4,
      precio = $5,
      fecha_inicio = $6,
      fecha_retorno = $7,
      ubicacion_maps = $8
    WHERE idtour = $9 AND idasociado = fn_resolver_idasociado($10)
    RETURNING *;
  `;
  const values = [
    iddestino || null,
    nombre,
    descripcion,
    cupos_totales,
    precio,
    fecha_inicio || null,
    fecha_retorno || null,
    ubicacion_maps,
    idtour,
    idusuario,
  ];
  const result = await pool.query(query, values);
  const tourActualizado = result.rows[0];

  if (!tourActualizado) return null;

  if (nuevasImagenesUrls && nuevasImagenesUrls.length > 0) {
    const conteoActual = await pool.query('SELECT COUNT(*) FROM imagen_tour WHERE idtour = $1', [
      idtour,
    ]);
    const totalExistente = Number(conteoActual.rows[0].count);
    const espacioDisponible = 3 - totalExistente;

    const imagenesAInsertar = nuevasImagenesUrls.slice(0, Math.max(espacioDisponible, 0));

    for (const url of imagenesAInsertar) {
      const esPrincipal = totalExistente === 0 && imagenesAInsertar.indexOf(url) === 0;
      await pool.query(
        'INSERT INTO imagen_tour (idtour, ruta_imagen, es_principal) VALUES ($1, $2, $3)',
        [idtour, url, esPrincipal],
      );
    }
  }

  return tourActualizado;
};

export const crearVerificadorRepo = async (nombre, correo, hashedPassword, idusuario) => {
  const query = `
    INSERT INTO personal_interno (nombre, correo, contraseña, rol, metodo_registro, fecha_registro, idasociado)
    VALUES ($1, $2, $3, 'verificador', 'manual', NOW(), fn_resolver_idasociado($4))
    RETURNING idusuario, nombre, correo, rol, idasociado;
  `;
  const values = [nombre, correo, hashedPassword, idusuario];
  const result = await pool.query(query, values);
  return result.rows[0];
};

export const obtenerEstadisticasAsociadoRepo = async (idusuario) => {
  const query = `SELECT * FROM fn_estadisticas_asociado($1);`;
  const result = await pool.query(query, [idusuario]);
  return result.rows[0];
};

export const obtenerVerificadoresAsociadoRepo = async (idusuario) => {
  const query = `
    SELECT idusuario, nombre, correo, fecha_registro
    FROM personal_interno
    WHERE idasociado = fn_resolver_idasociado($1) AND rol = 'verificador'
    ORDER BY fecha_registro DESC;
  `;
  const result = await pool.query(query, [idusuario]);
  return result.rows;
};

export const obtenerResenasAsociadoRepo = async (idusuario) => {
  const query = `
    SELECT idopinion, calificacion, comentario, fecha_comentario, nombre_tour
    FROM vista_resenas_agencia
    WHERE idasociado = fn_resolver_idasociado($1)
    ORDER BY fecha_comentario DESC;
  `;
  const result = await pool.query(query, [idusuario]);
  return result.rows;
};

export const eliminarImagenTourAsociadoRepo = async (idusuario, idtour, idimagen) => {
  const check = await pool.query(
    'SELECT idtour FROM tour WHERE idtour = $1 AND idasociado = fn_resolver_idasociado($2)',
    [idtour, idusuario],
  );
  if (check.rowCount === 0) {
    throw new Error('El tour no pertenece a este asociado');
  }

  await pool.query('DELETE FROM imagen_tour WHERE idimagen = $1 AND idtour = $2', [
    idimagen,
    idtour,
  ]);
};
