export function fakeScroller(el: HTMLElement, scrollWidth: number, clientWidth: number, start = 0) {
  let left = start
  Object.defineProperty(el, 'scrollWidth', { value: scrollWidth, configurable: true })
  Object.defineProperty(el, 'clientWidth', { value: clientWidth, configurable: true })
  Object.defineProperty(el, 'scrollLeft', {
    configurable: true,
    get: () => left,
    set: (value: number) => {
      left = value
    },
  })
}

export function wheel(el: Element, init: WheelEventInit) {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init })
  el.dispatchEvent(event)
  return event
}

export function fakeScrollTop(el: HTMLElement, start = 0) {
  let top = start
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = value
    },
  })
}

export function touch(el: Element, type: string, x: number, y: number, init: { cancelable?: boolean; at?: number } = {}) {
  const event = new Event(type, { bubbles: true, cancelable: init.cancelable ?? true })
  Object.defineProperty(event, 'touches', { value: type === 'touchend' ? [] : [{ clientX: x, clientY: y }] })
  if (init.at !== undefined) Object.defineProperty(event, 'timeStamp', { value: init.at })
  el.dispatchEvent(event)
  return event
}
