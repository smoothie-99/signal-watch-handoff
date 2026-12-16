import test from 'node:test';
import assert from 'node:assert/strict';

const now = '2026-12-15T03:00:00Z';

const success = {
  freshness: 'fresh',
  error_code: 'none'
};

const failure = (code) => ({
  freshness: 'stale',
  error_code: code
});

const reading = (value, fetchedAt) => ({
  normalized_value: value,
  fetched_at: fetchedAt,
  unit: '°C'
});

const recent = reading(
  6.8,
  '2026-12-15T02:57:00Z'
);

const cases = [
  {
    id: 'T05-T01',
    input: { status: success, reading: recent },
    expected: {
      state: 'FRESH',
      value: 6.8,
      ageSeconds: 180
    }
  },
  {
    id: 'T05-T02',
    input: {
      status: success,
      reading: reading(6.8, now)
    },
    expected: {
      state: 'FRESH',
      value: 6.8,
      ageSeconds: 0
    }
  },
  {
    id: 'T05-T03',
    input: {
      status: success,
      reading: reading(6.8, '2026-12-14T03:00:00Z')
    },
    expected: {
      state: 'FRESH',
      value: 6.8,
      ageSeconds: 86400
    }
  },
  {
    id: 'T05-T04',
    input: {
      status: success,
      reading: reading(6.8, '2026-12-14T02:59:59Z')
    },
    expected: {
      state: 'STALE',
      value: 6.8,
      ageSeconds: 86401
    }
  },
  {
    id: 'T05-T05',
    input: {
      status: success,
      reading: reading(6.8, '2026-12-13T03:00:00Z')
    },
    expected: {
      state: 'STALE',
      value: 6.8,
      ageSeconds: 172800
    }
  },
  {
    id: 'T05-T06',
    input: {
      status: failure('timeout'),
      reading: recent
    },
    expected: {
      state: 'ERROR',
      value: 6.8,
      ageSeconds: 180
    }
  },
  {
    id: 'T05-T07',
    input: {
      status: failure('offline'),
      reading: null
    },
    expected: {
      state: 'ERROR',
      value: null,
      ageSeconds: null
    }
  },
  {
    id: 'T05-T08',
    input: {
      status: null,
      reading: null
    },
    expected: {
      state: 'NO_DATA',
      value: null,
      ageSeconds: null
    }
  },
  {
    id: 'T05-T09',
    input: {
      status: success,
      reading: reading(0, '2026-12-15T02:57:00Z')
    },
    expected: {
      state: 'FRESH',
      value: 0,
      ageSeconds: 180
    }
  },
  {
    id: 'T05-T10',
    input: {
      status: success,
      reading: reading(null, '2026-12-15T02:57:00Z')
    },
    expected: {
      state: 'ERROR',
      value: null,
      ageSeconds: null
    }
  }
];

for (const item of cases) {
  test(item.id, async () => {
    const { evaluateFreshness } =
      await import('../../src/core/freshness.js');

    const actual = evaluateFreshness({
      ...structuredClone(item.input),
      now
    });

    assert.equal(actual.state, item.expected.state);
    assert.equal(actual.value, item.expected.value);
    assert.equal(
      actual.ageSeconds,
      item.expected.ageSeconds
    );
  });
}
