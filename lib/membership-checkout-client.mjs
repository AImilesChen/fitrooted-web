const plans = new Set(['standard', 'plus']);

export const membershipReturnPath = plan => plans.has(plan) ? `/pricing?plan=${plan}` : null;

export async function prepareMembershipCheckout(plan, { fetcher = fetch, requestId = crypto.randomUUID() } = {}) {
  const returnPath = membershipReturnPath(plan);
  if (!returnPath) throw new Error('Choose Standard or Plus.');

  const memberResponse = await fetcher('/api/member', { cache: 'no-store' });
  if (memberResponse.status === 401) return { type: 'login', path: `/login?next=${encodeURIComponent(returnPath)}` };
  if (!memberResponse.ok) throw new Error('We could not check your account. Please try again.');
  const member = await memberResponse.json();
  if (!member.onboarded) return { type: 'setup', path: '/app' };
  if (member.entitlement?.active) return { type: 'existing', path: '/app/account?tab=membership' };
  if (!member.payments || !member.payment_test || !member.csrf) {
    throw new Error('Stripe Test checkout is temporarily unavailable. Please try again later.');
  }

  const response = await fetcher('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': member.csrf },
    body: JSON.stringify({ request_id: requestId, plan }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (result.code === 'SUBSCRIPTION_EXISTS') return { type: 'existing', path: '/app/account?tab=membership' };
    throw new Error(result.message || 'We could not open Stripe Test checkout. Please try again.');
  }
  let url;
  try { url = new URL(result.url); } catch { throw new Error('The checkout link could not be verified.'); }
  if (!result.test_mode || url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com' || url.username || url.password) {
    throw new Error('The checkout link could not be verified.');
  }
  return { type: 'checkout', url: url.href };
}
