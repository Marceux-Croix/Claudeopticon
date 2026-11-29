// The ticket button drawings: one rounded background for every button, and a tip label that holds its whole text.

import { expect, test } from 'claude-code/testing'
import { CHIP_H, CHIP_W, chipSvg, tipSvg } from '../hooks/ticket-button-art'

test('every button background is the same rounded drawing, a little larger than a glyph', () => {
  const chip = chipSvg()
  expect(chipSvg()).toEqual(chip)
  expect([chip.width, chip.height]).toEqual([CHIP_W, CHIP_H])
  expect(chip.source).toContain('rx="4"')
  // the size of the button's own hover highlight.
  expect([CHIP_W, CHIP_H]).toEqual([21, 16])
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
