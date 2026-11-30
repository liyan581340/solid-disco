# solid-disco

Node.js + MercadoPago transparent checkout sample for credit-card payments.

## Prerequisites

- Node.js 18+
- MercadoPago credentials:
  - `MP_ACCESS_TOKEN` (backend)
  - `MP_PUBLIC_KEY` (frontend)

## Setup

1. Copy environment template:

   ```bash
   cp .env.example .env
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Run:

   ```bash
   npm start
   ```

4. Open `http://localhost:3000`.

## API

- `POST /api/payments`
  - Creates a MercadoPago credit-card payment (`/v1/payments`)
  - Uses `x-idempotency-key` for idempotent retries
  - Tracks local order status (`pending`, `completed`, `failed`)

- `POST /api/webhooks/mercadopago`
  - Receives webhook notifications
  - Fetches payment status from MercadoPago API and reconciles local order state

- `GET /api/orders/:externalReference`
  - Returns in-memory order snapshot for demo purposes

## Security notes

- Card data is tokenized in MercadoPago JS SDK before reaching backend.
- Server avoids storing card number and CVV.
- Keep `.env` out of source control.