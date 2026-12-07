import { type RefObject, useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/**
 * After a move to another page, puts keyboard focus on the new page's main
 * heading. The app swaps pages without reloading, so without this the focus
 * would stay on the link that was pressed (or be lost with it), and a
 * screen reader would say nothing about the new page.
 *
 * It leaves the focus alone:
 * - when the app first opens: the browser starts at the top by itself;
 * - when only the part after "?" or "#" changed: that's the same page;
 * - when the address has a "#place": the page that was asked for a place
 *   in it (a topic, the map) scrolls there itself, and moving focus to the
 *   heading would pull the screen back up.
 */
export function useFocusOnNewPage(main: RefObject<HTMLElement | null>) {
  const { pathname, hash } = useLocation()
  const lastPath = useRef(pathname)
  // Read through a ref, so the effect below runs for a new path only: a
  // "#" added later on the same page is that page's business.
  const hashRef = useRef(hash)
  useEffect(() => {
    hashRef.current = hash
  }, [hash])

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    if (hashRef.current) return
    // A page that is still loading its own data may have no heading yet;
    // the content area itself is the next best place to start.
    const target = main.current?.querySelector('h1') ?? main.current
    if (!target) return
    // -1 lets code focus an element that Tab never stops at.
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus()
  }, [pathname, main])
}
