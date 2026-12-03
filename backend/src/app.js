import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { verificarConexion } from './database/connection.js';
import loginRoutes from './routes/login.routes.js';
import registerRoutes from './routes/register.routes.js';
import tourRoutes from './routes/tour.routes.js';
import destinoRoutes from './routes/destino.routes.js';
import verificadorRoutes from './routes/verificador.routes.js';
import solicitudesRoutes from './routes/superadmin/solicitudes.routes.js';
import superadminRoutes from './routes/superadmin/usuarios.routes.js';
import reportesRoutes from './routes/superadmin/reportes.routes.js';
import superadminToursRoutes from './routes/superadmin/tours.routes.js';
import asociadoRoutes from './routes/asociado/asociado.routes.js';
import reservaRoutes from './routes/reserva/reserva.routes.js';
import pagoRoutes from './routes/pago/pago.routes.js';
import { conciliarPendientes } from './controllers/pago/paypal.controller.js';
import { paypalConfigurado, modoPaypal } from './services/paypal.service.js';
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use('/api', loginRoutes);
app.use('/api', registerRoutes);
app.use('/api', tourRoutes);
app.use('/api', destinoRoutes);
app.use('/api', verificadorRoutes);
app.use('/api/superadmin', solicitudesRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/superadmin', reportesRoutes);
app.use('/api/superadmin', superadminToursRoutes);
app.use('/api', asociadoRoutes);
app.use('/api', reservaRoutes);
app.use('/api', pagoRoutes);
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
  verificarConexion();
  iniciarConciliacionPaypal();
});

// SC-01 / RIE-13: cada N minutos se revisan las órdenes de PayPal aprobadas
// cuyo cliente no volvió a la aplicación, para registrar su reserva.
function iniciarConciliacionPaypal() {
  if (!paypalConfigurado()) return;
  const minutos = Number(process.env.PAYPAL_CONCILIAR_MIN || 5);
  console.log(`PayPal (${modoPaypal()}): conciliación de pendientes cada ${minutos} min`);
  setInterval(async () => {
    try {
      const r = await conciliarPendientes();
      if (r.length) console.log('PayPal - conciliación:', JSON.stringify(r));
    } catch (e) {
      console.error('PayPal - conciliación fallida:', e.message);
    }
  }, minutos * 60 * 1000);
}
