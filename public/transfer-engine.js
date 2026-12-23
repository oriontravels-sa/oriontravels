/* =====================================================================
   ORION PRIVATE TRANSFERS: central pricing configuration and engine

   This is the ONE place transfer prices, charges, deposit, policy text,
   capacities and availability live. The booking page AND the payment
   server functions both load this exact file, so the price a customer
   sees is always re-checked against the same numbers before payment.

   Edit TRANSFER_CONFIG below, save, and publish. Tour prices are separate
   (see TOURS in index.html) and are never read from here.
   ===================================================================== */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  else { for (var k in api) { if (Object.prototype.hasOwnProperty.call(api, k)) root[k] = api[k]; } }
})(typeof window !== 'undefined' ? window : this, function () {

var TRANSFER_CONFIG = {
  currency: 'ZAR',
  contact: { whatsapp: '27637155259', email: 'info@oriontravels.co.za' },
  timeZone: 'Africa/Johannesburg',

  airport: {
    name: 'Cape Town International Airport',
    aliases: ['cape town international airport', 'cape town international', 'cape town airport',
              'ct international airport', 'cape town intl airport', 'cpt airport', 'cpt']
  },

  /* Online deposit payment through Stitch. Leave enabled:false until Stitch is
     set up (see SETUP.md). While false, customers send a WhatsApp or email request
     and the page tells them a deposit is needed to confirm. */
  onlinePayment: { enabled: false, provider: 'Stitch', endpoint: '/.netlify/functions/create-payment' },

  depositPercent: 50,                        // paid online to confirm the booking
  returnDiscountPercent: 5,                  // applied once, to the combined transfer fares only
  afterHours: { fee: 250, fromMinute: 20 * 60, toMinute: 5 * 60 + 59 },  // pickup 20:00 to 05:59, per pickup
  additionalStopFee: 150,                    // per stop
  waitingFeePerHour: { sedan: 450, suv: 500, van: 550 },                 // per additional hour, by vehicle
  freeAirportWaitingMinutes: 60,             // after scheduled flight arrival
  limits: { maxStops: 5, maxWaitingHours: 12, maxLuggage: 20, maxChildSeats: 4 },

  /* Wording shown to customers. CONFIRM THESE WITH ORION before going live. */
  policy: {
    cancellationHours: 24,
    heading: 'Deposit and cancellation',
    lines: [
      'A 50% deposit is paid online to secure your booking.',
      'Cancel at least 24 hours before your pickup time and your deposit is refunded in full.',
      'Cancellations less than 24 hours before pickup are not refundable.',
      'To cancel or change a booking, message Orion on WhatsApp with your booking reference.'
    ],
    balanceText: 'The remaining 50% is settled with Orion on or before your pickup, as confirmed in your booking confirmation.',
    shortCancel: 'Free cancellation up to 24 hours before pickup.'
  },

  /* Luggage check. PLACEHOLDER VALUES, confirm with Orion.
     A large suitcase counts as 2 points and a small bag as 1. If the total is above
     a category's luggageCapacity the booking is flagged for manual confirmation
     (it is never refused and the price does not change). */
  luggagePoints: { large: 2, small: 1 },

  /* Vehicle categories shown to customers. Premium Passenger Van is one category
     with one price; the Staria and Transporter share it. A model is only offered
     when the group fits within its own maxPassengers, so a Staria is never offered
     for 8 or 9 passengers. Set available:false to take a category or model offline. */
  categories: [
    { id: 'sedan', name: 'Executive Sedan', maxPassengers: 3, available: true, luggageCapacity: 4,
      models: [{ name: 'BMW 5 Series', maxPassengers: 3, available: true }],
      description: 'A refined chauffeur experience for couples, business travellers and small groups. Ideal for private airport transfers, executive travel and premium sightseeing.',
      bestFor: ['Airport transfers', 'Business travel', 'Couples', 'Individual travellers', 'Private point-to-point transportation'] },
    { id: 'suv', name: 'Executive SUV', maxPassengers: 3, available: true, luggageCapacity: 6,
      models: [{ name: 'BMW X3', maxPassengers: 3, available: true }],
      description: 'Enjoy additional space, comfort and versatility in a premium SUV. Perfect for private transfers, families and travellers seeking a more spacious chauffeur experience.',
      bestFor: ['Business travellers', 'VIP clients', 'Couples', 'Premium airport transfers', 'Customers wanting additional comfort and space'] },
    { id: 'van', name: 'Premium Passenger Van', maxPassengers: 9, available: true, luggageCapacity: 10,
      models: [{ name: 'Hyundai Staria', maxPassengers: 7, available: true },
               { name: 'VW Transporter', maxPassengers: 9, available: true }],
      description: 'Spacious and practical group transportation, ideal for families, airport transfers, larger groups and multi-day tours. Travel together in comfort with dedicated private transportation.',
      bestFor: ['Families', 'Airport transfers', 'Small and large groups', 'Tour groups', 'Customers travelling with additional luggage'] }
  ],

  /* Approved one-way airport transfer prices in ZAR, per vehicle (not per passenger).
     `names` are what customers pick; `aliases` are extra spellings recognised when a
     customer types their own location. Names that share a row share one price. */
  zones: [
    { id: 'cbd',   label: 'Cape Town CBD / City Centre', names: ['Cape Town CBD'],
      aliases: ['cape town cbd', 'cape town city centre', 'cape town city center', 'city centre', 'city center', 'cbd', 'cape town central'],
      prices: { sedan: 850, suv: 1050, van: 1250 } },
    { id: 'va',    label: 'V&A Waterfront', names: ['V&A Waterfront'],
      aliases: ['v&a waterfront', 'v&a', 'va waterfront', 'waterfront', 'victoria and alfred waterfront', 'victoria & alfred waterfront'],
      prices: { sedan: 850, suv: 1050, van: 1250 } },
    { id: 'gpsp',  label: 'Green Point / Sea Point', names: ['Green Point', 'Sea Point'],
      aliases: ['green point', 'greenpoint', 'sea point', 'seapoint'],
      prices: { sedan: 950, suv: 1150, van: 1350 } },
    { id: 'cbcl',  label: 'Camps Bay / Clifton', names: ['Camps Bay', 'Clifton'],
      aliases: ['camps bay', 'campsbay', 'clifton'],
      prices: { sedan: 1050, suv: 1350, van: 1550 } },
    { id: 'hout',  label: 'Hout Bay', names: ['Hout Bay'],
      aliases: ['hout bay', 'houtbay'],
      prices: { sedan: 1150, suv: 1450, van: 1650 } },
    { id: 'const', label: 'Constantia', names: ['Constantia'],
      aliases: ['constantia'],
      prices: { sedan: 1000, suv: 1250, van: 1450 } },
    { id: 'blou',  label: 'Bloubergstrand', names: ['Bloubergstrand'],
      aliases: ['bloubergstrand', 'blouberg strand', 'blouberg'],
      prices: { sedan: 1050, suv: 1350, van: 1550 } },
    { id: 'stel',  label: 'Stellenbosch', names: ['Stellenbosch'],
      aliases: ['stellenbosch'],
      prices: { sedan: 1350, suv: 1650, van: 1950 } },
    { id: 'sw',    label: 'Somerset West', names: ['Somerset West'],
      aliases: ['somerset west'],
      prices: { sedan: 1250, suv: 1550, van: 1850 } },
    { id: 'paarl', label: 'Paarl', names: ['Paarl'],
      aliases: ['paarl'],
      prices: { sedan: 1650, suv: 1950, van: 2450 } },
    { id: 'fran',  label: 'Franschhoek', names: ['Franschhoek'],
      aliases: ['franschhoek'],
      prices: { sedan: 1850, suv: 2150, van: 2650 } },
    { id: 'herm',  label: 'Hermanus', names: ['Hermanus'],
      aliases: ['hermanus'],
      prices: { sedan: 2750, suv: 3150, van: 3850 } }
  ],

  inclusions: [
    'Professional private chauffeur',
    'Air-conditioned vehicle',
    'Private door-to-door transportation',
    'Complimentary bottled water',
    'Standard luggage assistance',
    'Airport flight monitoring',
    'Airport meet-and-greet',
    'Complimentary airport waiting time of up to 60 minutes after scheduled flight arrival'
  ]
};

/* ---------------------------- helpers (no DOM) ---------------------------- */

function txNormalize(s) {
  return ' ' + String(s == null ? '' : s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
}

function txContainsAlias(text, aliases) {
  var n = txNormalize(text);
  for (var i = 0; i < aliases.length; i++) {
    if (n.indexOf(txNormalize(aliases[i])) !== -1) return true;
  }
  return false;
}

function txMoney(n) {
  var neg = n < 0, v = Math.abs(n);
  var s = (Math.round(v * 100) % 100 === 0) ? String(Math.round(v)) : v.toFixed(2);
  var parts = s.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '\u2212' : '') + 'R' + parts.join('.');
}

function txCategoryById(id) {
  for (var i = 0; i < TRANSFER_CONFIG.categories.length; i++) if (TRANSFER_CONFIG.categories[i].id === id) return TRANSFER_CONFIG.categories[i];
  return null;
}

function txZoneByName(name) {
  var zs = TRANSFER_CONFIG.zones;
  for (var i = 0; i < zs.length; i++) for (var j = 0; j < zs[i].names.length; j++) if (zs[i].names[j] === name) return zs[i];
  return null;
}

function txPlaceNames() {
  var out = [];
  TRANSFER_CONFIG.zones.forEach(function (z) { z.names.forEach(function (n) { out.push(n); }); });
  return out;
}

/* Lowest one-way price in a category across all approved destinations ("From Rxxx"). */
function txFromPrice(catId) {
  var min = null;
  TRANSFER_CONFIG.zones.forEach(function (z) { var p = z.prices[catId]; if (min === null || p < min) min = p; });
  return min;
}

function txMaxGroup() {
  var m = 0;
  TRANSFER_CONFIG.categories.forEach(function (c) { if (c.maxPassengers > m) m = c.maxPassengers; });
  return m;
}

/* Additional waiting rate for one vehicle category, per hour. */
function txWaitingRate(catId) { return TRANSFER_CONFIG.waitingFeePerHour[catId]; }

function txPad(n) { return (n < 10 ? '0' : '') + n; }

/* Today's date and the current minute in Cape Town, whatever the visitor's own time zone is. */
function txNowSA() {
  var parts = {};
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: TRANSFER_CONFIG.timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return { date: parts.year + '-' + parts.month + '-' + parts.day, minutes: (+parts.hour) * 60 + (+parts.minute) };
  } catch (e) {
    var d = new Date(Date.now() + 2 * 3600 * 1000);       // Cape Town is UTC+2 year-round
    return { date: d.getUTCFullYear() + '-' + txPad(d.getUTCMonth() + 1) + '-' + txPad(d.getUTCDate()), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
}

var TX_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
var TX_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function txFmtDate(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return '';
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return TX_DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + TX_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

function txPlural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

/* Zones whose name or alias appears as a whole phrase in the text. */
function txFindZones(text) {
  var found = [];
  TRANSFER_CONFIG.zones.forEach(function (z) {
    if (txContainsAlias(text, z.aliases.concat(z.names))) found.push(z);
  });
  return found;
}

function txIsAirportText(text) { return txContainsAlias(text, TRANSFER_CONFIG.airport.aliases); }

/* sel: '', '__airport', '__other' or a destination name. Returns the place kind. */
function txResolvePlace(sel, other) {
  if (!sel) return { kind: 'empty' };
  if (sel === '__airport') return { kind: 'airport', label: TRANSFER_CONFIG.airport.name };
  if (sel === '__other') {
    var t = String(other || '').trim();
    if (!t) return { kind: 'empty', other: true };
    if (txIsAirportText(t)) return { kind: 'airport', label: TRANSFER_CONFIG.airport.name, typed: t };
    var zs = txFindZones(t);
    if (zs.length === 1) return { kind: 'zone', zone: zs[0], label: t, typed: t };
    return { kind: 'unknown', label: t, ambiguous: zs.length > 1 };
  }
  var z = txZoneByName(sel);
  if (z) return { kind: 'zone', zone: z, label: sel };
  return { kind: 'unknown', label: sel };
}

/* A fixed price exists only for airport <-> approved destination. Everything else is a custom quotation. */
function txResolveRoute(p, d) {
  if (p.kind === 'empty' || d.kind === 'empty') return { status: 'incomplete' };
  if (p.kind === 'airport' && d.kind === 'airport') return { status: 'invalid', reason: 'same-airport' };
  if (p.kind === 'airport' && d.kind === 'zone') return { status: 'priced', zone: d.zone, direction: 'arrival' };
  if (p.kind === 'zone' && d.kind === 'airport') return { status: 'priced', zone: p.zone, direction: 'departure' };
  if (p.kind === 'airport' || d.kind === 'airport') return { status: 'quote', reason: 'unlisted-location' };
  return { status: 'quote', reason: 'not-airport' };
}

function txParseTime(t) {
  var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
  if (!m) return null;
  var h = +m[1], mi = +m[2];
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

function txIsAfterHours(t) {
  var m = txParseTime(t);
  if (m === null) return false;
  var a = TRANSFER_CONFIG.afterHours;
  return m >= a.fromMinute || m <= a.toMinute;
}

function txClampInt(v, min, max) {
  var n = parseInt(v, 10);
  if (isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/* Passenger count: whole number of 1 or more, otherwise null. */
function txParsePassengers(v) {
  if (String(v).trim() === '' || !/^\d+$/.test(String(v).trim())) return null;
  var n = parseInt(v, 10);
  return n >= 1 ? n : null;
}

function txPhoneDigits(v) { return String(v || '').replace(/\D+/g, ''); }
function txValidPhone(v) { var d = txPhoneDigits(v); return d.length >= 9 && d.length <= 15; }
function txValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }

function txStr(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max); }
function txDateStr(v) { var s = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
function txTimeStr(v) { var s = String(v || ''); return txParseTime(s) === null ? '' : s.slice(0, 5); }

/* Turns raw form values (from the page OR from the server request) into one clean, bounded state object. */
function txSanitizeState(raw) {
  raw = raw || {};
  var L = TRANSFER_CONFIG.limits;
  return {
    pickupSel: txStr(raw.pickupSel, 80), pickupOther: txStr(raw.pickupOther, 120),
    dropSel: txStr(raw.dropSel, 80), dropOther: txStr(raw.dropOther, 120),
    trip: raw.trip === 'return' ? 'return' : 'oneway',
    date: txDateStr(raw.date), time: txTimeStr(raw.time), rdate: txDateStr(raw.rdate), rtime: txTimeStr(raw.rtime),
    pax: txParsePassengers(raw.pax == null ? '' : raw.pax),
    large: txClampInt(raw.large, 0, L.maxLuggage), small: txClampInt(raw.small, 0, L.maxLuggage),
    seats: txClampInt(raw.seats, 0, L.maxChildSeats),
    stopsOut: txClampInt(raw.stopsOut, 0, L.maxStops), waitOut: txClampInt(raw.waitOut, 0, L.maxWaitingHours),
    stopsRet: txClampInt(raw.stopsRet, 0, L.maxStops), waitRet: txClampInt(raw.waitRet, 0, L.maxWaitingHours),
    detour: raw.detour === true || raw.detour === 'true',
    name: txStr(raw.name, 60), phone: txStr(raw.phone, 30), email: txStr(raw.email, 80),
    flight: txStr(raw.flight, 20), notes: txStr(raw.notes, 300)
  };
}

/* Can this category take this group? Also reports which vehicles could be allocated and whether luggage needs a manual check. */
function txCategoryStatus(cat, pax, large, small) {
  var res = { state: 'ok', message: '', vehicles: [], luggageFlag: false };
  if (!cat.available) { res.state = 'unavailable'; res.message = 'Currently unavailable'; return res; }
  if (pax === null) { res.state = 'needpax'; res.message = 'Enter the number of passengers'; return res; }
  if (pax > cat.maxPassengers) { res.state = 'toomany'; res.message = 'Seats up to ' + cat.maxPassengers + ' passengers'; return res; }
  res.vehicles = cat.models.filter(function (m) { return m.available && pax <= m.maxPassengers; }).map(function (m) { return m.name; });
  if (!res.vehicles.length) { res.state = 'unavailable'; res.message = 'No vehicle currently available for this group size'; return res; }
  var pts = (large || 0) * TRANSFER_CONFIG.luggagePoints.large + (small || 0) * TRANSFER_CONFIG.luggagePoints.small;
  res.luggageFlag = pts > cat.luggageCapacity;
  return res;
}

/* Price a priced route. Prices come straight from the zone table, never rounded or adjusted.
   o: { tripType, time, rtime, stopsOut, waitOut, stopsRet, waitRet, seats, detour } */
function txComputeQuote(zone, cat, o) {
  var C = TRANSFER_CONFIG;
  var base = zone.prices[cat.id];
  var isReturn = o.tripType === 'return';
  var q = { base: base, isReturn: isReturn, fares: [], faresTotal: 0, discountPercent: 0, discount: 0, charges: [], chargesTotal: 0, notes: [], total: 0,
            depositPercent: C.depositPercent, deposit: 0, balance: 0, waitingRate: txWaitingRate(cat.id) };

  q.fares.push({ label: isReturn ? 'Outbound transfer' : 'Transfer', amount: base });
  if (isReturn) q.fares.push({ label: 'Return transfer', amount: base });
  q.faresTotal = base * q.fares.length;

  if (isReturn) {                                   // 5% on the combined transfer fares only, applied once
    q.discountPercent = C.returnDiscountPercent;
    q.discount = Math.round(q.faresTotal * C.returnDiscountPercent) / 100;
  }

  var legs = [{ name: 'outbound', time: o.time, stops: o.stopsOut, wait: o.waitOut }];
  if (isReturn) legs.push({ name: 'return', time: o.rtime, stops: o.stopsRet, wait: o.waitRet });

  legs.forEach(function (leg) {
    var suffix = isReturn ? ' (' + leg.name + ')' : '';
    if (txIsAfterHours(leg.time)) q.charges.push({ label: 'After-hours pickup' + suffix + ', ' + leg.time, amount: C.afterHours.fee });
    if (leg.stops > 0) q.charges.push({ label: leg.stops + ' additional stop' + (leg.stops > 1 ? 's' : '') + ' \u00d7 ' + txMoney(C.additionalStopFee) + suffix, amount: leg.stops * C.additionalStopFee });
    if (leg.wait > 0) q.charges.push({ label: 'Additional waiting time: ' + leg.wait + ' hour' + (leg.wait > 1 ? 's' : '') + ' \u00d7 ' + txMoney(q.waitingRate) + suffix, amount: leg.wait * q.waitingRate });
  });

  q.charges.forEach(function (c) { q.chargesTotal += c.amount; });
  if (o.seats > 0) q.notes.push(o.seats + ' child seat' + (o.seats > 1 ? 's' : '') + ': complimentary, subject to availability');
  if (o.detour) q.notes.push('Special detour: custom quotation, not included in this total');

  q.total = q.faresTotal - q.discount + q.chargesTotal;
  var depositCents = Math.round(q.total * C.depositPercent);          // total (rand) x percent = cents
  q.deposit = depositCents / 100;
  q.balance = Math.round(q.total * 100 - depositCents) / 100;
  return q;
}

/* One evaluation used by the page AND the payment server: route, vehicle rules, price, deposit, problems and flags.
   s must come from txSanitizeState. catId may be ''. */
function txEvaluate(s, catId) {
  var C = TRANSFER_CONFIG;
  var now = txNowSA();
  var isReturn = s.trip === 'return';
  var p = txResolvePlace(s.pickupSel, s.pickupOther);
  var d = txResolvePlace(s.dropSel, s.dropOther);
  var route = txResolveRoute(p, d);
  var maxGroup = txMaxGroup();
  var groupTooBig = s.pax !== null && s.pax > maxGroup;
  var mode = route.status;                                   // incomplete | invalid | quote | priced
  var quoteReasons = [];
  if (mode === 'quote') quoteReasons.push(route.reason === 'not-airport'
    ? 'No fixed price for this route. Fixed prices cover transfers to and from the airport.'
    : 'No fixed price for this location.');
  if (groupTooBig && (mode === 'priced' || mode === 'quote')) {
    mode = 'quote';
    quoteReasons.push('Groups of more than ' + maxGroup + ' passengers need more than one vehicle.');
  }

  var statuses = {};
  C.categories.forEach(function (c) { statuses[c.id] = txCategoryStatus(c, s.pax, s.large, s.small); });
  var cat = catId ? txCategoryById(catId) : null;
  var st = cat ? statuses[cat.id] : null;

  var quote = (mode === 'priced' && cat && st && st.state === 'ok')
    ? txComputeQuote(route.zone, cat, { tripType: s.trip, time: s.time, rtime: s.rtime, stopsOut: s.stopsOut, waitOut: s.waitOut, stopsRet: s.stopsRet, waitRet: s.waitRet, seats: s.seats, detour: s.detour })
    : null;

  var problems = [];
  if (!s.date) problems.push('Choose your pickup date');
  else if (s.date < now.date) problems.push('Your pickup date is in the past');
  if (!s.time) problems.push('Choose your pickup time');
  else if (s.date && s.date === now.date && txParseTime(s.time) <= now.minutes) problems.push('Your pickup time has already passed today');
  if (s.pax === null) problems.push('Enter the number of passengers');
  if (mode === 'priced' && !cat) problems.push('Choose a vehicle');
  if (isReturn) {
    if (!s.rdate) problems.push('Choose your return date');
    if (!s.rtime) problems.push('Choose your return pickup time');
    if (s.rdate && s.date && (s.rdate < s.date || (s.rdate === s.date && s.rtime && s.time && s.rtime <= s.time))) problems.push('Your return must be after your outbound pickup');
  }
  if (!s.name) problems.push('Enter your name');
  if (!s.phone) problems.push('Enter your mobile number');
  else if (!txValidPhone(s.phone)) problems.push('Check your mobile number');
  if (s.email && !txValidEmail(s.email)) problems.push('Check your email address');

  var flags = quoteReasons.slice();
  if (s.detour) flags.push('Special detour requested: we\u2019ll quote this separately.');
  if (cat && st && st.state === 'ok' && st.luggageFlag) flags.push('Your luggage may be more than this vehicle can carry. Orion will confirm with you before the booking is final.');

  return { s: s, p: p, d: d, route: route, mode: mode, cat: cat, st: st, statuses: statuses, quote: quote,
           problems: problems, flags: flags, isReturn: isReturn, groupTooBig: groupTooBig, maxGroup: maxGroup };
}

function txVehicleText(ev) { return ev.cat && ev.st && ev.st.vehicles.length ? ev.st.vehicles.join(' or ') : ''; }

function txLuggageText(s) { return txPlural(s.large, 'large suitcase', 'large suitcases') + ', ' + txPlural(s.small, 'small bag', 'small bags'); }

/* Plain-text booking details used for the WhatsApp / email request and the paid-booking notification.
   opts: { ref, paid } */
function txBuildMessage(ev, opts) {
  opts = opts || {};
  var s = ev.s, L = [];
  var head = ev.mode === 'priced' ? 'transfer booking request' : 'transfer quote request';
  if (opts.paid) head = 'PAID DEPOSIT, transfer booking';
  L.push('New ' + head + ' \u2014 Orion Travel & Tours (website)');
  if (opts.ref) L.push('Booking reference: ' + opts.ref);
  L.push('Name: ' + s.name);
  L.push('Mobile: ' + s.phone);
  if (s.email) L.push('Email: ' + s.email);
  L.push('Route: ' + ev.p.label + ' \u2192 ' + ev.d.label);
  L.push('Trip: ' + (ev.isReturn ? 'Return' : 'One way'));
  L.push('Pickup: ' + txFmtDate(s.date) + (s.time ? ' at ' + s.time : ''));
  if (ev.isReturn) L.push('Return pickup: ' + txFmtDate(s.rdate) + (s.rtime ? ' at ' + s.rtime : ''));
  L.push('Passengers: ' + (s.pax === null ? '?' : s.pax));
  L.push('Luggage: ' + txLuggageText(s));
  if (s.seats > 0) L.push('Child seats: ' + s.seats + ' (complimentary, subject to availability)');
  if (ev.cat) L.push('Vehicle category: ' + ev.cat.name + ' (final vehicle to be confirmed)');
  if (s.flight) L.push('Flight: ' + s.flight);
  if (s.notes) L.push('Notes: ' + s.notes);
  if (ev.quote) {
    var q = ev.quote;
    L.push('');
    L.push('Price shown on website (ZAR, per vehicle):');
    q.fares.forEach(function (f) { L.push('- ' + f.label + ': ' + txMoney(f.amount)); });
    if (q.isReturn) {
      L.push('- Original amount: ' + txMoney(q.faresTotal));
      L.push('- Return discount (' + q.discountPercent + '%): ' + txMoney(-q.discount));
    }
    q.charges.forEach(function (c) { L.push('- ' + c.label + ': ' + txMoney(c.amount)); });
    L.push('TOTAL: ' + txMoney(q.total));
    L.push((opts.paid ? 'Deposit paid (' : 'Deposit required (') + q.depositPercent + '%): ' + txMoney(q.deposit));
    L.push('Balance: ' + txMoney(q.balance));
  } else if (ev.mode !== 'priced') {
    L.push('');
    L.push('No fixed online price for this route: please send a custom quotation.');
  }
  if (ev.flags.length) {
    L.push('');
    L.push('Please note:');
    ev.flags.forEach(function (f) { L.push('- ' + f); });
  }
  return L.join('\n');
}

/* What the payment server stores with the Stitch payment (their externalReference field), so the
   confirmation page and Orion's notification can be rebuilt without a database. */
function txPackBooking(ev, ref) {
  var q = ev.quote;
  var pack = {
    v: 1, ref: ref, tot: q.total, dep: q.deposit, bal: q.balance,
    route: ev.p.label + ' \u2192 ' + ev.d.label,
    when: txFmtDate(ev.s.date) + ' at ' + ev.s.time,
    ret: ev.isReturn ? txFmtDate(ev.s.rdate) + ' at ' + ev.s.rtime : '',
    veh: ev.cat.name,
    msg: txBuildMessage(ev, { ref: ref, paid: true })
  };
  if (JSON.stringify(pack).length > 3800) { pack.msg = pack.msg.slice(0, 2400); }
  return pack;
}

return {
  TRANSFER_CONFIG: TRANSFER_CONFIG,
  txNormalize: txNormalize, txContainsAlias: txContainsAlias, txMoney: txMoney, txCategoryById: txCategoryById,
  txZoneByName: txZoneByName, txPlaceNames: txPlaceNames, txFromPrice: txFromPrice, txMaxGroup: txMaxGroup,
  txWaitingRate: txWaitingRate, txNowSA: txNowSA, txFmtDate: txFmtDate, txPlural: txPlural,
  txFindZones: txFindZones, txIsAirportText: txIsAirportText, txResolvePlace: txResolvePlace, txResolveRoute: txResolveRoute,
  txParseTime: txParseTime, txIsAfterHours: txIsAfterHours, txClampInt: txClampInt, txParsePassengers: txParsePassengers,
  txPhoneDigits: txPhoneDigits, txValidPhone: txValidPhone, txValidEmail: txValidEmail, txSanitizeState: txSanitizeState,
  txCategoryStatus: txCategoryStatus, txComputeQuote: txComputeQuote, txEvaluate: txEvaluate,
  txVehicleText: txVehicleText, txLuggageText: txLuggageText, txBuildMessage: txBuildMessage, txPackBooking: txPackBooking
};

});
