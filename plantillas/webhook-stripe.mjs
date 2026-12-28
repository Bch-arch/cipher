// npm install express stripe
import express from 'express';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
export const pagos = express.Router();

// Monta este router ANTES de express.json(): la firma necesita el cuerpo original.
pagos.post('/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  let evento;
  try {
    evento = stripe.webhooks.constructEvent(
      req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return res.sendStatus(400);
  }
  // El segundo aviso llega cuando el pago tarda días (transferencia, adeudo).
  const cobrados = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
  if (cobrados.includes(evento.type) && evento.data.object.payment_status !== 'unpaid') {
    // Stripe puede repetir el aviso: guarda el id de la sesión (evento.data.object.id)
    // con una restricción única y entrega el pedido una sola vez.
  }
  res.sendStatus(200);
});
