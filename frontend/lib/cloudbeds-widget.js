// Server side of public/booking-widget.html. The browser only ever talks to /api/widget:
//   ?action=calendar      daily prices and restrictions (Cloudbeds getRatePlans, v1.3)
//   ?action=availability  live room check (Cloudbeds getAvailableRoomTypes, v1.3)
//
// The key comes from CLOUDBEDS_API_KEY in frontend/.env.local (or the host's environment
// variables). It is never logged, never returned and never written in this file.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

// Websites that may call the API: bare domains, https only, with and without www.
export const ALLOWED_SITES = ['jjwinn.com'];

// The Jonathan Jasper Wright Inn in Cloudbeds. Not secret; the key above belongs to this property.
const PROPERTY_ID = '293158847504576';

const API_BASE = 'https://api.cloudbeds.com/api/v1.3/';
const CACHE_DIR = path.join(os.tmpdir(), 'jjw-cloudbeds-calendar');
const CACHE_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 30 * 1000;
const MAX_DAYS = 62;
const DAY_MS = 86400000;

export function siteAllowed(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && ALLOWED_SITES.includes(url.hostname.replace(/^www\./, ''));
  } catch {
    return false;
  }
}

// Another website sends Origin. This website sends Sec-Fetch-Site or a Referer.
export function requestAllowed(headers) {
  const origin = headers.get('origin');
  if (origin) return siteAllowed(origin);
  return headers.get('sec-fetch-site') === 'same-origin' || siteAllowed(headers.get('referer') || '');
}

const toTime = value => Date.parse(`${value}T00:00:00Z`);
const toDate = time => new Date(time).toISOString().slice(0, 10);
// The round trip refuses dates such as 2027-02-31.
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(toTime(value)) && toDate(toTime(value)) === value;

function wholeNumber(value, fallback, min, max) {
  const number = value === null || value === '' ? fallback : Number.parseInt(value, 10) || 0;
  return Math.max(min, Math.min(max, number));
}

async function cloudbeds(method, apiKey, params) {
  const query = new URLSearchParams({ propertyIDs: PROPERTY_ID, ...params });
  try {
    const response = await fetch(`${API_BASE}${method}?${query}`, {
      headers: { Accept: 'application/json', 'x-api-key': apiKey, Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    const json = await response.json().catch(() => null);
    return { ok: response.status === 200 && json?.success === true, status: response.status, json, detail: String(json?.message || '') };
  } catch (error) {
    return { ok: false, status: 0, json: null, detail: error?.name || 'network error' };
  }
}

function failed(method, result) {
  console.error(`[booking widget] ${method} http=${result.status} ${result.detail}`);
  return { status: 502, body: { success: false, message: 'Cloudbeds request failed' } };
}

async function readCache(file) {
  try {
    if (Date.now() - (await stat(file)).mtimeMs >= CACHE_MS) return null;
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

async function writeCache(file, body) {
  try {
    await mkdir(CACHE_DIR, { recursive: true });
    const draft = `${file}.${process.pid}.${Date.now()}`;
    await writeFile(draft, JSON.stringify(body));
    await rename(draft, file);   // a reader never sees a half-written file
  } catch {
    // no writable temp folder: the calendar still works, only without the cache
  }
}

async function calendar(apiKey, start, end, adults, children) {
  const id = createHash('sha256').update([PROPERTY_ID, start, end, adults, children].join('|')).digest('hex');
  const file = path.join(CACHE_DIR, `${id}.json`);
  const cached = await readCache(file);
  if (cached) return { status: 200, body: cached };

  const result = await cloudbeds('getRatePlans', apiKey, {
    startDate: start,
    endDate: toDate(toTime(end) + DAY_MS),   // Cloudbeds leaves the end date out
    adults, children, rooms: 1, detailedRates: 'true'
  });
  const noRates = result.status === 200 && /no rate found|no rates|no availability/i.test(result.detail);
  const empty = !result.ok && (noRates || [400, 404, 422].includes(result.status));
  if (!result.ok && !empty) return failed('getRatePlans', result);

  const body = { success: true, startDate: start, endDate: end, data: empty ? [] : result.json.data ?? [] };
  if (empty) {
    body.empty = true;
    if (!noRates) console.warn(`[booking widget] getRatePlans http=${result.status} shown as an empty month: ${result.detail}`);
  }
  await writeCache(file, body);
  return { status: 200, body };
}

async function availability(apiKey, start, end, adults, children) {
  const result = await cloudbeds('getAvailableRoomTypes', apiKey, { startDate: start, endDate: end, adults, children, rooms: 1 });
  if (!result.ok) return failed('getAvailableRoomTypes', result);

  const data = Array.isArray(result.json.data) ? result.json.data : [];
  const free = data.flatMap(property => property.propertyRooms || []).map(room => Number(room.roomsAvailable) || 0).filter(count => count > 0);
  const rooms = free.reduce((sum, count) => sum + count, 0);
  return { status: 200, body: { success: true, available: rooms > 0, roomTypesAvailable: free.length, roomsAvailable: rooms, data } };
}

export async function widgetData(params) {
  const apiKey = (process.env.CLOUDBEDS_API_KEY || '').trim();
  if (!apiKey) {
    console.error('[booking widget] CLOUDBEDS_API_KEY is not set');
    return { status: 500, body: { success: false, message: 'API key missing' } };
  }

  const action = params.get('action');
  if (action !== 'calendar' && action !== 'availability') return { status: 404, body: { success: false, message: 'unknown action' } };

  const start = params.get('startDate') ?? params.get('start_date');
  const end = params.get('endDate') ?? params.get('end_date');
  const nights = isDate(start) && isDate(end) ? (toTime(end) - toTime(start)) / DAY_MS : -1;
  if (nights < (action === 'availability' ? 1 : 0)) return { status: 400, body: { success: false, message: 'bad dates' } };
  if (action === 'calendar' && nights > MAX_DAYS) return { status: 400, body: { success: false, message: 'range too large (max 62 days)' } };

  const adults = wholeNumber(params.get('adults'), 2, 1, 8);
  const children = wholeNumber(params.get('children'), 0, 0, 6);
  return (action === 'calendar' ? calendar : availability)(apiKey, start, end, adults, children);
}
