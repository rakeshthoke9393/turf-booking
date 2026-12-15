export function checkoutSignatureOk(orderId: string, paymentId: string, signature: string, secret: string): boolean;
export function webhookSignatureOk(rawBody: string, signature: string, secret: string): boolean;
export function createOrder(o: { keyId: string; keySecret: string; amount: number; receipt: string; notes?: Record<string, string> }): Promise<{ id: string; amount: number }>;
