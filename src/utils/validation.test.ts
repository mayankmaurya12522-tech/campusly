import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validatePhoneNumber,
  validateUsername,
  validateDisplayName,
  validateUploadFile,
  isSafeMediaUrl,
  formatDuration,
  isStatusExpired,
  computeCooldownRemaining,
  extractMentions,
  getInitials,
  makeSafeId,
  ID_PATTERN,
} from './validation';

test('validatePhoneNumber enforces 10-digit Indian numbers by default', () => {
  const ok = validatePhoneNumber('+91', '98765 43210');
  assert.equal(ok.valid, true);
  assert.equal(ok.e164, '+919876543210');

  const short = validatePhoneNumber('+91', '98765');
  assert.equal(short.valid, false);

  const usOk = validatePhoneNumber('+1', '4155550199');
  assert.equal(usOk.valid, true);
  assert.equal(usOk.e164, '+14155550199');
});

test('validateUsername enforces lowercase blueprint regex and bounds', () => {
  assert.equal(validateUsername('maya_cs.26').valid, true);
  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('bad user!').valid, false);
  assert.equal(validateUsername('MayaCS').normalized, 'mayacs');
});

test('validateDisplayName checks empty and length bounds', () => {
  assert.equal(validateDisplayName('A').valid, false);
  assert.equal(validateDisplayName('Maya Sharma').valid, true);
  assert.equal(validateDisplayName('x'.repeat(85)).valid, false);
});

test('validateUploadFile blocks unsafe MIME types and oversized files', () => {
  assert.equal(validateUploadFile({ type: 'application/pdf', size: 1024, name: 'notes.pdf' }).valid, true);
  assert.equal(validateUploadFile({ type: 'text/html', size: 200, name: 'bad.html' }).valid, false);
  assert.equal(validateUploadFile({ type: 'image/png', size: 15 * 1024 * 1024, name: 'huge.png' }).valid, false);
});

test('isSafeMediaUrl rejects javascript and untrusted schemes', () => {
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('/src/assets/images/campus.jpg'), true);
  assert.equal(isSafeMediaUrl('https://example.com/photo.png'), true);
});

test('formatDuration, isStatusExpired, and cooldown math', () => {
  assert.equal(formatDuration(125), '02:05');
  assert.equal(formatDuration(0), '00:00');
  assert.equal(isStatusExpired(new Date(Date.now() - 1000).toISOString()), true);
  assert.equal(isStatusExpired(new Date(Date.now() + 60_000).toISOString()), false);
  assert.equal(computeCooldownRemaining(10_500, 5_000), 6);
  assert.equal(computeCooldownRemaining(4_000, 5_000), 0);
});

test('extractMentions, getInitials, and makeSafeId match blueprint constraints', () => {
  assert.deepEqual(extractMentions('Hey @arjun and @maya_cs.26 check @arjun!'), ['arjun', 'maya_cs.26']);
  assert.equal(getInitials('Ananya Verma'), 'AV');
  const id = makeSafeId('msg');
  assert.equal(ID_PATTERN.test(id), true);
});
