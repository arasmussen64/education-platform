/**
 * An order book as a ladder of prices: sellers' asks above, buyers' bids
 * below, and the spread as the empty gap between the lowest ask and the
 * highest bid. Shown in "How trading works", with the made-up book of that
 * topic's worked example.
 *
 * "Bids highest first, asks lowest first" is two sorted lists in words. On
 * one ladder, dearest at the top, both best prices meet in the middle and
 * the spread is a space you can see. Each bar is the number of shares
 * waiting at that price: a market order to buy eats the asks from the gap
 * upwards.
 *
 * Asks and bids are the second and first chart colours, and they also sit
 * on opposite sides of the prices and are named, so the colour only
 * repeats what the place already says.
 */

const ASKS = [
  { price: 100.25, shares: 1000 },
  { price: 100.1, shares: 400 },
  { price: 100.05, shares: 200 },
]
const BIDS = [
  { price: 99.95, shares: 300 },
  { price: 99.9, shares: 500 },
  { price: 99.8, shares: 1000 },
]

/** Units of the drawing for one share: 1,000 shares is a bar of 70. */
const SCALE = 0.07
const ROW = 34
const ASKS_TOP = 30
const BIDS_TOP = 184

const PRICE = 'fill-ink font-mono text-[13px] tabular-nums'
const SHARES = 'fill-ink text-[12px] tabular-nums'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'

export default function OrderBook() {
  const bestAsk = ASKS[ASKS.length - 1].price
  const bestBid = BIDS[0].price

  return (
    <svg
      viewBox="0 0 340 314"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <text x="212" y="16" className={NAME}>
        asks: sellers
      </text>
      <text x="212" y="302" className={NOTE}>
        bars: shares waiting
      </text>

      {/* The asks, dearest at the top, their bars to the right. */}
      {ASKS.map((ask, index) => {
        const y = ASKS_TOP + index * ROW
        return (
          <g key={ask.price}>
            <text x="170" y={y + 19} textAnchor="middle" className={PRICE}>
              {ask.price.toFixed(2)}
            </text>
            <rect
              x="212"
              y={y + 3}
              width={ask.shares * SCALE}
              height={ROW - 8}
              rx="3"
              className="fill-series-2"
            />
            <text
              x={212 + ask.shares * SCALE + 6}
              y={y + 19}
              className={SHARES}
            >
              {ask.shares.toLocaleString('en-US')}
            </text>
          </g>
        )
      })}
      <text
        x="128"
        y={ASKS_TOP + 2 * ROW + 12}
        textAnchor="end"
        className={NAME}
      >
        the ask
      </text>
      <text
        x="128"
        y={ASKS_TOP + 2 * ROW + 28}
        textAnchor="end"
        className={NOTE}
      >
        the lowest seller
      </text>

      {/* The gap nobody is offering in. */}
      <path d="M136 132 H204" className="stroke-ink" strokeDasharray="4 3" />
      <path d="M136 184 H204" className="stroke-ink" strokeDasharray="4 3" />
      <path
        d="M170 136 V180"
        className="fill-none stroke-ink"
        markerStart="url(#order-book-arrow)"
        markerEnd="url(#order-book-arrow)"
      />
      <text x="180" y="162" className={NAME}>
        the spread: {(bestAsk - bestBid).toFixed(2)}
      </text>

      {/* The bids, highest at the top, their bars to the left. */}
      {BIDS.map((bid, index) => {
        const y = BIDS_TOP + index * ROW
        return (
          <g key={bid.price}>
            <text x="170" y={y + 21} textAnchor="middle" className={PRICE}>
              {bid.price.toFixed(2)}
            </text>
            <rect
              x={128 - bid.shares * SCALE}
              y={y + 5}
              width={bid.shares * SCALE}
              height={ROW - 8}
              rx="3"
              className="fill-series-1"
            />
            <text
              x={128 - bid.shares * SCALE - 6}
              y={y + 21}
              textAnchor="end"
              className={SHARES}
            >
              {bid.shares.toLocaleString('en-US')}
            </text>
          </g>
        )
      })}
      <text x="212" y={BIDS_TOP + 14} className={NAME}>
        the bid
      </text>
      <text x="212" y={BIDS_TOP + 30} className={NOTE}>
        the highest buyer
      </text>
      <text x="128" y="302" textAnchor="end" className={NAME}>
        bids: buyers
      </text>

      <defs>
        <marker
          id="order-book-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
      </defs>
    </svg>
  )
}
