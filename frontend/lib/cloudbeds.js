/*
 * jjwwinn — Shared Cloudbeds API helper (zero dependencies, Node 18+)
 * Used by both server.js (local/Node) and api/*.js (serverless).
 */
"use strict";

var CLOUDBEDS_API_BASE = "https://api.cloudbeds.com/api/v1.3";
var CACHE_TTL_MS = 60 * 1000;
var ROOMS_CACHE_TTL_MS = 10 * 60 * 1000;
var rateCache = new Map();
var roomsCache = { ts: 0, byId: {} };

function addDaysISO(iso, days) {
  var d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function buildUnavailableDays(start, end) {
  var days = {};
  var cursor = new Date(start + "T00:00:00Z");
  var endDate = new Date(end + "T00:00:00Z");
  var guard = 0;
  while (cursor <= endDate && guard < 95) {
    days[cursor.toISOString().slice(0, 10)] = {
      available: false,
      rate: null,
      closedToArrival: false,
      closedToDeparture: false,
      minLos: null
    };
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard++;
  }
  return days;
}

async function getRoomThumbMap(cfg) {
  if (roomsCache.ts && Date.now() - roomsCache.ts < ROOMS_CACHE_TTL_MS) {
    return roomsCache.byId;
  }
  try {
    var q = new URLSearchParams();
    if (cfg.propertyId) q.set("propertyID", cfg.propertyId);
    var res = await fetch(CLOUDBEDS_API_BASE + "/getRoomTypes?" + q.toString(), {
      method: "GET",
      headers: buildAuthHeaders(cfg.apiKey, cfg.authMode)
    });
    if (!res.ok) return roomsCache.byId;
    var payload = await res.json();
    var map = {};
    if (payload && Array.isArray(payload.data)) {
      payload.data.forEach(function (rt) {
        var id = String(rt.roomTypeID || "");
        if (!id) return;
        var photos = Array.isArray(rt.roomTypePhotos) ? rt.roomTypePhotos : [];
        map[id] = {
          roomTypeID: id,
          roomTypeName: rt.roomTypeName || "",
          maxGuests: rt.maxGuests != null ? Number(rt.maxGuests) : null,
          thumbnailUrl: photos.length ? photos[0] : null
        };
      });
    }
    roomsCache = { ts: Date.now(), byId: map };
    return map;
  } catch (e) {
    return roomsCache.byId;
  }
}

function getEnvConfig() {
  var weekendRaw = String(process.env.ENFORCE_WEEKEND_RULE || "true").toLowerCase();
  var cutoffRaw = parseInt(process.env.SAME_DAY_CUTOFF_HOUR, 10);
  return {
    apiKey: (process.env.CLOUDBEDS_API_KEY || "").trim(),
    authMode: (process.env.CLOUDBEDS_AUTH_MODE || "auto").trim().toLowerCase(),
    propertyId: (process.env.CLOUDBEDS_PROPERTY_ID || "").trim(),
    propertyCode: (process.env.CLOUDBEDS_PROPERTY_CODE || "").trim(),
    timezone: (process.env.PROPERTY_TIMEZONE || "America/New_York").trim(),
    weekendRuleEnabled: weekendRaw !== "false" && weekendRaw !== "0" && weekendRaw !== "no",
    sameDayCutoffHour: Number.isFinite(cutoffRaw) && cutoffRaw >= 0 && cutoffRaw <= 23 ? cutoffRaw : 14
  };
}

function getPublicConfig() {
  var cfg = getEnvConfig();
  return {
    brandName: "jjwwinn",
    propertyCode: cfg.propertyCode,
    ratesEnabled: true,
    hasApiKey: Boolean(cfg.apiKey),
    timezone: cfg.timezone
  };
}

function getBookingRules() {
  var cfg = getEnvConfig();
  return {
    weekendRuleEnabled: cfg.weekendRuleEnabled,
    sameDayCutoffHour: cfg.sameDayCutoffHour,
    timezone: cfg.timezone
  };
}

function isValidISO(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str || "");
}

function buildAuthHeaders(apiKey, authMode) {
  var headers = { Accept: "application/json" };
  var useBearer =
    authMode === "bearer" ||
    (authMode === "auto" && apiKey.indexOf("cbat_") === 0);

  if (useBearer) {
    headers.Authorization = "Bearer " + apiKey;
  } else {
    headers["X-API-KEY"] = apiKey;
  }
  return headers;
}

function buildMockRates(start, end, roomId) {
  var days = {};
  var startDate = new Date(start + "T00:00:00Z");
  var endDate = new Date(end + "T00:00:00Z");
  var seed = 0;
  var roomStr = String(roomId || "all");
  for (var i = 0; i < roomStr.length; i++) seed += roomStr.charCodeAt(i);

  var cursor = new Date(startDate);
  var guard = 0;
  while (cursor <= endDate && guard < 95) {
    var iso = cursor.toISOString().slice(0, 10);
    var dow = cursor.getUTCDay();
    var hash = (cursor.getUTCDate() * 17 + cursor.getUTCMonth() * 31 + seed) % 19;
    var isWeekend = dow === 5 || dow === 6;
    var available = hash !== 0 && hash !== 7;
    var base = roomId ? 340 + (seed % 180) : 295;
    var rate = available ? Math.round(base + (isWeekend ? 95 : 0) + (hash * 7)) : null;

    days[iso] = {
      available: available,
      rate: rate,
      closedToArrival: false,
      closedToDeparture: false,
      minLos: isWeekend ? 2 : 1
    };
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard++;
  }

  return {
    days: days,
    thumbnailUrl: null,
    source: "mock",
    note: "Using mock rates until CLOUDBEDS_API_KEY is configured in .env"
  };
}

