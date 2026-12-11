import React from 'react'

const SIDEWAYS_AFTER_PX = 4
const BY_HAND_AFTER_PX = 24
const BROWSER_ANSWERS_WITHIN_MS = 120
const FINGER_RESTED_MS = 80
const NEW_SPEED_SHARE = 0.6
const GLIDE_KEEPS_PER_MS = 0.996
const GLIDE_STARTS_PX_PER_MS = 0.2
const GLIDE_ENDS_PX_PER_MS = 0.02
const GLIDE_FASTEST_PX_PER_MS = 4
const AT_THE_EDGE_PX = 1
const BROWSER_SCROLLS_UP_AND_DOWN = 'pan-y pinch-zoom'
const HANDLES_ITS_OWN_TOUCH = 'none'

type Way = 'left' | 'top'
type Drag = {
  x: number
  y: number
  from: Record<Way, number>
  way: Way | null
  unansweredSince: number
  along: number
  at: number
  speed: number
}

const SCROLL_OF: Record<Way, 'scrollLeft' | 'scrollTop'> = { left: 'scrollLeft', top: 'scrollTop' }

function handlesItsOwnTouch(target: EventTarget | null, scroller: HTMLElement): boolean {
  for (let node = target instanceof Element ? target : null; node && node !== scroller; node = node.parentElement) {
    if (getComputedStyle(node).touchAction === HANDLES_ITS_OWN_TOUCH) return true
  }
  return false
}

function wayByHand(drag: Drag, across: number, down: number, now: number): Way | null {
  if (Math.abs(across) > Math.abs(down)) return Math.abs(across) >= SIDEWAYS_AFTER_PX ? 'left' : null
  if (Math.abs(down) < BY_HAND_AFTER_PX) return null
  drag.unansweredSince ||= now
  return now - drag.unansweredSince >= BROWSER_ANSWERS_WITHIN_MS ? 'top' : null
}

function startByHand(drag: Drag, way: Way, finger: Touch, scroller: HTMLElement, now: number) {
  drag.way = way
  drag.x = finger.clientX
  drag.y = finger.clientY
  drag.from = { left: scroller.scrollLeft, top: scroller.scrollTop }
  drag.along = 0
  drag.at = now
}

export function useOneWayTouchScroll(ref: React.RefObject<HTMLElement>, disabled?: boolean) {
  React.useEffect(() => {
    if (disabled) return
    const el = ref.current
    if (!el) return
    let drag: Drag | null = null
    let gliding = 0
    const touchActionBefore = el.style.touchAction
    el.style.touchAction = BROWSER_SCROLLS_UP_AND_DOWN

    const glide = (way: Way, fingerSpeed: number) => {
      let speed = Math.max(-GLIDE_FASTEST_PX_PER_MS, Math.min(GLIDE_FASTEST_PX_PER_MS, -fingerSpeed))
      if (Math.abs(speed) < GLIDE_STARTS_PX_PER_MS) return
      const key = SCROLL_OF[way]
      let at = el[key]
      let then = performance.now()
      const step = (now: number) => {
        const elapsed = Math.max(0, now - then)
        then = now
        at += speed * elapsed
        el[key] = at
        speed *= GLIDE_KEEPS_PER_MS ** elapsed
        const stopped = Math.abs(speed) < GLIDE_ENDS_PX_PER_MS || Math.abs(el[key] - at) > AT_THE_EDGE_PX
        gliding = stopped ? 0 : requestAnimationFrame(step)
      }
      gliding = requestAnimationFrame(step)
    }

    const onStart = (event: TouchEvent) => {
      cancelAnimationFrame(gliding)
      gliding = 0
      const finger = event.touches[0]
      drag =
        event.touches.length === 1 && finger && !handlesItsOwnTouch(event.target, el)
          ? {
              x: finger.clientX,
              y: finger.clientY,
              from: { left: el.scrollLeft, top: el.scrollTop },
              way: null,
              unansweredSince: 0,
              along: 0,
              at: event.timeStamp,
              speed: 0,
            }
          : null
    }

    const onMove = (event: TouchEvent) => {
      if (!drag) return
      const finger = event.touches[0]
      if (event.touches.length !== 1 || !finger || (!drag.way && !event.cancelable)) {
        drag = null
        return
      }
      const way = drag.way ?? wayByHand(drag, finger.clientX - drag.x, finger.clientY - drag.y, event.timeStamp)
      if (!way) return
      if (!drag.way) startByHand(drag, way, finger, el, event.timeStamp)
      if (event.cancelable) event.preventDefault()
      const along = way === 'left' ? finger.clientX - drag.x : finger.clientY - drag.y
      el[SCROLL_OF[way]] = drag.from[way] - along
      const elapsed = event.timeStamp - drag.at
      if (elapsed > 0) drag.speed = NEW_SPEED_SHARE * ((along - drag.along) / elapsed) + (1 - NEW_SPEED_SHARE) * drag.speed
      drag.along = along
      drag.at = event.timeStamp
    }

    const onEnd = (event: TouchEvent) => {
      const done = drag
      drag = null
      if (done?.way && event.timeStamp - done.at <= FINGER_RESTED_MS) glide(done.way, done.speed)
    }

    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd, { passive: true })
    el.addEventListener('touchcancel', onEnd, { passive: true })
    return () => {
      cancelAnimationFrame(gliding)
      el.style.touchAction = touchActionBefore
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
    }
  }, [ref, disabled])
}
