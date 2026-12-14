import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ReplicationTimeline from './replication-timeline.tsx'

/**
 * The drawing in "Replication", held to the lesson's own pair: db1 and its
 * copy db2, 150 ms away, so asynchronous confirms at 2 ms and synchronous
 * at 302 ms, after the 300 ms round trip.
 */
describe('replication-timeline', () => {
  it('shows both kinds with the lesson’s times', () => {
    render(<ReplicationTimeline />)
    expect(screen.getByText('Asynchronous: confirm, then send')).toBeTruthy()
    expect(
      screen.getByText('Synchronous: send, wait, then confirm'),
    ).toBeTruthy()
    for (const ms of ['0 ms', '2 ms', '150 ms', '300 ms', '302 ms']) {
      expect(screen.getAllByText(ms).length).toBeGreaterThan(0)
    }
    expect(
      screen.getByText(
        '2 to 150 ms: confirmed, on db1 alone. Lost if db1 dies now.',
      ),
    ).toBeTruthy()
  })
})