function normalizeCloudbedsRatePlans(payload, roomId) {
  var plans = [];
  if (payload && Array.isArray(payload.data)) {
    plans = payload.data;
  } else if (payload && payload.data && Array.isArray(payload.data.ratePlans)) {
    plans = payload.data.ratePlans;
  }

  var days = {};
  var thumbnailUrl = null;

  plans.forEach(function (plan) {
    var planRoomId = String(plan.roomTypeID || plan.roomTypeId || "");
    if (roomId && planRoomId && planRoomId !== String(roomId)) return;

    if (!thumbnailUrl && plan.roomTypePhoto) {
      thumbnailUrl = plan.roomTypePhoto;
    }

    var detailed = plan.roomRateDetailed || plan.detailedRates || plan.rates || [];
    if (!Array.isArray(detailed)) return;

    detailed.forEach(function (entry) {
      var iso = entry.date || entry.startDate;
      if (!isValidISO(iso)) return;

      var rawAvail = entry.roomsAvailable != null ? Number(entry.roomsAvailable) : null;
      var entryAvail =
        entry.available === true ||
        (rawAvail !== null && rawAvail > 0) ||
        (entry.available === undefined && rawAvail === null && entry.rate != null);

      var rawRate = entry.rate != null ? Number(entry.rate) : (entry.roomRate != null ? Number(entry.roomRate) : null);
      var rate = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : null;
      var cta = entry.closedToArrival === true || entry.closedToArrival === "1" || entry.closedToArrival === 1;
      var ctd = entry.closedToDeparture === true || entry.closedToDeparture === "1" || entry.closedToDeparture === 1;
      var minLosVal = entry.minLos != null ? Number(entry.minLos) : (entry.minLOS != null ? Number(entry.minLOS) : null);
      var minLos = Number.isFinite(minLosVal) && minLosVal > 0 ? minLosVal : null;

      var existing = days[iso];
      if (!existing) {
        days[iso] = {
          available: entryAvail,
          rate: entryAvail ? rate : null,
          closedToArrival: cta,
          closedToDeparture: ctd,
          minLos: minLos
        };
        return;
      }

      if (entryAvail) {
        existing.available = true;
        if (rate !== null && (existing.rate === null || rate < existing.rate)) {
          existing.rate = rate;
        }
        if (!cta) existing.closedToArrival = false;
        if (!ctd) existing.closedToDeparture = false;
        if (minLos !== null && (existing.minLos === null || minLos < existing.minLos)) {
          existing.minLos = minLos;
        }
      }
    });
  });

  return {
    days: days,
    thumbnailUrl: thumbnailUrl,
    source: "cloudbeds"
  };
}

async function fetchRates(params) {
  var start = params.start;
  var end = params.end;
  var roomId = (params.roomId || "").trim();
  var forceMock = params.mock === "1" || params.mock === "true";

  if (!isValidISO(start) || !isValidISO(end)) {
    return { status: 400, body: { error: "Invalid start or end date. Expected YYYY-MM-DD." } };
  }

  var cfg = getEnvConfig();
  if (forceMock || !cfg.apiKey) {
    return { status: 200, body: buildMockRates(start, end, roomId) };
  }

  var cacheKey = [start, end, roomId || "all", cfg.propertyId || "default"].join("|");
  var cached = rateCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { status: 200, body: cached.data };
  }

  // Cloudbeds treats endDate as exclusive (checkout date), so add 1 day
  // to include the last night of the requested range.
  var apiEndDate = addDaysISO(end, 1);

  var query = new URLSearchParams({
    startDate: start,
    endDate: apiEndDate,
    detailedRates: "true"
  });
  if (cfg.propertyId) query.set("propertyID", cfg.propertyId);
  if (roomId) query.set("roomTypeID", roomId);

  var url = CLOUDBEDS_API_BASE + "/getRatePlans?" + query.toString();

  var [res, roomMap] = await Promise.all([
    fetch(url, {
      method: "GET",
      headers: buildAuthHeaders(cfg.apiKey, cfg.authMode)
    }),
    getRoomThumbMap(cfg)
  ]);

  if (!res.ok) {
    var errText = await res.text().catch(function () { return ""; });
    return {
      status: res.status,
      body: {
        error: "Cloudbeds API request failed",
        status: res.status,
        detail: errText.slice(0, 400)
      }
    };
  }

  var payload = await res.json();
  var thumb = roomId && roomMap[roomId] ? roomMap[roomId].thumbnailUrl : null;

  if (payload && payload.success === false) {
    var msg = String(payload.message || "");
    // When a whole month has no rates/availability configured in Cloudbeds,
    // return 200 with unavailable days so the calendar renders cleanly.
    if (/no rate found|not available|no rooms/i.test(msg)) {
      var emptyResult = {
        days: buildUnavailableDays(start, end),
        thumbnailUrl: thumb,
        source: "cloudbeds",
        message: msg
      };
      rateCache.set(cacheKey, { ts: Date.now(), data: emptyResult });
      return { status: 200, body: emptyResult };
    }
    return {
      status: 502,
      body: {
        error: msg || "Cloudbeds API returned success=false"
      }
    };
  }

  var normalized = normalizeCloudbedsRatePlans(payload, roomId);
  if (!normalized.thumbnailUrl && thumb) normalized.thumbnailUrl = thumb;
  rateCache.set(cacheKey, { ts: Date.now(), data: normalized });
  return { status: 200, body: normalized };
}

module.exports = {
  getEnvConfig: getEnvConfig,
  buildAuthHeaders: buildAuthHeaders,
  getPublicConfig: getPublicConfig,
  getBookingRules: getBookingRules,
  fetchRates: fetchRates
};
