import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventSlug, hasEventEnded, isEventPaymentClosed } from '../lib/eventData.ts';

test('the Prague event closed at 20:00 CEST on August 15', () => {
  assert.equal(hasEventEnded(eventSlug, Date.parse('2026-08-15T17:59:59Z')), false);
  assert.equal(hasEventEnded(eventSlug, Date.parse('2026-08-15T18:00:00Z')), true);
});

test('the archived event status does not apply to a different slug', () => {
  assert.equal(hasEventEnded('future-event', Date.parse('2026-12-02T12:00:00Z')), false);
});

test('only the ended event closes order payments, regardless of join response shape', () => {
  const now = Date.parse('2026-12-02T12:00:00Z');
  assert.equal(isEventPaymentClosed({ slug: eventSlug }, now), true);
  assert.equal(isEventPaymentClosed([{ slug: eventSlug }], now), true);
  assert.equal(isEventPaymentClosed({ slug: 'future-event' }, now), false);
  assert.equal(isEventPaymentClosed(null, now), false);
});
