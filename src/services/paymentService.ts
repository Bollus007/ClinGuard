export interface CheckoutSessionResponse {
  id: string;
  url: string;
}

export const createCheckoutSession = async (userId: string, email: string, plan: 'monthly' | 'yearly' = 'monthly'): Promise<CheckoutSessionResponse> => {
  const response = await fetch('/api/payments/create-checkout-session', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId, email, plan }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create checkout session');
  }

  return response.json();
};
