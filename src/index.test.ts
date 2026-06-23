import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flatten, unflatten, scrub, pruneDepth, minify, stripSchema } from './index.js';

test('flatten - collapses nested object', () => {
  const result = flatten({ user: { name: 'Jason', address: { city: 'Miami' } } });
  assert.equal(result['user.name'], 'Jason');
  assert.equal(result['user.address.city'], 'Miami');
});

test('flatten - custom delimiter', () => {
  const result = flatten({ a: { b: 1 } }, { delimiter: '_' });
  assert.equal(result['a_b'], 1);
});

test('unflatten - expands flat map to nested', () => {
  const result = unflatten({ 'user.name': 'Jason', 'user.address.city': 'Miami' });
  assert.deepEqual(result, { user: { name: 'Jason', address: { city: 'Miami' } } });
});

test('scrub - removes sensitive fields', () => {
  const result = scrub({ username: 'jderulo', password: 'hunter2', age: 34 });
  assert.equal(result.username, 'jderulo');
  assert.equal(result.age, 34);
  assert(!('password' in result));
});

test('scrub - replaces instead of omitting when replacement set', () => {
  const result = scrub({ username: 'j', password: 'x' }, { replacement: '[REDACTED]' });
  assert.equal(result.password, '[REDACTED]');
});

test('scrub - recurses into nested objects', () => {
  const result = scrub({ user: { name: 'j', apiKey: 'abc123' } });
  assert.equal((result.user as any).name, 'j');
  assert(!('apiKey' in (result.user as any)));
});

test('pruneDepth - truncates at maxDepth', () => {
  const obj = { a: { b: { c: { d: 1 } } } };
  // maxDepth: 2 means: root (depth 0) → a (depth 1) → b would be depth 2, so pruned
  const result = pruneDepth(obj, { maxDepth: 2 });
  assert.equal(result.a !== undefined, true);
  assert.equal((result.a as any).b, undefined);

  // maxDepth: 3 keeps a.b but prunes a.b.c
  const result3 = pruneDepth(obj, { maxDepth: 3 });
  assert.equal((result3.a as any).b !== undefined, true);
  assert.equal((result3.a as any).b.c, undefined);
});

test('minify - removes nulls and empty values', () => {
  const result = minify({ name: 'Jason', nickname: null, aliases: [], meta: {} });
  assert.equal(result.name, 'Jason');
  assert(!('nickname' in result));
  assert(!('aliases' in result));
  assert(!('meta' in result));
});

test('minify - keeps empty strings by default', () => {
  const result = minify({ name: '', age: 0 });
  assert.equal(result.name, '');
  assert.equal(result.age, 0);
});

test('stripSchema - returns bare scaffold', () => {
  const result = stripSchema({
    properties: {
      name: { type: 'string' },
      age: { type: 'number' },
      active: { type: 'boolean' },
    }
  });
  assert.equal(result.name, '');
  assert.equal(result.age, 0);
  assert.equal(result.active, false);
});
