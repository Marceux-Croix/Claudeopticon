/**
 * The ticket button row: the buttons' rounded backgrounds, drawn into the card's own image, and the slots, in whole
 * percent of the card, where the buttons sit over them. One image per card: an image for each background, hover background
 * and tip (1.1.8 to 1.1.11) left a large board blank on the desktop, with nothing in any log.
 */

import type { Card } from './card-types'

/**
 * A background's size, its gap to the next and the row's offsets from the card's right and bottom edges, in the card image's
 * px. The desktop scales a card down to the pane (CELL_PX overestimates a cell, about 10%), so these are about 10% above the
 * size on screen: 26 by 22 there, just larger than the widest button's highlight, 10 px apart ().
 */
const CHIP_W = 29
const CHIP_H = 24
const CHIP_GAP = 11
const ROW_RIGHT = 20
const ROW_BOTTOM = 10

/** The background's corner radius, as the button's own hover highlight draws it. */
const CHIP_RX = 5

/** A gray that lets the card show through, so the background reads on light and dark cards. */
const CHIP_FILL = 'rgba(128,128,128,0.16)'

/** Where the buttons sit, in whole percent of the card: the pane takes a percentage only whole. */
export type ButtonRow = {
  /** From the card's left edge to the first background. */
  left: number
  /** From the card's top edge to the row. */
  top: number
  /** One background's width. */
  chip: number
  /** The gap between two backgrounds. */
  gap: number
  /** The row's height. */
  height: number
}

/** `px` of `of` as a whole percent, never 0. */
function percent(px: number, of: number): number {
  return Math.max(1, Math.round((px * 100) / of))
}

/**
 * The slots of `count` buttons at the lower right of a card `width` by `height` px. On a card too narrow for the row, the
 * gap and the right offset shrink to 1%, then the backgrounds, so the row always ends inside the card.
 */
export function buttonRow(width: number, height: number, count: number): ButtonRow {
  const n = Math.max(1, count)
  let chip = percent(CHIP_W, width)
  let gap = percent(CHIP_GAP, width)
  let right = percent(ROW_RIGHT, width)
  if (n * chip + (n - 1) * gap + right >= 100) {
    gap = 1
    right = 1
    chip = Math.min(chip, Math.max(1, Math.floor((98 - (n - 1)) / n)))
  }
  const rowHeight = percent(CHIP_H, height)

  return {
    left: Math.max(0, 100 - right - n * chip - (n - 1) * gap),
    top: Math.max(0, 100 - percent(ROW_BOTTOM, height) - rowHeight),
    chip,
    gap,
    height: rowHeight,
  }
}

/** A px value cut to two places, for the SVG. */
function px(value: number): string {
  return String(Math.round(value * 100) / 100)
}

/**
 * The card with the backgrounds of `count` buttons drawn last in its image, each exactly on its slot, and the slots.
 * No row with no buttons.
 */
export function withButtonRow(card: Card, count: number): { card: Card; row?: ButtonRow } {
  const end = card.source.lastIndexOf('</svg>')
  if (count <= 0 || end < 0) {
    return { card }
  }
  const row = buttonRow(card.width, card.height, count)
  const y = (row.top * card.height) / 100
  const w = (row.chip * card.width) / 100
  const h = (row.height * card.height) / 100
  const chips = Array.from({ length: count }, (_, i) => {
    const x = ((row.left + i * (row.chip + row.gap)) * card.width) / 100

    return `<rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" rx="${CHIP_RX}" fill="${CHIP_FILL}"/>`
  }).join('')

  return { card: { ...card, source: `${card.source.slice(0, end)}${chips}${card.source.slice(end)}` }, row }
}
