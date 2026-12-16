import React from 'react'
import { PMARK_EYE_L, PMARK_EYE_R, PMARK_FACE, PMARK_P, PMARK_VIEWBOX } from './pmark-paths'

/**
 * The Pintella P mark with living eyes: they blink every few seconds and now and then glance
 * left and right, like the mark on pintella.ai (CSS in octotek-brand.css, still under reduced
 * motion). The face is filled with the tile color so the P reads as cut out. Decorative.
 */
export function AnimatedPMark({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      viewBox={PMARK_VIEWBOX}
      aria-hidden
      focusable="false"
      className={className}
      data-pintella-pmark=""
    >
      <path d={PMARK_P} fill="#ffffff" />
      <path d={PMARK_FACE} fill="var(--octotek-charcoal)" />
      <g data-pmark-look="">
        <g data-pmark-blink="">
          <path d={PMARK_EYE_L} fill="#ffffff" />
          <path d={PMARK_EYE_R} fill="#ffffff" />
        </g>
      </g>
    </svg>
  )
}
