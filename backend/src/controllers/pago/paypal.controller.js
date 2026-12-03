// SC-01 / RF-38 «Pago con PayPal».
// Diseñado para no repetir los defectos del flujo de Stripe:
//   DEF-02 / RIE-11  doble captura      → toma atómica de la orden + referencia_pago UNIQUE
//   DEF-03 / RIE-12  pago ajeno         → la orden guarda su dueño y se compara con el token
//   DEF-04 / RIE-13  pago sin reserva   → nada se cobra hasta capturar; conciliación de pendientes
//   DEF-13 / RIE-14  monto distinto     → el monto capturado se compara con el total guardado
//   DEF-01 / RF-20   cupos negativos    → reserva con el tour bloqueado; si no hay cupos, reembolso
import crypto from 'crypto';
import {
  obtenerTourParaPagoRepo,
  calcularTotalTourRepo,
} from '../../repositories/pago/pago.repository.js';
import {
  guardarOrdenPaypalRepo,
  obtenerOrdenPaypalRepo,
  tomarOrdenPaypalRepo,
  liberarOrdenPaypalRepo,
  marcarReembolsadaRepo,
  registrarReservaPaypalRepo,
  ordenesPendientesRepo,
} from '../../repositories/pago/paypal.repository.js';
import {
  paypalConfigurado,
  modoPaypal,
  crearOrden,
  consultarOrden,
  capturarOrden,
  reembolsarCaptura,
  enlaceAprobacion,
  ErrorPaypal,
} from '../../services/paypal.service.js';

const FRONT = process.env.FRONTEND_URL || 'http://localhost:4200';
const MONEDA = 'USD';

const esEnteroPositivo = (v) => Number.isInteger(v) && v > 0;

export const estadoPaypal = (req, res) =>
  res.status(200).json({ ok: true, configurado: paypalConfigurado(), modo: modoPaypal() });

