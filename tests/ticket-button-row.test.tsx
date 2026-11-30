// The ticket button row: the backgrounds drawn in the card's own image, each on the slot its button takes.

import { expect, test } from 'claude-code/testing'
import { buttonRow, withButtonRow } from '../hooks/ticket-button-row'

const CARD = { source: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect/></svg>', width: 400, height: 200, alt: 'Open: a ticket' }

test('the slots are whole percents that end clear of the right and bottom edges', () => {
  for (const [w, h, n] of [[400, 200, 6], [300, 150, 3], [620, 320, 1], [210, 120, 6], [200, 100, 6]] as const) {
    const row = buttonRow(w, h, n)
    for (const value of Object.values(row)) {
      expect(Number.isInteger(value)).toBe(true)
    }
    expect(row.left + n * row.chip + (n - 1) * row.gap).toBeLessThan(100)
    expect(row.top + row.height).toBeLessThan(100)
    expect(row.left).toBeGreaterThan(0)
  }
})

test('each background is drawn exactly on its slot, all of one size, last in the card', () => {
  const { card, row } = withButtonRow(CARD, 3)
  expect(row).toEqual(buttonRow(400, 200, 3))
  const rects = [...card.source.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="5"/g)].map(m => m.slice(1).map(Number))
  expect(rects.length).toBe(3)
  rects.forEach(([x, y, w, h], i) => {
    expect(Math.abs(x! - ((row!.left + i * (row!.chip + row!.gap)) * 400) / 100)).toBeLessThan(0.01)
    expect(Math.abs(y! - (row!.top * 200) / 100)).toBeLessThan(0.01)
    expect([w, h]).toEqual([rects[0]![2], rects[0]![3]])
  })
  expect(card.source.endsWith('</svg>')).toBe(true)
  expect([card.width, card.height, card.alt]).toEqual([CARD.width, CARD.height, CARD.alt])
})

test('a background is a little larger than the widest button on screen, at the desktop scale of about 0.9', () => {
  const { row } = withButtonRow(CARD, 1)
  expect((row!.chip * 400 * 0.9) / 100).toBeGreaterThanOrEqual(24)
  expect((row!.height * 200 * 0.9) / 100).toBeGreaterThanOrEqual(21)
})

test('a card with no buttons, or an image with no end tag, is left as it is', () => {
  expect(withButtonRow(CARD, 0)).toEqual({ card: CARD })
  const broken = { ...CARD, source: '<svg' }
  expect(withButtonRow(broken, 2)).toEqual({ card: broken })
})
