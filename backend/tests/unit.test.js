'use strict';
const { round2 } = require('../src/models/invoice');

describe('round2', () => {
  test('integer inputs are unchanged', () => {
    expect(round2(180)).toBe(180);
    expect(round2(0)).toBe(0);
  });

  test('rounds to 2 decimal places', () => {
    expect(round2(328.7106)).toBe(328.71);
    expect(round2(1.005)).toBe(1.01);
    expect(round2(9.004)).toBe(9.0);
  });

  test('tax = round2(amount × taxRate / 100)', () => {
    expect(round2(1000 * 18 / 100)).toBe(180);
    expect(round2(500  *  5 / 100)).toBe(25);
    expect(round2(2000 * 28 / 100)).toBe(560);
    expect(round2(750  *  0 / 100)).toBe(0);
    expect(round2(300  *  3 / 100)).toBe(9);
    expect(round2(1826.17 * 18 / 100)).toBe(328.71); // seed spot-check
  });

  test('total = round2(amount + tax)', () => {
    expect(round2(1000 + 180)).toBe(1180);
    expect(round2(500  + 25)).toBe(525);
    expect(round2(1826.17 + 328.71)).toBe(2154.88);
  });
});
