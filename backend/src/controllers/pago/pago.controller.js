import Stripe from 'stripe';
import crypto from 'crypto';
import {
  obtenerTourParaPagoRepo,
  registrarReservaPagadaRepo,
  calcularTotalTourRepo,
} from '../../repositories/pago/pago.repository.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const crearCheckoutSession = async (req, res) => {
  try {
    const { idtour, idcliente, cantidad_cupos } = req.body;

    if (!idtour || !idcliente || !cantidad_cupos) {
      return res
        .status(400)
        .json({ ok: false, error: 'idtour, idcliente y cantidad_cupos son obligatorios.' });
    }

    const tour = await obtenerTourParaPagoRepo(idtour);
    if (!tour) {
      return res.status(404).json({ ok: false, error: 'El tour especificado no existe.' });
    }
    if (tour.estado?.toLowerCase() === 'suspendido') {
      return res
        .status(400)
        .json({ ok: false, error: 'Este tour está suspendido y no admite nuevas reservas.' });
    }

    if (tour.cupos_disponibles < cantidad_cupos) {
      return res
        .status(400)
        .json({ ok: false, error: `Cupos insuficientes. Quedan ${tour.cupos_disponibles} cupos.` });
    }

    const totalPago = await calcularTotalTourRepo(idtour, cantidad_cupos);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Reserva: ${tour.nombre}`,
              description: `Reserva para ${cantidad_cupos} persona(s)`,
            },
            unit_amount: Math.round((totalPago / cantidad_cupos) * 100),
          },
          quantity: cantidad_cupos,
        },
      ],
      mode: 'payment',
      success_url: `http://localhost:4200/pago-reserva?estado=exito&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `http://localhost:4200/pago-reserva?estado=cancelado`,
      metadata: {
        idtour: idtour.toString(),
        idcliente: idcliente.toString(),
        cantidad_cupos: cantidad_cupos.toString(),
        total_pago: totalPago.toString(),
      },
    });

    return res.status(200).json({ ok: true, url: session.url });
  } catch (error) {
    console.error('Error al crear la sesión de checkout:', error);
    return res
      .status(500)
      .json({ ok: false, error: error.message || 'Error interno en el servidor.' });
  }
};

export const confirmarPago = async (req, res) => {
  try {
    const { session_id } = req.body;
    if (!session_id) {
      return res.status(400).json({ ok: false, error: 'El session_id es obligatorio.' });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (session.payment_status !== 'paid') {
      return res.status(400).json({ ok: false, error: 'El pago no ha sido completado.' });
    }

    // SC-02 / DEF-03: solo el cliente que creó la sesión de pago puede confirmarla
    if (String(session.metadata?.idcliente) !== String(req.usuario.id)) {
      return res
        .status(403)
        .json({ ok: false, error: 'Esta sesión de pago pertenece a otro cliente.' });
    }

    if (session.metadata?.reserva_registrada === 'true') {
      return res.status(200).json({
        ok: true,
        mensaje: 'Esta reserva ya había sido registrada previamente.',
        codigo_qr: session.metadata.codigo_qr,
      });
    }

    const { idcliente, idtour, cantidad_cupos, total_pago } = session.metadata;
    const nuevoQr = 'QR-' + crypto.randomBytes(6).toString('hex').toUpperCase();

    const registro = await registrarReservaPagadaRepo(
      Number(idcliente),
      Number(idtour),
      Number(cantidad_cupos),
      Number(total_pago),
      nuevoQr,
      session_id,
    );
    if (!registro.nueva) {
      return res.status(200).json({
        ok: true,
        mensaje: 'Esta reserva ya había sido registrada previamente.',
        codigo_qr: registro.codigo_qr,
      });
    }

    const codigo_qr = registro.codigo_qr;
    await stripe.checkout.sessions.update(session_id, {
      metadata: { ...session.metadata, reserva_registrada: 'true', codigo_qr },
    });

    return res.status(200).json({
      ok: true,
      mensaje: 'Pago verificado y reserva registrada correctamente.',
      codigo_qr,
    });
  } catch (error) {
    console.error('Error al confirmar el pago:', error);
    return res
      .status(500)
      .json({ ok: false, error: error.message || 'Error al confirmar la reserva.' });
  }
};