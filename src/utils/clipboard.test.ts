import test from 'node:test';
import assert from 'node:assert/strict';
import { copyTextToClipboard } from './clipboard';

test('copyTextToClipboard trims input and uses primary Clipboard API when available', async () => {
  let written = '';
  const ok = await copyTextToClipboard('  akash@example.com  ', {
    writeText: async (text) => {
      written = text;
    },
    execCommandCopy: () => {
      throw new Error('Fallback should not run when primary succeeds');
    },
  });

  assert.equal(ok, true);
  assert.equal(written, 'akash@example.com');
});

test('copyTextToClipboard falls back to execCommand when Clipboard API throws (e.g. iframe policy)', async () => {
  let fallbackText = '';
  const ok = await copyTextToClipboard('team@dayrecall.app', {
    writeText: async () => {
      throw new Error('NotAllowedError');
    },
    execCommandCopy: (text) => {
      fallbackText = text;
      return true;
    },
  });

  assert.equal(ok, true);
  assert.equal(fallbackText, 'team@dayrecall.app');
});

test('copyTextToClipboard returns false for blank input', async () => {
  const ok = await copyTextToClipboard('   ', {
    writeText: async () => {
      throw new Error('Should not be called');
    },
    execCommandCopy: () => true,
  });

  assert.equal(ok, false);
});
