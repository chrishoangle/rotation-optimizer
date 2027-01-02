# Rotation Optimizer

Plans a rotating networking dinner: students stay at their tables, alumni
hosts move each round, and everyone is matched by shared interests. No pair
meets twice, and the solver says whether its plan is proven to be the best
one under those rules.

**Try it:** https://chrishoangle.github.io/rotation-optimizer/. It solves your
own event in the browser, with no account and no server.

**Running a real event?** The
[dinner planner](https://chrishoangle.github.io/rotation-optimizer/app/) also
prints seating charts and host cards, runs the clock on the night, and
re-plans when someone cancels. See [docs/planner.md](docs/planner.md).

## The result it started from

I planned a real alumni dinner by hand: 10 host tables, 10 student groups
(called fams), 67 admitted students, and 2 rounds. My plan followed every rule
and scored 309, with 3 pairings that shared no interest. The solver's plan
scores 341 with 2, and a counting argument shows that no plan can have fewer
than 2. Hosts and fams are described by field and group only.

## How it works

Each possible seat is a yes or no decision: does host h sit with fam f in
round r? For the dinner that is 10 x 10 x 2 = 200 decisions, under three rules:

1. Each host sits at one table per round.
2. Each fam has one host per round.
3. No host and fam meet twice.

A pairing scores by how much the two lists of words overlap:

```
score(h, f) = round(100 * shared words / all distinct words across both lists)
```

It is 0 when nothing matches and 100 when the lists are the same. Dividing by
all the words keeps a host who lists everything from looking like the best
match for everyone.

The solver looks for the plan with the highest total. While it searches, it
also keeps an upper bound that no plan can pass. When the bound meets the best
score found, that plan is proven best. If the time limit comes first, the
output says the plan is not proven.

There are two solvers. The Python package uses Google OR-Tools CP-SAT. The web
pages use HiGHS, compiled to WebAssembly. Tests require the same best score
from both on 51 scheduling cases.

On this 10 by 10 example with a 10 second limit, both find the same scores.
CP-SAT proves them in under 0.1 seconds for up to 3 rounds, and does not finish
the proof at 4, 5, or 10 rounds. HiGHS proves all of those in under 0.1
seconds. The full tables, with hardware and versions, are in
[docs/algorithm.md](docs/algorithm.md), along with the formal model, uneven
counts, rules, and how a re-plan keeps the printed schedule.

## Use the Python package

Requires Python 3.10 or newer. The only runtime dependency is `ortools`.

```bash
git clone https://github.com/chrishoangle/rotation-optimizer.git
cd rotation-optimizer
pip install -e ".[test]"
python examples/stew_dinner.py
```

The first lines of output:

```
========================================================================
Total match score: 341
Objective bound:   341 (PROVED OPTIMAL)
Solver runtime:    0.011 s
========================================================================
```

Measured on Python 3.10.12 and OR-Tools 9.15.6755 in a 4 vCPU aarch64 Linux VM
on an Apple Silicon MacBook Pro, 0.011 s in each of 5 runs. Several plans reach
341. The example uses one worker so it prints the same one every time.

To plan from your own spreadsheets, in the format of
[`templates/hosts.csv`](templates/hosts.csv) and
[`templates/fams.csv`](templates/fams.csv):

```bash
rotation-optimizer --hosts templates/hosts.csv --fams templates/fams.csv \
  --rounds 2 --out-csv schedule.csv --out-html seating_chart.html
```

The command line tool does not take rules or cancellations yet.

## Host the site yourself

The built site is plain files in [`docs/`](docs/), and no server code runs.

- **On GitHub Pages:** fork the repo, then in Settings, Pages, deploy from
  branch `main`, folder `/docs`. Keep the name `rotation-optimizer`, because
  the built links start with it.
- **On your own computer**, with Node 22 or newer:

  ```bash
  cd showcase && npm ci && npm run build
  python3 -m http.server 3000 -d out
  ```

  Then open http://localhost:3000.

## What is where

| Folder | What it holds |
|---|---|
| [`src/rotation_optimizer/`](src/rotation_optimizer/) | The Python package |
| [`showcase/`](showcase/) | The project site, in Next.js |
| [`web/`](web/) | The dinner planner, in TypeScript |
| [`app/`](app/) | The Streamlit version of the planner |
| [`docs/`](docs/) | The built site, and the notes |
| [`legacy/`](legacy/) | The first project page |

Run the tests:

```bash
python -m pytest tests/
cd web && npm ci && npm test
cd showcase && npm ci && npm test && npm run test:e2e
```

After changing `web/` or `showcase/`, rebuild what GitHub Pages serves with
`npm run build` in `web/`, or `npm run build:pages` in `showcase/`.
