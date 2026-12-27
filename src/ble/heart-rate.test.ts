import { expect, test } from 'vitest'
import { parseHeartRate } from './heart-rate'

const encode = (...bytes: number[]) => btoa(String.fromCharCode(...bytes))

test('reads an 8-bit value', () => {
  expect(parseHeartRate(encode(0x00, 72))).toBe(72)
})

test('reads a 16-bit value when bit 0 is set', () => {
  expect(parseHeartRate(encode(0x01, 0x2c, 0x01))).toBe(300)
})

test('returns null for a truncated value', () => {
  expect(parseHeartRate(encode(0x01, 72))).toBeNull()
})
