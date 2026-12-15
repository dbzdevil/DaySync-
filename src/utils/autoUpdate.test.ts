import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAutoReloadSafely,
  hasNewBuildVersion,
  isUserActivelyEditing,
  parseVersionManifest,
} from './autoUpdate';

test('parseVersionManifest validates version payloads and rejects invalid data', () => {
  assert.deepEqual(
    parseVersionManifest({ version: 'dv-abc123', builtAt: '2026-12-15T06:00:00.000Z' }),
    { version: 'dv-abc123', builtAt: '2026-12-15T06:00:00.000Z' }
  );
  assert.equal(parseVersionManifest(null), null);
  assert.equal(parseVersionManifest({ version: '   ' }), null);
  assert.equal(parseVersionManifest({ builtAt: '2026-12-15T06:00:00.000Z' }), null);
});

test('hasNewBuildVersion detects newly pushed builds and ignores matching or dev versions', () => {
  assert.equal(hasNewBuildVersion('dv-100', { version: 'dv-101' }), true);
  assert.equal(hasNewBuildVersion('dv-100', { version: 'dv-100' }), false);
  assert.equal(hasNewBuildVersion('dev', { version: 'dv-101' }), false);
  assert.equal(hasNewBuildVersion('dv-100', null), false);
});

test('canAutoReloadSafely blocks rapid reload loops for the same version and allows new versions', () => {
  const now = 100_000;
  assert.equal(canAutoReloadSafely('dv-200', null, now), true);
  // Same version attempted 5s ago -> blocked to prevent infinite loop
  assert.equal(
    canAutoReloadSafely('dv-200', { version: 'dv-200', atMs: now - 5_000 }, now, 15_000),
    false
  );
  // Same version after cooldown elapsed -> allowed again
  assert.equal(
    canAutoReloadSafely('dv-200', { version: 'dv-200', atMs: now - 20_000 }, now, 15_000),
    true
  );
  // Even newer pushed version -> immediately allowed
  assert.equal(
    canAutoReloadSafely('dv-201', { version: 'dv-200', atMs: now - 2_000 }, now, 15_000),
    true
  );
});

test('isUserActivelyEditing pauses auto-reload while typing or inside modals', () => {
  assert.equal(isUserActivelyEditing(null, false), false);
  assert.equal(isUserActivelyEditing(null, true), true);
  assert.equal(isUserActivelyEditing({ tagName: 'INPUT' } as unknown as Element, false), true);
  assert.equal(isUserActivelyEditing({ tagName: 'TEXTAREA' } as unknown as Element, false), true);
  assert.equal(isUserActivelyEditing({ tagName: 'DIV' } as unknown as Element, false), false);
});
