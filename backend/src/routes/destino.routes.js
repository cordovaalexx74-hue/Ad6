import { Router } from 'express';
import { obtenerDestinosController } from '../controllers/destino.controller.js';

const router = Router();

router.get('/destinos', obtenerDestinosController);

export default router;
