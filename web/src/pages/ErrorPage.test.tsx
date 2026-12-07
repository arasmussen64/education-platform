import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportError } from '../errors/reporter.ts'
import { ErrorPage } from './ErrorPage.tsx'

// The real reporter saves to the database; here it only notes the call.
vi.mock('../errors/reporter.ts', () => ({ reportError: vi.fn() }))

const BROKEN = new Error('This page is broken')

/** A page that fails as soon as it's drawn. */
function Broken(): never {
  throw BROKEN
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the "Something went wrong" page', () => {
  it('offers a reload, and reports the error for the owner to read', async () => {
    // React and the page both log the error; keep the test's output clean.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const router = createMemoryRouter([
      { path: '/', element: <Broken />, errorElement: <ErrorPage /> },
    ])
    render(<RouterProvider router={router} />)
    expect(
      await screen.findByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reload the page' }),
    ).toBeInTheDocument()
    expect(reportError).toHaveBeenCalledWith(BROKEN, 'route')
  })
})
