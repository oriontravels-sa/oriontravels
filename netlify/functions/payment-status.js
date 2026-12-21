'use strict';
/* GET /.netlify/functions/payment-status?id=<stitch payment id>
   Asks Stitch what really happened. The "status" in the browser's return link is never used, because anyone can edit a link. */
const stitch = require('../lib/stitch.js');

const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
function reply(status, body) { return { statusCode: status, headers: HEADERS, body: JSON.stringify(body) }; }

exports.handler = async function (event) {
  if (event.httpMethod !== 'GET') return reply(405, { error: 'method_not_allowed' });
  const id = String((event.queryStringParameters && event.queryStringParameters.id) || '');
  if (!stitch.ID_RE.test(id)) return reply(400, { error: 'bad_id' });
  if (!stitch.isConfigured()) return reply(503, { error: 'not_configured' });

  try {
    const r = await stitch.getPaymentState(id);
    let booking = null;
    if (r.externalReference) {
      try {
        const p = JSON.parse(r.externalReference);
        if (p && p.v === 1 && typeof p.ref === 'string') {
          // Only what the confirmation page needs. No phone, no email, no notes.
          booking = { ref: String(p.ref).slice(0, 20), route: String(p.route || '').slice(0, 160), when: String(p.when || '').slice(0, 60),
                      ret: String(p.ret || '').slice(0, 60), veh: String(p.veh || '').slice(0, 60),
                      tot: Number(p.tot) || 0, dep: Number(p.dep) || 0, bal: Number(p.bal) || 0 };
        }
      } catch (e) { booking = null; }
    }
    return reply(200, { state: r.state, booking: booking });
  } catch (e) {
    console.error('payment_status_failed', String(e && e.message).slice(0, 300));
    return reply(502, { error: 'provider_error' });
  }
};
