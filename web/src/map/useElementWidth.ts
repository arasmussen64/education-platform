import { useLayoutEffect, useRef, useState } from 'react'

/**
 * The width of an element in pixels, kept up to date as the window changes.
 * The map's picture needs it to decide how many columns fit: a phone gets
 * two, a laptop five. Until the element has been measured (and in tests,
 * where nothing has a size), it is `fallback`.
 */
export function useElementWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  // A layout effect runs before the browser paints, so the picture is never
  // seen at the wrong width first.
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const measured = element.getBoundingClientRect().width
      if (measured > 0) setWidth(Math.floor(measured))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}
