'use strict';
/* POST /.netlify/functions/create-payment
   Re-prices the booking on the server from the SAME pricing file the website uses, then asks Stitch
   for a payment request for the 50% deposit. The browser never decides the amount. */
const crypto = require('crypto');
const engine = require('../../public/transfer-engine.js');
const stitch = require('../lib/stitch.js');

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
function reply(status, body) { return { statusCode: status, headers: JSON_HEADERS, body: JSON.stringify(body) }; }

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';        // no 0/O/1/I
function newReference() {
  const bytes = crypto.randomBytes(8);
  let s = 'OT';
  for (let i = 0; i < 8; i++) s += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return s;                                                      // 10 characters, fits Stitch's 12-character payer reference
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'method_not_allowed' });
  const ct = String((event.headers && (event.headers['content-type'] || event.headers['Content-Type'])) || '');
  if (!/^application\/json/i.test(ct)) return reply(415, { error: 'unsupported_media_type' });   // also blocks cross-site form posts
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');
  if (raw.length > 8000) return reply(413, { error: 'too_large' });

  let input;
  try { input = JSON.parse(raw); } catch (e) { return reply(400, { error: 'bad_json' }); }
  if (!input || typeof input !== 'object') return reply(400, { error: 'bad_request' });

  const C = engine.TRANSFER_CONFIG;
  if (!C.onlinePayment || C.onlinePayment.enabled !== true) return reply(403, { error: 'online_payment_disabled' });
  if (!stitch.isConfigured() || !stitch.siteUrl()) return reply(503, { error: 'not_configured' });

  const catId = String(input.catId || '');
  const state = engine.txSanitizeState(input.state);
  const ev = engine.txEvaluate(state, catId);

  if (ev.mode !== 'priced' || !ev.cat || !ev.quote) return reply(422, { error: 'not_payable_online', message: 'This journey needs a custom quotation, so it can\u2019t be paid online.' });
  if (ev.problems.length) return reply(422, { error: 'invalid_booking', message: ev.problems[0] + '.' });
  if (ev.flags.some(f => /detour/i.test(f))) return reply(422, { error: 'not_payable_online', message: 'A special detour needs a custom quotation, so it can\u2019t be paid online.' });

  const q = ev.quote;
  const expTotal = Number(input.expectedTotal), expDeposit = Number(input.expectedDeposit);
  if (!isFinite(expTotal) || !isFinite(expDeposit) || Math.abs(expTotal - q.total) > 0.001 || Math.abs(expDeposit - q.deposit) > 0.001) {
    return reply(409, { error: 'price_mismatch' });
  }

  const ref = newReference();
  const pack = engine.txPackBooking(ev, ref);
  const externalReference = JSON.stringify(pack);
  if (externalReference.length > 4000) return reply(422, { error: 'invalid_booking', message: 'Your notes are too long. Please shorten them.' });

  try {
    const created = await stitch.createPaymentRequest({
      amount: q.deposit.toFixed(2),
      payerReference: ref,
      beneficiaryReference: ('Orion ' + ref).slice(0, 20),
      externalReference: externalReference,
      expireAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      payerId: crypto.createHash('sha256').update(engine.txPhoneDigits(state.phone)).digest('hex').slice(0, 32)
    });
    const back = stitch.siteUrl() + '/booking/thanks.html';
    const url = created.url + (created.url.indexOf('?') >= 0 ? '&' : '?') + 'redirect_uri=' + encodeURIComponent(back);
    console.log('payment_created', ref, created.id, q.deposit.toFixed(2));
    return reply(200, { url: url, id: created.id, reference: ref, deposit: q.deposit });
  } catch (e) {
    console.error('payment_create_failed', ref, String(e && e.message).slice(0, 300));      // never logs keys or customer details
    return reply(502, { error: 'provider_error', message: 'We couldn\u2019t start the payment. Please try again in a moment, or request your booking on WhatsApp.' });
  }
};
