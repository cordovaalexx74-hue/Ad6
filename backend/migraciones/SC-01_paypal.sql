-- =====================================================================
-- SC-01: Agregar PayPal como pasarela de pago alternativa junto con Stripe
-- Requisito nuevo: RF-38 «Pago con PayPal»
-- Riesgos atendidos: RIE-11 (doble captura), RIE-12 (pago ajeno),
--   RIE-13 (pago sin reserva), RIE-14 (monto distinto), RIE-16 (conciliación)
-- Ejecutar una sola vez sobre la base touristiq. Es idempotente.
-- =====================================================================
BEGIN;

-- RIE-16: cada reserva guarda la pasarela y la referencia del pago.
ALTER TABLE public.reserva
  ADD COLUMN IF NOT EXISTS pasarela VARCHAR(10) NOT NULL DEFAULT 'stripe';
ALTER TABLE public.reserva
  ADD COLUMN IF NOT EXISTS referencia_pago VARCHAR(64);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reserva_pasarela_check') THEN
    ALTER TABLE public.reserva
      ADD CONSTRAINT reserva_pasarela_check CHECK (pasarela IN ('stripe', 'paypal'));
  END IF;
  -- RIE-11: una orden de pago solo puede producir una reserva.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reserva_referencia_pago_key') THEN
    ALTER TABLE public.reserva
      ADD CONSTRAINT reserva_referencia_pago_key UNIQUE (referencia_pago);
  END IF;
END $$;

-- Registro de órdenes de PayPal: dueño, monto esperado y estado.
CREATE TABLE IF NOT EXISTS public.pago_paypal (
  idorden         VARCHAR(64) PRIMARY KEY,
  idcliente       INTEGER NOT NULL REFERENCES public.cliente(idcliente) ON DELETE CASCADE,
  idtour          INTEGER NOT NULL REFERENCES public.tour(idtour) ON DELETE CASCADE,
  cantidad_cupos  INTEGER NOT NULL CHECK (cantidad_cupos > 0),
  total           NUMERIC(10,2) NOT NULL CHECK (total > 0),
  moneda          CHAR(3) NOT NULL DEFAULT 'USD',
  estado          VARCHAR(15) NOT NULL DEFAULT 'CREADA'
                  CHECK (estado IN ('CREADA', 'PROCESANDO', 'CAPTURADA', 'REEMBOLSADA')),
  idcaptura       VARCHAR(64),
  idreserva       INTEGER REFERENCES public.reserva(idreserva) ON DELETE SET NULL,
  codigo_qr       VARCHAR(50),
  detalle         TEXT,
  creado_en       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- La vista de «Mis reservas» muestra la pasarela (columna agregada al final).
CREATE OR REPLACE VIEW public.vista_reservas_cliente AS
 SELECT r.idreserva,
    r.idtour,
    r.cantidad_cupos,
    r.total_pago,
    r.estado,
    r.codigo_qr,
    r.fecha_reserva,
    r.idcliente,
    t.nombre AS nombre_tour,
    r.pasarela
   FROM reserva r
     JOIN tour t ON r.idtour = t.idtour;

COMMIT;
