import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import {
  listarToursAsociado,
  registrarTourAsociado,
  registrarVerificadorAsociado,
  obtenerReportesAsociado,
  listarResenasAsociado,
  obtenerTourAsociadoPorId,
  actualizarTourAsociado,
  listarVerificadoresAsociado,
  eliminarImagenTourAsociado,
} from '../../controllers/asociado/asociado.controller.js';
import { verificarToken, autorizarRoles, verificarPropioId } from '../../middleware/auth.middleware.js';

const router = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });
router.use(
  '/asociado/:idusuario',
  verificarToken,
  autorizarRoles('asociado', 'superadmin'),
  verificarPropioId('idusuario')
);

router.get('/asociado/:idusuario/tours', listarToursAsociado);
router.get('/asociado/:idusuario/tours/:idtour', obtenerTourAsociadoPorId);
router.post('/asociado/:idusuario/tours', upload.array('imagenes', 3), registrarTourAsociado);
router.put(
  '/asociado/:idusuario/tours/:idtour',
  upload.array('imagenes', 3),
  actualizarTourAsociado,
);
router.delete(
  '/asociado/:idusuario/tours/:idtour/imagenes/:idimagen',
  eliminarImagenTourAsociado,
);
router.post('/asociado/:idusuario/verificadores', registrarVerificadorAsociado);
router.get('/asociado/:idusuario/reportes', obtenerReportesAsociado);
router.get('/asociado/:idusuario/resenas', listarResenasAsociado);
router.get('/asociado/:idusuario/verificadores', listarVerificadoresAsociado);

export default router;
