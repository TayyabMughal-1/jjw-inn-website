// Calendar and availability data for public/booking-widget.html.
import cloudbeds from './cloudbeds.js';

const API = 'https://api.cloudbeds.com/api/v1.3/getRatePlans?';
const CACHE_MS = 60 * 1000;
const MAX_DAYS = 62;
const DAY_MS = 86400000;
const cache = new Map();

const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
const addDay = value => new Date(Date.parse(`${value}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);

// `end` is not included, as in Cloudbeds.
async function ratePlans(start, end, roomTypeId) {
  const key = `${start}|${end}|${roomTypeId}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.plans;

  const cfg = cloudbeds.getEnvConfig();
  if (!cfg.apiKey) throw new Error('CLOUDBEDS_API_KEY is not set');
  const query = new URLSearchParams({ startDate: start, endDate: end, detailedRates: 'true' });
  if (cfg.propertyId) query.set('propertyID', cfg.propertyId);
  if (roomTypeId) query.set('roomTypeID', roomTypeId);
  const response = await fetch(API + query, { headers: cloudbeds.buildAuthHeaders(cfg.apiKey, cfg.authMode), cache: 'no-store' });
  if (!response.ok) throw new Error(`Cloudbeds HTTP ${response.status}`);
  const payload = await response.json();
  if (payload?.success === false && !/no rate found|not available|no rooms/i.test(String(payload.message || ''))) {
    throw new Error(payload.message || 'Cloudbeds returned success=false');
  }
  const plans = (Array.isArray(payload?.data) ? payload.data : [])
    .filter(plan => !roomTypeId || String(plan.roomTypeID) === roomTypeId)
    .map(plan => ({ roomTypeID: String(plan.roomTypeID), roomTypeName: plan.roomTypeName || '', roomRateDetailed: plan.roomRateDetailed || [] }));
  if (cache.size > 200) cache.clear();
  cache.set(key, { at: Date.now(), plans });
  return plans;
}

export async function widgetData({ action, start, end, roomTypeId = '' }) {
  if (!isDate(start) || !isDate(end) || (roomTypeId && !/^\d+$/.test(roomTypeId))) return { status: 400, body: { error: 'Invalid request' } };
  const days = (Date.parse(end) - Date.parse(start)) / DAY_MS;
  if (days < 0 || days > MAX_DAYS) return { status: 400, body: { error: 'Invalid date range' } };

  if (action === 'calendar') {
    const data = await ratePlans(start, addDay(end), roomTypeId);
    return { status: 200, body: { data, empty: data.length === 0 } };
  }
  if (action === 'availability') {
    if (days < 1) return { status: 400, body: { error: 'Invalid date range' } };
    // One and the same room must be free on every night of the stay.
    const plans = await ratePlans(start, end, roomTypeId);
    const available = plans.some(plan => {
      const free = new Set(plan.roomRateDetailed.filter(day => Number(day.roomsAvailable) > 0 && !day.blocked).map(day => day.date));
      for (let date = start; date < end; date = addDay(date)) if (!free.has(date)) return false;
      return true;
    });
    return { status: 200, body: { available } };
  }
  return { status: 400, body: { error: 'Unknown action' } };
}
