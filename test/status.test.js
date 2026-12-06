import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statusDescription} from '../src/index.js';

test('status summary preserves the first error and reports multiple errors', () => {
  assert.equal(statusDescription({errors:[]}), 'All line budgets passed');
  assert.equal(statusDescription({errors:['docs: below minimum']}), 'docs: below minimum');
  assert.equal(statusDescription({errors:['docs: below minimum', 'specs: exceeded']}), '2 errors: docs: below minimum');
  const summary = statusDescription({errors:['x'.repeat(200), 'second']});
  assert.equal(summary.length, 140);
  assert.ok(summary.startsWith('2 errors: '));
  assert.ok(summary.endsWith('…'));
});
