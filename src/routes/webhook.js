const express = require('express');
const { getPaymentClient } = require('../mercadopago');
const { orderStore } = require('../orderStore');

function mapOrderStatus(paymentStatus) {
  if (paymentStatus === 'approved') return 'completed';
  if (paymentStatus === 'rejected') return 'failed';
  return 'pending';
}

function readPaymentId(req) {
  return (
    req.query?.['data.id'] ||
    req.query?.id ||
    req.body?.data?.id ||
    req.body?.id ||
    null
  );
}

function createWebhookRouter() {
  const router = express.Router();

  router.post('/', async (req, res) => {
    const paymentId = readPaymentId(req);
    if (!paymentId) {
      return res.status(200).json({ received: true });
    }

    try {
      const paymentClient = getPaymentClient();
      const payment = await paymentClient.get({ id: paymentId });
      const externalReference =
        payment.external_reference || `payment-${payment.id}`;

      const updated = orderStore.upsert(externalReference, {
        paymentId: payment.id,
        paymentStatus: payment.status,
        paymentStatusDetail: payment.status_detail,
        status: mapOrderStatus(payment.status),
        rejectionReason: payment.status === 'rejected' ? payment.status_detail : null,
      });

      return res.status(200).json({
        received: true,
        order: updated,
      });
    } catch (error) {
      return res.status(200).json({
        received: true,
        error: 'Unable to reconcile payment',
        details: error.message,
      });
    }
  });

  return router;
}

module.exports = {
  createWebhookRouter,
};
