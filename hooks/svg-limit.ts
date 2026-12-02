/** The card the pane can draw: a card over the engine's Svg source limit becomes a short notice. */

import { LABEL, stage } from './card-stage'
import { MAX_SVG_SOURCE } from './pane-constants'

const NOTICE = 'This card is too long to draw. Press Shorten long items.'

/** A card as the pane takes it. */
export type DrawnCard = { source: string; width: number; height: number; alt: string; isInteractive?: true }

/**
 * `drawn` when its source is within the limit; else a small card that says the card is too long. The engine refuses
 * the whole pane for one Svg source over the limit, and the full-text switch that caused it would be gone with the pane.
 */
export function drawable(drawn: DrawnCard): DrawnCard {
  if (drawn.source.length <= MAX_SVG_SOURCE) {
    return drawn
  }

  return stage(56, `<text x="14" y="34" fill="${LABEL}" font-size="13">${NOTICE}</text>`, NOTICE)
}
