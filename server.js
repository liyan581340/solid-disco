require('dotenv').config();
const express = require('express');
const path = require('path');
const { rateLimit } = require('express-rate-limit');
const { createPaymentsRouter } = require('./src/routes/payments');
const { createWebhookRouter } = require('./src/routes/webhook');
const { orderStore } = require('./src/orderStore');

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/api/config', (_req, res) => {
  res.json({ publicKey: process.env.MP_PUBLIC_KEY || '' });
});

app.use('/api/payments', createPaymentsRouter());
app.use('/api/webhooks/mercadopago', createWebhookRouter());

app.get('/api/orders/:externalReference', (req, res) => {
  const order = orderStore.get(req.params.externalReference);
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }
  return res.json(order);
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/{*any}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'checkout.html'));
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
