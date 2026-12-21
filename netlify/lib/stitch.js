'use strict';
/* =====================================================================
   Stitch (stitch.money) helper used by the Netlify functions.

   Everything that depends on Stitch's API shape lives in THIS file, so if Stitch's
   sandbox tells you a field is named differently, this is the only place to change.
   The secret keys are read from Netlify environment variables and never reach the browser.
   ===================================================================== */
const crypto = require('crypto');

const TOKEN_URL = 'https://secure.stitch.money/connect/token';
const GRAPHQL_URL = 'https://api.stitch.money/graphql';

let cached = null;                                   // { token, expiresAt }

function env(name) { return String(process.env[name] || '').trim(); }

function isConfigured() {
  if (!env('STITCH_CLIENT_ID') || !env('STITCH_CLIENT_SECRET')) return false;
  if (env('STITCH_MERCHANT_ID')) return true;
  return !!(env('STITCH_BANK_ID') && env('STITCH_ACCOUNT_NUMBER') && env('STITCH_ACCOUNT_NAME'));
}

/* The public address of the site, used for the return link after payment. Never taken from the request. */
function siteUrl() {
  const u = (env('SITE_URL') || env('URL')).replace(/\/+$/, '');
  return /^https:\/\/[^\s/]+$/i.test(u) || /^http:\/\/localhost(:\d+)?$/i.test(u) ? u : '';
}

async function getToken() {
  const now = Date.now();
  if (cached && cached.expiresAt - 60000 > now) return cached.token;
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: env('STITCH_CLIENT_ID'),
    client_secret: env('STITCH_CLIENT_SECRET'),
    audience: TOKEN_URL,
    scope: 'client_paymentrequest'
  });
  const res = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) throw new Error('stitch_token_failed:' + res.status);
  cached = { token: json.access_token, expiresAt: now + (Number(json.expires_in) || 3600) * 1000 };
  return cached.token;
}

async function gql(query) {
  const token = await getToken();
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ query })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.errors && json.errors.length)) {
    const msg = json.errors && json.errors[0] && json.errors[0].message ? json.errors[0].message : 'http_' + res.status;
    const err = new Error('stitch_graphql_failed:' + String(msg).slice(0, 200));
    err.status = res.status;
    throw err;
  }
  return json.data;
}

/* Build a GraphQL literal from plain JS values. Strings are escaped; Enum() prints an unquoted enum value. */
function Enum(v) { if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v)) throw new Error('bad_enum'); return { __enum: v }; }
function lit(v) {
  if (v && v.__enum) return v.__enum;
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return '[' + v.map(lit).join(', ') + ']';
  if (v && typeof v === 'object') return '{ ' + Object.keys(v).filter(k => v[k] !== undefined).map(k => k + ': ' + lit(v[k])).join(', ') + ' }';
  throw new Error('bad_literal');
}

