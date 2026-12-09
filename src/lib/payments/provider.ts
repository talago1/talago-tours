export interface CreatePaymentInput {
  bookingId: string;
  bookingReference: string;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
  mock?: boolean;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
}

export interface CreatePaymentResult {
  provider: string;
  providerRef: string;
  checkoutUrl: string;
}

export interface VerifyWebhookInput {
  rawBody: string;
  signature: string;
  payload: Record<string, unknown>;
}

export interface VerifyWebhookResult {
  valid: boolean;
  providerRef: string | null;
  status: 'CAPTURED' | 'FAILED' | 'PENDING';
  amountMinor: number;
  currency: string;
}

export interface RefundPaymentInput {
  providerRef: string;
  amountMinor: number;
  currency: string;
  reason?: string;
}

export interface RefundPaymentResult {
  success: boolean;
  refundRef: string | null;
  error?: string;
}

export interface PaymentGatewayProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  verifyWebhook(input: VerifyWebhookInput): VerifyWebhookResult;
  refund(input: RefundPaymentInput): Promise<RefundPaymentResult>;
}
