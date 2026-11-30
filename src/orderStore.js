const orders = new Map();

function upsert(externalReference, payload) {
  const current = orders.get(externalReference) || {};
  const next = {
    ...current,
    ...payload,
    externalReference,
    updatedAt: new Date().toISOString(),
  };
  orders.set(externalReference, next);
  return next;
}

function get(externalReference) {
  return orders.get(externalReference);
}

const orderStore = {
  upsert,
  get,
};

module.exports = {
  orderStore,
};
