'use strict';
/* POST /.netlify/functions/stitch-webhook
   Stitch tells us here when a payment finishes. This is the trusted record that a deposit was paid.
   The signature (Svix) is checked first; anything unsigned is rejected. */
const stitch = require('../lib/stitch.js');

function reply(status, body) { return { statusCode: status, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }; }

function digitsFromAmount(a) {
  const m = /-?\d+(?:\.\d+)?/.exec(typeof a === 'string' ? a : JSON.stringify(a || ''));
  return m ? Number(m[0]) : null;
}

/* Sends the paid-booking details to Orion through a Netlify Form named "paid-booking" (see SETUP.md). */
async function notifyOrion(pack, paymentId, amountWarning) {
  const base = stitch.siteUrl();
  if (!base) throw new Error('no_site_url');
  const details = (amountWarning ? 'WARNING: ' + amountWarning + '\n\n' : '') + String(pack.msg || '');
  const body = new URLSearchParams({
    'form-name': 'paid-booking', reference: String(pack.ref), payment_id: String(paymentId), deposit_paid: String(pack.dep), balance_due: String(pack.bal), details: details
  });
  const res = await fetch(base + '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
  if (!res.ok && res.status !== 302 && res.status !== 303) throw new Error('form_post_' + res.status);
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'method_not_allowed' });
  const secret = stitch.env('STITCH_WEBHOOK_SECRET');
  if (!secret) return reply(503, { error: 'not_configured' });

  const rawBuf = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64') : Buffer.from(event.body || '', 'utf8');
  if (!stitch.verifySvix(event.headers, rawBuf, secret)) return reply(401, { error: 'bad_signature' });

  let payload;
  try { payload = JSON.parse(rawBuf.toString('utf8')); } catch (e) { return reply(400, { error: 'bad_json' }); }
  const node = payload && payload.data && payload.data.client && payload.data.client.paymentInitiationRequests && payload.data.client.paymentInitiationRequests.node;
  if (!node) return reply(200, { ok: true, ignored: 'no_payment_node' });

  const stateText = typeof node.state === 'string' ? node.state : JSON.stringify(node.state || '');
  if (stitch.mapState(stateText) !== 'completed') {
    console.log('payment_event', node.id, stitch.mapState(stateText));
    return reply(200, { ok: true, ignored: 'not_completed' });
  }

  let pack = null;
  try { pack = JSON.parse(node.externalReference); } catch (e) { pack = null; }
  if (!pack || pack.v !== 1 || !pack.ref) {
    console.error('PAID_UNMATCHED', node.id);                    // a completed payment we did not create: needs a human look
    return reply(200, { ok: true, ignored: 'unmatched' });
  }

  const paid = digitsFromAmount(node.amount);
  const warning = (paid !== null && Math.abs(paid - Number(pack.dep)) > 0.01) ? 'Amount reported by Stitch (' + paid + ') differs from the deposit (' + pack.dep + '). Check the Stitch dashboard before confirming.' : '';
  console.log('PAID_BOOKING', pack.ref, node.id, 'deposit', pack.dep, warning ? 'AMOUNT_WARNING' : '');
  try { await notifyOrion(pack, node.id, warning); }
  catch (e) { console.error('PAID_BOOKING_UNNOTIFIED', pack.ref, node.id, String(e && e.message).slice(0, 200)); }
  return reply(200, { ok: true });
};
