// Whether the learner sees the map as a picture or as a list, kept on this
// device. A convenience, not a record: it lives in localStorage, which can
// be empty or missing (a private window, cleared site data), and then the
// map is the picture, as it is by default.

export type MapView = 'picture' | 'list'

const VIEW_KEY = 'map:view'

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** The view the learner chose on this device: the picture, unless they said. */
export function recallMapView(
  storage: Pick<Storage, 'getItem'> | null = defaultStorage(),
): MapView {
  try {
    return storage?.getItem(VIEW_KEY) === 'list' ? 'list' : 'picture'
  } catch {
    return 'picture'
  }
}

/** Remembers that choice, or forgets it when it's back to the picture. */
export function rememberMapView(
  view: MapView,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = defaultStorage(),
): void {
  try {
    if (view === 'list') storage?.setItem(VIEW_KEY, 'list')
    else storage?.removeItem(VIEW_KEY)
  } catch {
    // Storage that's full or switched off: the choice lasts for this visit.
  }
}
