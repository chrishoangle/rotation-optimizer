# Showcase

The portfolio site for Rotation Optimizer: a landing page, a form that solves
your own event, animated results, a before and after comparison, and an
explanation of the algorithm.

It holds no copy of the algorithm. Planning, scoring, and pairing explanations
are imported from [`../web/src`](../web/src), and the example's numbers come
from [`../docs/site-data.json`](../docs/site-data.json).

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests, including the example's proven score
npm run test:e2e   # Playwright, on desktop and phone sizes
```

Playwright needs a browser once: `npx playwright install chromium`.

`npm run build:pages` builds with the GitHub Pages address and copies the
result into `../docs`. It never touches `docs/app`, the full planner.

| Path | What |
|---|---|
| `src/app/` | The five pages |
| `src/components/` | Page parts. `ui/` holds shadcn/ui and Magic UI components |
| `src/lib/event.ts` | The form's checks, and the simple rotation used as a baseline |
| `src/worker/` | The solver in a Web Worker |
| `e2e/`, `test/` | Playwright and unit tests |

Built with Next.js, Tailwind CSS, shadcn/ui, Magic UI, and Motion. The number
ticker and shimmer button are lightly edited from the Magic UI originals: the
ticker settles faster, and the button has no inner glow.
