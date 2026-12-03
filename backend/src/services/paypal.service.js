// Cliente mínimo de la API REST de PayPal (Orders v2) — SC-01 / RF-38.
// Las credenciales se leen solo del entorno (.env, fuera del repositorio: RIE-15).
import dotenv from 'dotenv';
dotenv.config();

const SANDBOX = 'https://api-m.sandbox.paypal.com';

const base = () => process.env.PAYPAL_API_BASE || SANDBOX;

export const paypalConfigurado = () =>
  Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);

export const modoPaypal = () => (base() === SANDBOX ? 'sandbox' : 'live');

let tokenCache = { valor: null, expira: 0 };

const obtenerToken = async () => {
  if (tokenCache.valor && Date.now() < tokenCache.expira) return tokenCache.valor;
  const basic = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`,
  ).toString('base64');
  const r = await fetch(`${base()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const data = await r.json();
  if (!r.ok) throw new ErrorPaypal('No se pudo autenticar con PayPal.', r.status, data);
  tokenCache = { valor: data.access_token, expira: Date.now() + (data.expires_in - 60) * 1000 };
  return tokenCache.valor;
};

export class ErrorPaypal extends Error {
  constructor(mensaje, status, detalle) {
    super(mensaje);
    this.status = status;
    this.detalle = detalle;
  }
}

const llamar = async (metodo, ruta, cuerpo, cabeceras = {}) => {
  const token = await obtenerToken();
  const r = await fetch(`${base()}${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...cabeceras },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  const data = texto ? JSON.parse(texto) : {};
  if (!r.ok) {
    const issue = data?.details?.[0]?.issue;
    throw new ErrorPaypal(issue || data?.message || 'Error de PayPal', r.status, data);
  }
  return data;
};

// Crea la orden con el monto calculado por el servidor (RF-18), nunca con el del navegador.
export const crearOrden = ({ total, moneda = 'USD', descripcion, customId, returnUrl, cancelUrl }) =>
  llamar('POST', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: customId,
        custom_id: customId,
        description: descripcion.slice(0, 127),
        amount: { currency_code: moneda, value: total.toFixed(2) },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: 'TuristiQ',
          user_action: 'PAY_NOW',
          shipping_preference: 'NO_SHIPPING',
          return_url: returnUrl,
          cancel_url: cancelUrl,
        },
      },
    },
  });

export const consultarOrden = (idorden) =>
  llamar('GET', `/v2/checkout/orders/${encodeURIComponent(idorden)}`);

// PayPal-Request-Id hace la captura idempotente del lado de PayPal (RIE-11).
export const capturarOrden = (idorden) =>
  llamar('POST', `/v2/checkout/orders/${encodeURIComponent(idorden)}/capture`, {}, {
    'PayPal-Request-Id': `captura-${idorden}`,
  });

export const reembolsarCaptura = (idcaptura, motivo) =>
  llamar('POST', `/v2/payments/captures/${encodeURIComponent(idcaptura)}/refund`, {
    note_to_payer: motivo.slice(0, 255),
  }, { 'PayPal-Request-Id': `reembolso-${idcaptura}` });

export const enlaceAprobacion = (orden) =>
  orden.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href;
