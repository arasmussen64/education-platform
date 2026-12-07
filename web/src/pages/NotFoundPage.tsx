import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle.ts'

// Shown for any address that doesn't match a page.
export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <section>
      <h1 className="text-3xl font-bold sm:text-4xl">Page not found</h1>
      <p className="mt-2 text-muted">
        There is nothing at this address.{' '}
        <Link to="/" className="underline">
          Go to Today
        </Link>
      </p>
    </section>
  )
}