export const crearOrdenPaypal = async (req, res) => {
  try {
    const { idtour, idcliente, cantidad_cupos } = req.body ?? {};

    if (idtour == null || idcliente == null || cantidad_cupos == null) {
      return res
        .status(400)
        .json({ ok: false, error: 'idtour, idcliente y cantidad_cupos son obligatorios.' });
    }
    if (!esEnteroPositivo(idtour) || !esEnteroPositivo(cantidad_cupos)) {
      return res
        .status(400)
        .json({ ok: false, error: 'idtour y cantidad_cupos deben ser números enteros mayores a cero.' });
    }
    if (!paypalConfigurado()) {
      return res.status(503).json({ ok: false, error: 'El pago con PayPal no está disponible.' });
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

    const total = await calcularTotalTourRepo(idtour, cantidad_cupos);

    const orden = await crearOrden({
      total,
      moneda: MONEDA,
      descripcion: `Reserva: ${tour.nombre} (${cantidad_cupos} persona(s))`,
      customId: `TQ-${idcliente}-${idtour}-${cantidad_cupos}`,
      returnUrl: `${FRONT}/pago-reserva?pasarela=paypal&estado=exito`,
      cancelUrl: `${FRONT}/pago-reserva?pasarela=paypal&estado=cancelado`,
    });

    await guardarOrdenPaypalRepo({
      idorden: orden.id,
      idcliente: Number(idcliente),
      idtour,
      cantidad_cupos,
      total,
      moneda: MONEDA,
    });

    return res.status(200).json({
      ok: true,
      url: enlaceAprobacion(orden),
      idorden: orden.id,
      total: total.toFixed(2),
      moneda: MONEDA,
    });
  } catch (error) {
    console.error('PayPal - error al crear la orden:', error.message, error.detalle ?? '');
    const status = error instanceof ErrorPaypal ? 502 : 500;
    return res.status(status).json({ ok: false, error: 'No se pudo iniciar el pago con PayPal.' });
  }
};

const nuevoQr = () => 'QR-' + crypto.randomBytes(6).toString('hex').toUpperCase();

// Lógica común a la captura del cliente y a la conciliación.
// Devuelve { status, cuerpo } para que el llamador responda.
const procesarOrden = async (orden) => {
  const tomada = await tomarOrdenPaypalRepo(orden.idorden);
  if (!tomada) {
    const actual = await obtenerOrdenPaypalRepo(orden.idorden);
    if (actual?.estado === 'CAPTURADA') {
      return {
        status: 200,
        cuerpo: { ok: true, mensaje: 'Esta reserva ya había sido registrada previamente.', codigo_qr: actual.codigo_qr },
      };
    }
    if (actual?.estado === 'REEMBOLSADA') {
      return { status: 409, cuerpo: { ok: false, error: 'Este pago fue reembolsado.', detalle: actual.detalle } };
    }
    return { status: 409, cuerpo: { ok: false, error: 'El pago se está procesando. Intenta de nuevo en unos segundos.' } };
  }

  try {
    const pp = await consultarOrden(tomada.idorden);
    let completada;
    if (pp.status === 'COMPLETED') {
      completada = pp; // capturada antes de una caída del servidor: solo falta registrar la reserva
    } else if (pp.status === 'APPROVED') {
      completada = await capturarOrden(tomada.idorden);
    } else {
      await liberarOrdenPaypalRepo(tomada.idorden, `Estado en PayPal: ${pp.status}`);
      return {
        status: 400,
        cuerpo: { ok: false, error: 'El pago no ha sido aprobado en PayPal.', estado_paypal: pp.status },
      };
    }

    const captura = completada.purchase_units?.[0]?.payments?.captures?.[0];
    if (!captura || captura.status !== 'COMPLETED') {
      await liberarOrdenPaypalRepo(tomada.idorden, `Captura en estado ${captura?.status}`);
      return { status: 400, cuerpo: { ok: false, error: 'PayPal no completó el cobro.' } };
    }

    const cobrado = Number(captura.amount.value);
    if (captura.amount.currency_code !== tomada.moneda || Math.abs(cobrado - Number(tomada.total)) > 0.001) {
      const motivo = `Monto cobrado ${captura.amount.value} ${captura.amount.currency_code} distinto del total ${tomada.total} ${tomada.moneda}`;
      await reembolsarCaptura(captura.id, 'TuristiQ: el monto no coincide con la reserva.');
      await marcarReembolsadaRepo(tomada.idorden, captura.id, motivo);
      return { status: 409, cuerpo: { ok: false, error: 'El monto no coincide con la reserva; el pago fue reembolsado.' } };
    }

    const codigo_qr = nuevoQr();
    const reg = await registrarReservaPaypalRepo(tomada, captura.id, codigo_qr);
    if (!reg.ok) {
      const motivo = `Sin cupos al confirmar (quedan ${reg.cupos})`;
      await reembolsarCaptura(captura.id, 'TuristiQ: el tour se quedó sin cupos.');
      await marcarReembolsadaRepo(tomada.idorden, captura.id, motivo);
      return {
        status: 409,
        cuerpo: { ok: false, error: 'El tour se quedó sin cupos; el pago fue reembolsado.' },
      };
    }

    return {
      status: 200,
      cuerpo: {
        ok: true,
        mensaje: 'Pago con PayPal verificado y reserva registrada correctamente.',
        codigo_qr,
        idreserva: reg.idreserva,
        monto: captura.amount.value,
        moneda: captura.amount.currency_code,
      },
    };
  } catch (error) {
    await liberarOrdenPaypalRepo(tomada.idorden, error.message);
    throw error;
  }
};

export const capturarOrdenPaypal = async (req, res) => {
  try {
    const { idorden } = req.body ?? {};
    if (typeof idorden !== 'string' || !/^[A-Z0-9]{5,40}$/.test(idorden)) {
      return res.status(400).json({ ok: false, error: 'El idorden es obligatorio y debe ser válido.' });
    }

    const orden = await obtenerOrdenPaypalRepo(idorden);
    if (!orden) {
      return res.status(404).json({ ok: false, error: 'La orden de PayPal no existe.' });
    }
    if (String(orden.idcliente) !== String(req.usuario.id)) {
      return res
        .status(403)
        .json({ ok: false, error: 'No puedes confirmar un pago de otro usuario.' });
    }

    const { status, cuerpo } = await procesarOrden(orden);
    return res.status(status).json(cuerpo);
  } catch (error) {
    console.error('PayPal - error al capturar:', error.message, error.detalle ?? '');
    const status = error instanceof ErrorPaypal ? 502 : 500;
    return res.status(status).json({ ok: false, error: 'No se pudo confirmar el pago con PayPal.' });
  }
};

// RIE-13: órdenes aprobadas cuyo cliente no volvió a la aplicación.
export const conciliarPendientes = async (idcliente = null) => {
  const resultados = [];
  for (const orden of await ordenesPendientesRepo(idcliente)) {
    try {
      const { status, cuerpo } = await procesarOrden(orden);
      resultados.push({ idorden: orden.idorden, status, ...cuerpo });
    } catch (e) {
      resultados.push({ idorden: orden.idorden, status: 502, ok: false, error: e.message });
    }
  }
  return resultados;
};

export const conciliarPaypal = async (req, res) => {
  try {
    if (!paypalConfigurado()) {
      return res.status(503).json({ ok: false, error: 'El pago con PayPal no está disponible.' });
    }
    const idcliente = req.usuario.rol === 'superadmin' ? null : Number(req.usuario.id);
    const resultados = await conciliarPendientes(idcliente);
    return res.status(200).json({ ok: true, revisadas: resultados.length, resultados });
  } catch (error) {
    console.error('PayPal - error al conciliar:', error.message);
    return res.status(500).json({ ok: false, error: 'No se pudo conciliar los pagos de PayPal.' });
  }
};
