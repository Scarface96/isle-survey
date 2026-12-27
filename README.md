# Isle Survey

Type any words and get an imaginary island, drawn as a hiking map. Then find the best walk across it.

**[Open it in your browser](https://scarface96.github.io/isle-survey/)**

![A contour map of an island with peaks, lakes, rivers and villages](docs/preview.png)

The same words always give the same island. Drag the two pins, choose the quickest, gentlest or shortest way, and read the time, the climb and the height profile. The address keeps the island, so `#quiet-otter-1` can be shared.

Pins also move with the arrow keys, and `Shift` takes bigger steps.

## How it works

- `src/island.ts` shapes the land with layered noise, fills hollows until all water can reach the sea, and lets rivers grow where enough of it gathers. Peaks, lakes and sheltered village sites are found in the result.
- `src/contours.ts` turns the heights into contour lines with marching squares.
- `src/route.ts` searches for a route with A*. Walking speed follows Tobler's hiking function, `6·exp(−3.5·|slope + 0.05|)` km/h, with six minutes added to wade each river.
- `src/draw.ts` paints the sheet on a canvas and places names where they don't cover each other.
- The tests follow water from all over the island down to the sea, check that routes never leave dry land, and compare A* with a search that uses no estimate.

The islands and their names are made up.

## Run it

You need Node.js 22.18 or newer.

```sh
npm install
npm start        # builds, then serves http://localhost:8080
npm run check    # type-check everything, tests included
npm test         # run the tests
```

`src/` holds the TypeScript. `npm run build` compiles it to plain JavaScript modules in `docs/js/`, which are committed, so the `docs/` folder works as it is on any static host.

## Put it online

It is hosted with GitHub Pages from the `main` branch. Every push to `main` updates the site.
