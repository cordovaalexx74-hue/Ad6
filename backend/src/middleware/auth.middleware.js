import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();
export const verificarToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ ok: false, mensaje: 'No se proporcionó token de autenticación' });
  }

  const partes = authHeader.split(' ');
  if (partes.length !== 2 || partes[0] !== 'Bearer') {
    return res.status(401).json({ ok: false, mensaje: 'Formato de token inválido' });
  }

  const token = partes[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = {
      id: decoded.id,
      correo: decoded.correo,
      nombre: decoded.nombre,
      rol: decoded.rol,
      idasociado: decoded.idasociado ?? null,
    };
    next();
  } catch (error) {
    return res.status(401).json({ ok: false, mensaje: 'Token inválido o expirado' });
  }
};
export const autorizarRoles = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ ok: false, mensaje: 'No autenticado' });
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res
        .status(403)
        .json({ ok: false, mensaje: 'No tienes permisos para realizar esta acción' });
    }
    next();
  };
};
export const verificarPropioId = (paramName) => {
  return (req, res, next) => {
    if (req.usuario.rol === 'superadmin') return next();
    const valorParam = req.params[paramName];
    if (String(valorParam) !== String(req.usuario.id)) {
      return res
        .status(403)
        .json({ ok: false, mensaje: 'No puedes acceder a información de otro usuario' });
    }
    next();
  };
};

export const verificarPropiaAgencia = (paramName) => {
  return (req, res, next) => {
    const { rol, id, idasociado } = req.usuario;

    if (rol === 'superadmin') return next();

    const valorParam = String(req.params[paramName]);
    const coincideConPropioId = valorParam === String(id);
    const coincideConAgencia = idasociado != null && valorParam === String(idasociado);

    if (!coincideConPropioId && !coincideConAgencia) {
      return res
        .status(403)
        .json({ ok: false, mensaje: 'No puedes acceder a información de otra agencia' });
    }

    next();
  };
};

export const verificarPropioIdBody = (campoBody) => {
  return (req, res, next) => {
    if (req.usuario.rol === 'superadmin') return next();
    const valorBody = req.body[campoBody];
    if (String(valorBody) !== String(req.usuario.id)) {
      return res
        .status(403)
        .json({ ok: false, mensaje: 'No puedes realizar esta acción en nombre de otro usuario' });
    }
    next();
  };
};
