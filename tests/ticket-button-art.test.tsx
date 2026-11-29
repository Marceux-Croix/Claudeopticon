// The ticket button drawings: one rounded background for every button, and a tip label that holds its whole text.

import { expect, test } from 'claude-code/testing'
import { CHIP_H, CHIP_W, chipSvg, tipSvg } from '../hooks/ticket-button-art'

test('every button background is the same rounded drawing, a little larger than a glyph', () => {
  const chip = chipSvg()
  expect(chipSvg()).toEqual(chip)
  expect([chip.width, chip.height]).toEqual([CHIP_W, CHIP_H])
  expect(chip.source).toContain('rx="5"')
  // just larger than the widest button's highlight (about 24 by 21), so no glyph is cut.
  expect(CHIP_W).toBeGreaterThanOrEqual(26)
  expect(CHIP_H).toBeGreaterThanOrEqual(22)
  expect(chip.alt).not.toBe('')
})

test('a tip label holds its whole text and grows with it', () => {
  const short = tipSvg('Mark done')
  const long = tipSvg('Close: no further action needed')
  expect(long.source).toContain('>Close: no further action needed<')
  expect(long.width).toBeGreaterThan(short.width)
  expect(long.alt).toBe('Close: no further action needed')
  // White text as #FFF, which the light theme leaves white.
  expect(long.source).toContain('fill="#FFF"')
  expect(tipSvg('<b>').source).toContain('&lt;b&gt;')
})

test('the hover background is the same rounded shape, darker', () => {
  const rest = chipSvg()
  const hover = chipSvg(true)
  expect([hover.width, hover.height]).toEqual([rest.width, rest.height])
  expect(hover.source).toContain('rx="5"')
  expect(hover.source).toContain('0.34')
  expect(rest.source).toContain('0.16')
  expect(hover.alt).not.toBe(rest.alt)
})
