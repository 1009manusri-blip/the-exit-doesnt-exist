import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyDocumentRoute } from './routePolicy';

test('homepage paths return HTTP 200 document', () => {
  assert.deepEqual(classifyDocumentRoute('/'), { status: 200, kind: 'document' });
  assert.deepEqual(classifyDocumentRoute('/index.html'), { status: 200, kind: 'document' });
  assert.deepEqual(classifyDocumentRoute('/?autostart=1'), { status: 200, kind: 'document' });
});

test('random single-segment and nested missing URLs return HTTP 404 document', () => {
  assert.deepEqual(classifyDocumentRoute('/does-not-exist'), { status: 404, kind: 'document' });
  assert.deepEqual(classifyDocumentRoute('/404'), { status: 404, kind: 'document' });
  assert.deepEqual(classifyDocumentRoute('/nested/missing/room/door-999'), {
    status: 404,
    kind: 'document',
  });
  assert.deepEqual(classifyDocumentRoute('/deep/path/?foo=bar'), {
    status: 404,
    kind: 'document',
  });
});

test('missing static asset extensions return HTTP 404 missing-asset', () => {
  assert.deepEqual(classifyDocumentRoute('/assets/nonexistent.js'), {
    status: 404,
    kind: 'missing-asset',
  });
  assert.deepEqual(classifyDocumentRoute('/nested/missing-image.png'), {
    status: 404,
    kind: 'missing-asset',
  });
  assert.deepEqual(classifyDocumentRoute('/favicon.ico'), {
    status: 404,
    kind: 'missing-asset',
  });
});
