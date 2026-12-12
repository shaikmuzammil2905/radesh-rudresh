import Razorpay from 'razorpay';
import crypto from 'crypto';

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_live_UB75wzDTpduieP';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keySecret) {
    throw new Error('RAZORPAY_KEY_SECRET is not configured in environment variables.');
  }
  return { keyId, keySecret };
}

export function getRazorpayInstance(): Razorpay {
  const { keyId, keySecret } = getRazorpayCredentials();
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

export async function createRazorpayOrder(amountInRupees: number, receipt: string, notes: Record<string, string> = {}) {
  const razorpayInstance = getRazorpayInstance();
  const options = {
    amount: Math.round(amountInRupees * 100), // amount in paise
    currency: 'INR',
    receipt: receipt.slice(0, 40),
    notes: {
      platform: 'Radhesh & Rudresh Infra Developers',
      ...notes,
    },
  };

  const order = await razorpayInstance.orders.create(options);
  return order;
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  razorpaySignature: string
): boolean {
  const { keySecret } = getRazorpayCredentials();
  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generatedSignature === razorpaySignature;
}
