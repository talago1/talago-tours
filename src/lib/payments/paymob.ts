import crypto from 'crypto';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGatewayProvider,
  RefundPaymentInput,
  RefundPaymentResult,
  VerifyWebhookInput,
  VerifyWebhookResult,
} from './provider';

export class PaymobProvider implements PaymentGatewayProvider {
  readonly name = 'PAYMOB';

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    if ((input.mock || process.env.PAYMOB_MOCK === 'true') && process.env.VERCEL_ENV !== 'production') {
      return {
        provider: this.name,
        providerRef: `mock-paymob-${input.bookingReference}`,
        checkoutUrl: `https://accept.paymob.com/api/acceptance/iframes/mock?merchant_order_id=${encodeURIComponent(input.bookingReference)}&amount_cents=${input.amountMinor}`,
      };
    }

    const apiKey = process.env.PAYMOB_API_KEY;
    const integrationId = process.env.PAYMOB_INTEGRATION_ID;
    const iframeId = process.env.PAYMOB_IFRAME_ID;
    if (!apiKey || !integrationId) {
      throw new Error('Paymob credentials are not configured');
    }

    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
    });
    if (!authRes.ok) throw new Error(`Paymob auth failed: HTTP ${authRes.status}`);
    const authData = (await authRes.json()) as { token?: string };
    if (!authData.token) throw new Error('Paymob auth missing token');

    const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authData.token,
        delivery_needed: false,
        amount_cents: input.amountMinor,
        currency: input.currency,
        merchant_order_id: input.idempotencyKey,
        items: [],
      }),
    });
    if (!orderRes.ok) throw new Error(`Paymob order failed: HTTP ${orderRes.status}`);
    const orderData = (await orderRes.json()) as { id: number };

    const [firstName, ...rest] = (input.customer.name || 'Guest').trim().split(/\s+/);
    const lastName = rest.join(' ') || 'Traveler';

    const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authData.token,
        amount_cents: input.amountMinor,
        expiration: 3600,
        order_id: orderData.id,
        billing_data: {
          first_name: firstName,
          last_name: lastName,
          email: input.customer.email,
          phone_number: input.customer.phone || '+1000000000',
          apartment: 'NA',
          floor: 'NA',
          street: 'NA',
          building: 'NA',
          shipping_method: 'NA',
          postal_code: 'NA',
          city: 'NA',
          country: 'NA',
          state: 'NA',
        },
        currency: input.currency,
        integration_id: Number(integrationId),
      }),
    });
    if (!keyRes.ok) throw new Error(`Paymob payment key failed: HTTP ${keyRes.status}`);
    const keyData = (await keyRes.json()) as { token?: string };
    if (!keyData.token) throw new Error('Paymob missing payment key');

    const checkoutUrl = iframeId
      ? `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${keyData.token}`
      : `https://accept.paymob.com/api/acceptance/payments/pay?payment_token=${keyData.token}`;

    return {
      provider: this.name,
      providerRef: String(orderData.id),
      checkoutUrl,
    };
  }

  verifyWebhook(input: VerifyWebhookInput): VerifyWebhookResult {
    const secret = process.env.PAYMOB_HMAC_SECRET || '';
    const obj = (input.payload.obj || input.payload) as Record<string, unknown>;
    const order = (obj.order || {}) as Record<string, unknown>;
    const sourceData = (obj.source_data || {}) as Record<string, unknown>;

    const concatenated = [
      obj.amount_cents,
      obj.created_at,
      obj.currency,
      obj.error_occured,
      obj.has_parent_transaction,
      obj.id,
      obj.integration_id,
      obj.is_3d_secure,
      obj.is_auth,
      obj.is_capture,
      obj.is_refunded,
      obj.is_standalone_payment,
      obj.is_voided,
      order.id,
      obj.owner,
      obj.pending,
      sourceData.pan,
      sourceData.sub_type,
      sourceData.type,
      obj.success,
    ]
      .map((v) => String(v ?? ''))
      .join('');

    const expected = crypto.createHmac('sha512', secret).update(concatenated).digest('hex');
    const provided = (input.signature || '').toLowerCase();
    const valid =
      Boolean(secret) &&
      expected.length === provided.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));

    const success = obj.success === true || obj.success === 'true';
    const pending = obj.pending === true || obj.pending === 'true';

    return {
      valid,
      providerRef: order.id != null ? String(order.id) : null,
      status: success ? 'CAPTURED' : pending ? 'PENDING' : 'FAILED',
      amountMinor: Number(obj.amount_cents || 0),
      currency: String(obj.currency || 'USD'),
    };
  }

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const apiKey = process.env.PAYMOB_API_KEY;
    if (!apiKey) {
      return { success: false, refundRef: null, error: 'PAYMOB_API_KEY not configured' };
    }
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
    });
    if (!authRes.ok) {
      return { success: false, refundRef: null, error: `Paymob auth failed: ${authRes.status}` };
    }
    const authData = (await authRes.json()) as { token?: string };
    const refundRes = await fetch('https://accept.paymob.com/api/acceptance/void_refund/refund', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authData.token,
        transaction_id: input.providerRef,
        amount_cents: input.amountMinor,
      }),
    });
    if (!refundRes.ok) {
      return { success: false, refundRef: null, error: `Paymob refund failed: ${refundRes.status}` };
    }
    const data = (await refundRes.json()) as { id?: number | string };
    return { success: true, refundRef: data.id != null ? String(data.id) : input.providerRef };
  }
}

export function getPaymentGatewayProvider(provider = 'PAYMOB'): PaymentGatewayProvider {
  if (provider.toUpperCase() === 'PAYMOB') {
    return new PaymobProvider();
  }
  throw new Error(`Unsupported payment provider: ${provider}`);
}
