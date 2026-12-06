import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeBodies, encodeBodies } from '../src/share.js';
import { buildScene } from '../src/scenes.js';

test('encode then decode round-trips a scene', () => {
  const original = buildScene('binary');
  const decoded = decodeBodies(encodeBodies(original));
  assert.equal(decoded.length, original.length);
  decoded.forEach((b, i) => {
    for (const key of ['x', 'y', 'vx', 'vy', 'mass']) assert.ok(Math.abs(b[key] - original[i][key]) < 1e-3);
  });
});

test('rejects anything that is not a well-formed hash', () => {
  const bad = [
    undefined, '', '#', '#b=', '#b=1,2,3', '#b=1,2,3,4,5,6', '#b=a,b,c,d,e', '#b=1,2,3,4,0', '#b=1,2,3,4,-5',
    '#b=1,2,3,4,1e999', '#b=NaN,0,0,0,10', '#b=9999,0,0,0,10', '#b=0,0,99999,0,10', '#b=0,0,0,0,1e9',
    '#b=<script>', '#x=0,0,0,0,10',
  ];
  for (const hash of bad) assert.equal(decodeBodies(hash), null, String(hash));
});

test('rejects too many bodies and oversized input', () => {
  const body = '0,0,0,0,10';
  assert.equal(decodeBodies('#b=' + Array(151).fill(body).join(';')), null);
  assert.equal(decodeBodies('#b=' + Array(150).fill(body).join(';')).length, 150);
  assert.equal(decodeBodies('#b=' + '1'.repeat(30000)), null);
});
