const crypto = require('crypto');
const { MercadoPagoConfig, Payment } = require('mercadopago');

function getClient() {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error('MP_ACCESS_TOKEN is required');
  }

  return new MercadoPagoConfig({
    accessToken,
    options: {
      timeout: Number(process.env.MP_TIMEOUT_MS || 5000),
    },
  });
}

function getPaymentClient() {
  return new Payment(getClient());
}

function buildIdempotencyKey(inputKey) {
  if (inputKey && typeof inputKey === 'string') {
    return inputKey;
  }
  return crypto.randomUUID();
}

module.exports = {
  getPaymentClient,
  buildIdempotencyKey,
};
