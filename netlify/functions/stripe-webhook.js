const https = require('https');
const crypto = require('crypto');

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
// New-style secret key (sb_secret_...) preferred; legacy names still accepted during the switch.
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

// Plans the database understands (consume_ai_action in supabase/migrations).
const PLANS = ['starter', 'pro', 'firm', 'enterprise'];
// Used only when a Payment Link carries no `plan` metadata: monthly price before tax, in pence.
const PLAN_BY_PRICE_PENCE = { 4900: 'starter', 14900: 'pro', 29900: 'firm' };

// Verify Stripe webhook signature
function verifyStripeSignature(payload, sigHeader, secret) {
  if (!secret || !sigHeader) return false; // no secret or no signature: never trust the event
  try {
    const parts = sigHeader.split(',').reduce((acc, part) => {
      const [k, v] = part.split('=');
      acc[k] = v;
      return acc;
    }, {});
    const timestamp = parts['t'];
    const sig = parts['v1'];
    const signed = `${timestamp}.${payload}`;
    const expected = crypto.createHmac('sha256', secret).update(signed).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'));
  } catch (e) {
    return false;
  }
}

// Call Supabase (REST and Auth admin) with the service key
function supabaseRequest(method, path, body, extraHeaders) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const req = https.request({
      hostname: 'wyribnzwosqzfnhomhig.supabase.co',
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        // sb_secret_ keys are not JWTs: send them in apikey only. Legacy JWT keys need the Bearer header too.
        ...(String(SUPABASE_SERVICE_KEY || '').startsWith('sb_') ? {} : { 'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}` }),
        'apikey': SUPABASE_SERVICE_KEY,
        ...(extraHeaders || {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(d) }); }
        catch (e) { resolve({ status: res.statusCode, data: d }); }
      });
    });
    req.on('error', e => resolve({ status: 500, data: { error: e.message } }));
    if (data) req.write(data);
    req.end();
  });
}

// The plan the customer bought: the Payment Link's `plan` metadata, else the price paid.
function planFromSession(session) {
  const fromMeta = String((session.metadata && session.metadata.plan) || '').trim().toLowerCase();
  if (PLANS.includes(fromMeta)) return fromMeta;
  return PLAN_BY_PRICE_PENCE[session.amount_subtotal] || null;
}

// The dashboard and the AI usage limits read payment status from the profiles table,
// so that is where it is recorded. Returns how many rows changed; throws if the call fails.
async function updateProfiles(filter, fields) {
  const res = await supabaseRequest('PATCH', `/rest/v1/profiles?${filter}`, fields, { Prefer: 'return=representation' });
  if (res.status < 200 || res.status >= 300 || !Array.isArray(res.data)) {
    throw new Error(`profiles update failed (${res.status})`);
  }
  return res.data.length;
}

// Supabase's admin user list cannot filter by email, so look the payer up in profiles.
async function findProfileIdByEmail(email) {
  const res = await supabaseRequest('GET', `/rest/v1/profiles?select=id&email=eq.${encodeURIComponent(String(email).trim().toLowerCase())}&limit=1`, null);
  if (res.status !== 200 || !Array.isArray(res.data)) throw new Error(`profiles lookup failed (${res.status})`);
  return res.data[0] ? res.data[0].id : null;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const sig = event.headers['stripe-signature'];
  const payload = event.body;

  // Without a signing secret anyone could post a fake "payment completed" event,
  // so refuse everything until it is set. 500 (not 4xx) so Stripe shows the failure and retries.
  if (!STRIPE_WEBHOOK_SECRET) {
    console.error('STRIPE_WEBHOOK_SECRET is not set; refusing the webhook');
    return { statusCode: 500, body: 'Webhook not configured' };
  }

  // Verify signature
  if (!verifyStripeSignature(payload, sig, STRIPE_WEBHOOK_SECRET)) {
    console.error('Stripe signature verification failed');
    return { statusCode: 400, body: 'Invalid signature' };
  }

  let stripeEvent;
  try {
    stripeEvent = JSON.parse(payload);
  } catch (e) {
    return { statusCode: 400, body: 'Invalid JSON' };
  }

  console.log('Stripe event:', stripeEvent.type);

  // A database failure answers 500 so Stripe retries the event; without that a
  // paying customer could stay locked out after one transient error.
  try {
    // Handle checkout completed
    if (stripeEvent.type === 'checkout.session.completed') {
      const session = stripeEvent.data.object;
      const email = session.customer_details && session.customer_details.email;

      if (!email) {
        console.error('No email in session');
        return { statusCode: 200, body: 'OK - no email' };
      }

      const userId = await findProfileIdByEmail(email);
      if (!userId) {
        console.error('No profile for the email on checkout session', session.id);
        return { statusCode: 200, body: 'OK - user not found' };
      }

      const plan = planFromSession(session);
      const customerId = typeof session.customer === 'string' ? session.customer : null;

      const changed = await updateProfiles(`id=eq.${encodeURIComponent(userId)}`, {
        plan_active: true,
        ...(plan ? { plan } : {}),
        ...(customerId ? { stripe_customer_id: customerId } : {})
      });
      if (!changed) throw new Error('no profile row updated for ' + userId);

      if (!plan) console.error('Plan activated but no plan recognised for session', session.id, '- check the Payment Link metadata');
      console.log('Plan activated for user', userId, plan || '(plan unchanged)');
    }

    // Handle subscription cancelled
    if (stripeEvent.type === 'customer.subscription.deleted') {
      const subscription = stripeEvent.data.object;
      const customerId = typeof subscription.customer === 'string' ? subscription.customer : null;
      let changed = 0;

      // The customer id was saved on the profile at checkout.
      if (customerId) {
        changed = await updateProfiles(`stripe_customer_id=eq.${encodeURIComponent(customerId)}`, { plan_active: false });
      }
      // Older subscriptions that carry the customer's email in their metadata.
      if (!changed) {
        const email = subscription.metadata && subscription.metadata.email;
        const userId = email ? await findProfileIdByEmail(email) : null;
        if (userId) changed = await updateProfiles(`id=eq.${encodeURIComponent(userId)}`, { plan_active: false });
      }

      if (changed) console.log('Plan deactivated for customer', customerId);
      else console.error('Subscription ended but no matching profile for customer', customerId);
    }
  } catch (e) {
    console.error('Webhook processing failed:', e.message);
    return { statusCode: 500, body: 'Processing failed' };
  }

  return { statusCode: 200, body: JSON.stringify({ received: true }) };
};
