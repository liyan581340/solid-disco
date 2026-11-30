const crypto = require('crypto');
const express = require('express');
const { getPaymentClient, buildIdempotencyKey } = require('../mercadopago');
const { orderStore } = require('../orderStore');

function validatePayload(body) {
  if (!body || typeof body !== 'object') return 'Invalid body';
  if (!body.token) return 'token is required';
  if (!body.payment_method_id) return 'payment_method_id is required';
  if (!body.transaction_amount || Number(body.transaction_amount) <= 0) {
    return 'transaction_amount must be greater than 0';
  }
  if (!body.installments || Number(body.installments) < 1) {
    return 'installments must be at least 1';
  }
  if (!body.payer || !body.payer.email) return 'payer.email is required';
  return null;
}

function mapOrderStatus(paymentStatus) {
  if (paymentStatus === 'approved') return 'completed';
  if (paymentStatus === 'rejected') return 'failed';
  return 'pending';
}

function createPaymentsRouter() {
  const router = express.Router();

  router.post('/', async (req, res) => {
    const validationError = validatePayload(req.body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const externalReference =
      req.body.external_reference || `order-${Date.now()}-${crypto.randomUUID()}`;

    orderStore.upsert(externalReference, {
      status: 'pending',
      amount: Number(req.body.transaction_amount),
      createdAt: new Date().toISOString(),
    });

    const paymentBody = {
      transaction_amount: Number(req.body.transaction_amount),
      token: req.body.token,
      description: req.body.description || 'Transparent checkout payment',
      installments: Number(req.body.installments),
      payment_method_id: req.body.payment_method_id,
      issuer_id: req.body.issuer_id,
      payer: {
        email: req.body.payer.email,
        identification: req.body.payer.identification,
      },
      external_reference: externalReference,
    };

    try {
      const paymentClient = getPaymentClient();
      const payment = await paymentClient.create({
        body: paymentBody,
        requestOptions: {
          idempotencyKey: buildIdempotencyKey(req.header('x-idempotency-key')),
        },
      });

      const order = orderStore.upsert(externalReference, {
        paymentId: payment.id,
        status: mapOrderStatus(payment.status),
        paymentStatus: payment.status,
        paymentStatusDetail: payment.status_detail,
      });

      return res.status(201).json({
        order,
        payment: {
          id: payment.id,
          status: payment.status,
          status_detail: payment.status_detail,
          external_reference: payment.external_reference,
        },
      });
    } catch (error) {
      orderStore.upsert(externalReference, { status: 'failed' });
      return res.status(502).json({
        message: 'Failed to create payment',
        details: error.message,
      });
    }
  });

  return router;
}

module.exports = {
  createPaymentsRouter,
};
