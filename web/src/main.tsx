import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { ErrorReporting } from './errors/ErrorReporting.tsx'
import { EventsProvider } from './events/EventsProvider.tsx'
import './index.css'
import { registerOffline } from './offline/register.ts'
import { pythonPreloader } from './python/preload.ts'
import { getPythonRunner } from './python/runner.ts'
import { routes } from './routes.tsx'

// The router reads the address bar and shows the matching page from routes.tsx.
const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      {/* Records crashes for the owner to read (errors/errorReport.ts). */}
      <ErrorReporting />
      <EventsProvider>
        <RouterProvider router={router} />
      </EventsProvider>
    </AuthProvider>
  </StrictMode>,
)

// Start loading Python in the background (about 13 MB, kept by the browser
// after the first visit), so it's ready by the time a code editor needs it
// (v1 spec, F4). Only on a page that can show an editor, and never for a
// learner who is saving data: python/preload.ts has the rule.
const preloadPython = pythonPreloader(() => {
  getPythonRunner()
    .start()
    .catch(() => {
      // Nothing to do here: each code editor shows its own message.
    })
})

// The page the app opened on, then every page the learner moves to.
preloadPython(router.state.location.pathname)
router.subscribe((state) => preloadPython(state.location.pathname))

// Keep the app's files on the device, so it opens without a network
// (public/sw.js). The build's commit tells one app version from the next.
registerOffline(__CONTENT_BUILD__)