/* Optional extra settings from Netlify env vars. Left empty, Stitch's default (Pay by Bank / EFT) is used. */
function optionalPaymentMethods() {
  const raw = env('STITCH_PAYMENT_METHODS_JSON');
  if (!raw) return null;
  try { const o = JSON.parse(raw); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}

function beneficiaryInput() {
  if (env('STITCH_MERCHANT_ID')) return { merchantId: env('STITCH_MERCHANT_ID') };
  return { beneficiary: { bankAccount: { name: env('STITCH_ACCOUNT_NAME').slice(0, 20), bankId: Enum(env('STITCH_BANK_ID')), accountNumber: env('STITCH_ACCOUNT_NUMBER') } } };
}

/* Creates a Stitch payment request and returns { id, url }.
   p: { amount: '1392.50', payerReference, beneficiaryReference, externalReference, expireAt, payerId } */
async function createPaymentRequest(p) {
  const methods = optionalPaymentMethods();
  const input = Object.assign({
    amount: { quantity: p.amount, currency: 'ZAR' },
    payerReference: p.payerReference,
    beneficiaryReference: p.beneficiaryReference,
    externalReference: p.externalReference,
    expireAt: p.expireAt
  }, beneficiaryInput());
  if (methods) { input.paymentMethods = methods; if (p.payerId) input.payerInformation = { payerId: p.payerId }; }
  const send = (inp) => gql('mutation { clientPaymentInitiationRequestCreate(input: ' + lit(inp) + ') { paymentInitiationRequest { id url } } }');
  let data;
  try { data = await send(input); }
  catch (e) {
    // Stitch's docs don't spell out the exact format of expireAt. If Stitch rejects it, retry once without it
    // (the payment then uses Stitch's own default expiry) rather than failing the customer's booking.
    if (input.expireAt && /expireAt|\bDate\b/i.test(String(e && e.message))) { delete input.expireAt; data = await send(input); }
    else throw e;
  }
  const r = data && data.clientPaymentInitiationRequestCreate && data.clientPaymentInitiationRequestCreate.paymentInitiationRequest;
  if (!r || !r.id || !r.url) throw new Error('stitch_create_unexpected_response');
  return { id: r.id, url: r.url };
}

function mapState(typename) {
  const t = String(typename || '');
  if (/complete/i.test(t)) return 'completed';
  if (/pending/i.test(t)) return 'pending';
  if (/cancel/i.test(t)) return 'cancelled';
  if (/expire/i.test(t)) return 'expired';
  return 'unknown';
}

const ID_RE = /^[A-Za-z0-9+/=_-]{8,300}$/;

/* Asks Stitch for the real state of a payment. The ?status= in the browser's return link is NEVER used. */
async function getPaymentState(id) {
  if (!ID_RE.test(id)) throw new Error('bad_id');
  const data = await gql('query { node(id: ' + JSON.stringify(id) + ') { ... on PaymentInitiationRequest { id state { __typename } } } }');
  const node = data && data.node;
  if (!node || !node.state) return { state: 'unknown', externalReference: null };
  let externalReference = null;
  try {                                               // best effort: not all accounts/fields may allow this
    const d2 = await gql('query { node(id: ' + JSON.stringify(id) + ') { ... on PaymentInitiationRequest { externalReference } } }');
    externalReference = d2 && d2.node && d2.node.externalReference ? String(d2.node.externalReference) : null;
  } catch (e) { externalReference = null; }
  return { state: mapState(node.state.__typename), externalReference };
}

/* Svix signature check for Stitch webhooks. rawBody is the exact request body (Buffer). */
function verifySvix(headers, rawBody, secret, nowMs, toleranceSec) {
  const h = {};
  Object.keys(headers || {}).forEach(k => { h[k.toLowerCase()] = headers[k]; });
  const id = h['svix-id'], ts = h['svix-timestamp'], sigHeader = h['svix-signature'];
  if (!id || !ts || !sigHeader || !secret) return false;
  const t = parseInt(ts, 10);
  if (!isFinite(t) || Math.abs((nowMs == null ? Date.now() : nowMs) / 1000 - t) > (toleranceSec || 300)) return false;
  const key = Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64');
  const expected = crypto.createHmac('sha256', key).update(Buffer.concat([Buffer.from(id + '.' + ts + '.'), rawBody])).digest();
  const parts = String(sigHeader).split(' ');
  for (const part of parts) {
    const i = part.indexOf(',');
    if (i < 0 || part.slice(0, i) !== 'v1') continue;
    let got;
    try { got = Buffer.from(part.slice(i + 1), 'base64'); } catch (e) { continue; }
    if (got.length === expected.length && crypto.timingSafeEqual(got, expected)) return true;
  }
  return false;
}

function resetTokenCache() { cached = null; }

module.exports = { env, isConfigured, siteUrl, getToken, gql, lit, Enum, createPaymentRequest, getPaymentState, mapState, verifySvix, resetTokenCache, ID_RE };
