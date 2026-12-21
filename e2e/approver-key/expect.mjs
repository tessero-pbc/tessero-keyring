// The few jest-style matchers logic.test.mjs uses, on node:assert, so the tests need no install (node:test only).
import assert from "node:assert/strict";

/** Whether `actual` holds every key of `expected` (recursively), as jest's toMatchObject. */
function matches(actual, expected) {
  if (expected === null || typeof expected !== "object") return Object.is(actual, expected);
  if (actual === null || typeof actual !== "object") return false;
  return Object.entries(expected).every(([k, v]) => matches(actual[k], v));
}

const make = (actual, negate) => {
  const check = (pass, message) => assert.ok(negate ? !pass : pass, `${negate ? "not " : ""}${message}`);
  return {
    toBe: (e) => check(Object.is(actual, e), `expected ${JSON.stringify(actual)} to be ${JSON.stringify(e)}`),
    toEqual: (e) => {
      if (negate) assert.notDeepEqual(actual, e);
      else assert.deepEqual(actual, e);
    },
    toBeNull: () => check(actual === null, `expected ${JSON.stringify(actual)} to be null`),
    toBeUndefined: () => check(actual === undefined, `expected ${JSON.stringify(actual)} to be undefined`),
    toContain: (e) => check(actual.includes(e), `expected ${JSON.stringify(actual)} to contain ${JSON.stringify(e)}`),
    toHaveLength: (n) => check(actual.length === n, `expected length ${n}, got ${actual.length}`),
    toStartWith: (e) =>
      check(String(actual).startsWith(e), `expected ${JSON.stringify(actual)} to start with ${JSON.stringify(e)}`),
    toMatchObject: (e) => check(matches(actual, e), `expected ${JSON.stringify(actual)} to match ${JSON.stringify(e)}`),
  };
};

export const expect = (actual) => ({ ...make(actual, false), not: make(actual, true) });
