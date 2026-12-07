import { useEffect } from 'react'
import { APP_NAME } from '../config.ts'

/** What the browser tab shows for a page: "Topic map · <the app's name>". */
export function pageTitle(page: string): string {
  return `${page} · ${APP_NAME}`
}

/**
 * Names the page in the browser tab, the history and the bookmarks. A
 * screen reader reads the title first, so it is how a learner who can't see
 * the page knows which one opened. Each page calls this beside its `<h1>`,
 * with the same words.
 */
export function usePageTitle(page: string) {
  useEffect(() => {
    document.title = pageTitle(page)
  }, [page])
}
