export const FRESHNESS_LIMIT_SECONDS = 86400;

function result(state, value = null, ageSeconds = null) {
  return { state, value, ageSeconds };
}

function parseTime(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value !== 'string' || value.trim() === '') {
    return NaN;
  }

  return Date.parse(value);
}

export function evaluateFreshness({
  status = null,
  reading = null,
  now = new Date().toISOString()
} = {}) {
  if (status === null && reading === null) {
    return result('NO_DATA');
  }

  const value = reading?.normalized_value;

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return result('ERROR');
  }

  const fetchedAt = parseTime(reading?.fetched_at);
  const currentTime = parseTime(now);

  if (
    !Number.isFinite(fetchedAt) ||
    !Number.isFinite(currentTime) ||
    fetchedAt > currentTime
  ) {
    return result('ERROR', value);
  }

  const ageMs = currentTime - fetchedAt;
  const ageSeconds = Math.floor(ageMs / 1000);

  if (
    status?.freshness !== 'fresh' ||
    status?.error_code !== 'none'
  ) {
    return result('ERROR', value, ageSeconds);
  }

  const state =
    ageMs <= FRESHNESS_LIMIT_SECONDS * 1000
      ? 'FRESH'
      : 'STALE';

  return result(state, value, ageSeconds);
}
