/**
 * The pair of loss curves that means overfitting, from the seven rows of
 * the lesson's table: both losses fall until epoch 28, then the training
 * loss keeps falling while the validation loss turns and climbs. Shown in
 * "Regularization".
 *
 * Drawn as a plain line chart because the lesson calls this shape "the
 * signature" of overfitting and a table can't show a shape. Only the seven
 * measured epochs are plotted, each with a marker, joined by straight
 * lines: nothing between them is made up. Each line is named at its end and
 * has its own marker shape (round, square), so colour isn't needed to tell
 * them apart; the numbers themselves are the table just above the figure.
 */

/** Epoch, training loss, validation loss: the lesson's table. */
const ROWS = [
  [1, 1.524, 1.483],
  [10, 0.456, 0.541],
  [28, 0.344, 0.478],
  [50, 0.266, 0.524],
  [100, 0.15, 0.749],
  [200, 0.074, 1.419],
  [300, 0.028, 2.115],
]
/** The epoch where the validation loss is lowest. */
const BEST = 28

const LEFT = 34
const RIGHT = 346
const TOP = 14
const BASE = 186
const MAX_LOSS = 2.25

const px = (epoch: number) => LEFT + (epoch / 300) * (RIGHT - LEFT)
const py = (loss: number) => BASE - (loss / MAX_LOSS) * (BASE - TOP)

const line = (column: 1 | 2) =>
  'M' + ROWS.map((row) => `${px(row[0])} ${py(row[column])}`).join(' L')

const TICK = 'fill-muted text-[11px] tabular-nums'
const NOTE = 'fill-ink text-[12px]'

export default function OverfittingCurves() {
  return (
    <svg
      viewBox="0 0 360 222"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
    >
      {/* Loss, up the side. */}
      {[0, 0.5, 1, 1.5, 2].map((loss) => (
        <g key={loss}>
          <path
            d={`M${LEFT} ${py(loss)} H${RIGHT}`}
            className={loss === 0 ? 'stroke-line-strong' : 'stroke-line'}
          />
          <text x={LEFT - 6} y={py(loss) + 4} textAnchor="end" className={TICK}>
            {loss.toFixed(1)}
          </text>
        </g>
      ))}
      {/* Epochs, along the bottom. */}
      {[0, 100, 200, 300].map((epoch) => (
        <text
          key={epoch}
          x={px(epoch)}
          y={BASE + 16}
          textAnchor="middle"
          className={TICK}
        >
          {epoch}
        </text>
      ))}
      <text x={px(150)} y={BASE + 32} textAnchor="middle" className={TICK}>
        epoch
      </text>

      {/* Where the validation loss turns. */}
      <path
        d={`M${px(BEST)} ${BASE} V${TOP}`}
        className="stroke-ink"
        strokeDasharray="3 3"
      />
      <text x={px(BEST) + 8} y={py(1.95)} className={NOTE}>
        epoch 28: validation loss
      </text>
      <text x={px(BEST) + 8} y={py(1.95) + 15} className={NOTE}>
        is at its lowest. After it,
      </text>
      <text x={px(BEST) + 8} y={py(1.95) + 30} className={NOTE}>
        the network overfits.
      </text>

      <path
        d={line(1)}
        className="fill-none stroke-series-1"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={line(2)}
        className="fill-none stroke-series-2"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* The measured epochs: round for training, square for validation. */}
      {ROWS.map(([epoch, training, validation]) => (
        <g key={epoch} className="stroke-card" strokeWidth="1.5">
          <circle
            cx={px(epoch)}
            cy={py(training)}
            r="4"
            className="fill-series-1"
          />
          <rect
            x={px(epoch) - 3.5}
            y={py(validation) - 3.5}
            width="7"
            height="7"
            className="fill-series-2"
          />
        </g>
      ))}

      {/* Each line named where it ends. */}
      <text
        x={px(300) - 10}
        y={py(2.115) + 4}
        textAnchor="end"
        className={`${NOTE} font-semibold`}
      >
        validation loss
      </text>
      <text
        x={px(300)}
        y={py(0.028) - 12}
        textAnchor="end"
        className={`${NOTE} font-semibold`}
      >
        training loss
      </text>
    </svg>
  )
}
