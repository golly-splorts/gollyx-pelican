# Hex simulator plan

Build `gollyx-hex-pelican`, a copy of `gollyx-star-viii-pelican` (the Star VIII Cup site) with "star" renamed to "hex", and retrofit its simulator to run Star Wars on a hexagonal grid. Star Wars is the two-color cellular automaton (CA) the Star sites use, with rule B2/S345/C4: a dead cell is born with exactly 2 live neighbors, a live cell survives with 3, 4, or 5, and each cell has 4 states (alive, two "dead wait" generations during which it cannot be reborn, and dead).

## Steps

1. Copy the git-tracked files of `gollyx-star-viii-pelican` into `gollyx-hex-pelican` at the repo root (this skips `output/` and `__pycache__/`).
2. Rename files: `pelican/content/simulator/star_life.html` and `star_life.js` (the simulator page and script) to `hex_life.html` and `hex_life.js`; `pelican/theme/static/img/star-cup.png` and `star-favicon.png` (navbar logo and favicon) to `hex-cup.png` and `hex-favicon.png`.
3. Run the find/replace over the copied text files, using the rules under Naming below.
4. Check the replace with grep: no "star" or "viii" left except "Star Wars", and the count of words containing "start" (flex-start, ontouchstart, zeroStart, and so on) equal to the Star VIII count.
5. Retrofit `hex_life.js`: grid geometry, six-neighbor counting, rendering, mouse picking, and the victory window, per Grid geometry, Rule, and Rendering below.
6. Update `hex_life.html`: page title, the paragraph describing the rule, and crisp canvas scaling.
7. Verify headless with a Node harness kept in the session scratchpad, per Verification below.
8. Verify in the browser: build the site with Pelican, serve it locally, and drive the simulator in a headless browser.
9. Keep the Decisions section of this file current as execution adds decisions.

## Decisions

### Cup

- **Union**: cascadia, a third union beside golly (Hellmouth) and peninsula (Star), with its own 20 teams: Puget Sound League and Columbia River League, Cedar and Basalt divisions, Pacific Northwest towns (`teams/cascadia_real.json` and `cascadia_test.json` in gollyx-automator-data). League shape and season length are Star's: 11-day seasons, then LDS (best of 5), LCS (best of 7) and the cup series (best of 7).
- **Cup series label**: HXS. HCS is the Hellmouth Cup Series.
- **Rule**: B23/S23/C14, the rule data run's pick (`hex-rules.md`). It is the simulator's default and the only rule in game mode; `?b=`, `?s=` and `?c=` apply in sandbox and map mode.
- **Board**: 120 columns by 100 rows at cellSize 6, the size of the rule data run.
- **Maps**: the 15 Star VIII maps that gave long games under B23/S23/C14 at 120 x 100 (6 or more long games of 10 versions, no strike): New York Style, East Hellmouth, Combs, Faraday Cage, St. Louis Style, Chicago Style, Flying V 2, Kitchen Sink, Rice Pudding, Square Star, Evaporation, Flying V 1, Candy Choo Choo, Denaturation, Gas Tank. They start with live cells only, and gollyx-maps serves them as the `hex` league.
- **Game limits**: a game counts once it stops by itself at generation 1,000 or later, in the regular season and the playoffs; 15,000 generations at most; stopping window 240.
- **Time slot**: Thursdays, first game at 10 AM Pacific. Star plays Monday to Wednesday and Hellmouth starts Wednesday. Integration airs from February 4, 2027, prod from February 11, 2027.
- **Team icons**: a 2-3-2 cluster of pointy-top hexes with a different set of cells filled for each team, in the team color.
- **Map cards**: drawn with the simulator's pixel map at 120 x 100 and cellSize 5 (720 x 500), live cells only, grid off.

### Naming

- **Replacement rules**: matched as whole tokens, so words that merely contain "star" (start, flex-start, ontouchstart, countdownStart) stay untouched:
  - `gollyx-star-viii-pelican` becomes `gollyx-hex-pelican`
  - `star.viii` (domains and deploy repos) becomes `hex`, giving `hex.golly.life` and `cloud.hex.golly.life`
  - `star-viii` (league name in maps API paths) becomes `hex`
  - `Star VIII` becomes `Hex`, giving "Hex Cup"; `Star_VIII_Cup` (wiki links) becomes `Hex_Cup`
  - `star_life`, `star-cup`, `star-favicon` become `hex_life`, `hex-cup`, `hex-favicon`
- **Dropping "viii"**: the directory name you chose has no "viii", and `gollyx-star-pelican` uses the same pattern for the first site of a series ("Star Cup", `star.golly.life`). A literal star-to-hex replace would also leave `GOLLYX_PELICAN_HOME` pointing at a `gollyx-hex-viii-pelican` directory that doesn't exist.
- **"Star Wars" kept**: it is the rule's name; the page will call the simulator a hexagonal version of Star Wars.
- **Image content**: the renamed logo and favicon keep the star artwork. Map preview images such as `squarestar.png` keep their names, since those are map names.
- **Site version**: stays 812.2 as copied.

### Grid geometry

- **Hex orientation**: pointy-top hexagons in horizontal rows, with odd rows shifted right by half a hex. A cell keeps the address (x, y) = (column, row); this scheme is called "odd-r offset coordinates". Why: rows stay plain rows, and every existing pattern format (the s1/s2 URL parameters, the default patterns, map API patterns) loads unchanged. Shapes come out sheared, because every other row is shifted.
- **Wrapping**: the grid stays a torus (the left edge wraps to the right edge, the top to the bottom), like Star VIII. Every row holds exactly `columns` cells, and the canvas is exactly `columns` hex widths wide. Even rows show `columns` whole hexes; odd rows show `columns - 1` whole hexes plus one cell split in half across the left and right edges. Both halves are the same cell, and clicking either half toggles it. That gives the n/n-1 look, and no row is wider than `columns`. The top and bottom edges show the same effect as thin slivers: tips of the last row along the top, tips of the first row along the bottom. Why: if odd rows held one fewer cell, the left-right wrap would join cells that are not neighbors on screen.
- **Even rows**: with alternating shifts, the top-bottom wrap only lines up when the row count is even, so an odd `rows` value rounds down (minimum 2), whether it comes from the URL or from a game or map API response. Otherwise rows behave as in Star VIII.
- **Neighbors**: six per cell, all wrapping.
  - Even row y: (x-1, y-1), (x, y-1), (x-1, y), (x+1, y), (x-1, y+1), (x, y+1)
  - Odd row y: (x, y-1), (x+1, y-1), (x-1, y), (x+1, y), (x, y+1), (x+1, y+1)
- **Cell size**: `cellSize` keeps its meaning, the cell width in pixels without the 1-pixel grid line. The horizontal pitch is P = cellSize + 1 pixels and the row pitch is round(P x 0.866) pixels (0.866 is the regular-hexagon ratio, the square root of 3 over 2). The canvas is columns x P wide and rows x row pitch tall. Without a `cellSize` URL parameter, cellSize is 6.
- **Default board**: 120 x 100 cells at cellSize 6 (P = 7, row pitch 6), an 840 x 600 canvas with the grid on.

### Rule

- **Star Wars state machine**, counted out of six neighbors, with the Hex Cup rule B23/S23/C14 as the default (see Cup). Color rules are Star VIII's: a surviving cell takes the majority color of its live team neighbors, with ties going to the majority of dead-wait neighbors and then to its own color; a newborn takes the majority color of its live team neighbors, and a tie makes a referee.
- **Rule URL parameters**: `?b=` and `?s=` take digit strings (B digits 1 to 6, S digits 0 to 6, such as `?b=23&s=245`) and replace the birth and survival counts; a missing or invalid string keeps B23/S23, and B0 is invalid because births are only checked next to alive cells. `?c=` takes a whole number from 3 to 20 (at least one dead wait generation; 20 caps memory for the dead wait lists), and anything else keeps C14. Game mode ignores all three. The rule sentence under the canvas shows the rule in use as B/S/C and the number of dead wait generations.
- **Victory window**: the running-average window of the stability check (`runningAvgMaxDim`, the number of recent generations averaged) goes from 280 to 240. Why: two hex boards that never settled were cycling with periods of 120 and 240 generations; 280 is a multiple of neither, so the average keeps wobbling, and 240 is a multiple of both. Measurements below.
- **Default patterns**: two random-fill strips per team, 9 wide by 49 tall (Star VIII's strip size), in rows 16 to 64, at the same fractions of the board width as Star VIII's strips and at Star VIII's 80% fill (seeded random generator, seed 6). Under B23/S23/C14 team 2 is shut out at generation 1,233 (the site engine run in Node).

### Rendering

- **Pixel ownership**: at canvas setup, each canvas pixel is assigned to its nearest hex center, measured across the wraparound, with a fixed tie-break. The result is stored as one cell index per pixel plus a pixel list per cell. Painting a cell writes its color into its pixels in an ImageData buffer (the canvas's raw pixel array), and the buffer goes to the screen once per generation. Why: hexes drawn as filled polygons blend their edge pixels with the neighbors' (antialiasing), and since the simulator repaints only the cells that changed, those edges would gradually smear. Pixel ownership keeps every pixel exact, handles the split edge cells for free, and gives exact click picking.
- **Grid lines**: 1 pixel wide, on each cell's pixels that touch a different cell to the right or below. The grid starts on (`?grid=0` starts it off), since its lines are what show the hexagons, and turns itself off at cellSize 5 or less in every mode and on sandbox and map boards of 200 or more columns or rows. Since each line belongs to the cell on its left or above, the right and bottom canvas edges carry grid-line pixels where cells meet across the wraparound, and the left and top edges carry none.
- **Canvas size**: always columns x P by rows x row pitch. The Grid button only recolors grid-line pixels, so the canvas keeps its size when the grid turns on (Star VIII grows by 1 pixel).
- **Memory**: the pixel map costs about 13 bytes per canvas pixel (owner, pixel lists, pixel kinds, image buffer), about 6.5 MB for the default 840 x 600 canvas.
- **Map-zone midlines** (game and map mode): follow hex edges, as a zigzag between the two middle columns and a sawtooth between the two middle rows, drawn only with the grid on, as in Star VIII.
- **High-DPI screens**: the canvas gets `image-rendering: pixelated`, so browsers scale it up without blurring the hex edges.
- **Mouse painting**: the mouse position is converted to a canvas pixel through the canvas's on-screen rectangle (which also covers any CSS scaling), and that pixel maps to its owner cell. The click cycle (team 1, team 2, empty) stays.
- **Dead wait shading**: one color row per dead wait phase (C - 2 rows), built by one helper: team colors fade toward the background, and referees fade from #999999 to #444444, which gives C4 its original colors.
- **Unchanged**: color schemes, trails, speed control, Hyper.

### Scope

- Only the simulator becomes hexagonal. The mini game previews on the season pages (`pelican/theme/static/js/minilife_core.js`) stay square. Game mode reads the Hex Cup API (`cloud.hex.golly.life`); map mode and the maps page read the `hex` league of the maps API (`/map/hex/<pattern>/r/<rows>/c/<cols>` and `/maps/hex/<season>`).

## Rule measurements

Measured with a throwaway Node script in the session scratchpad, written independently of the site code, on a 280 x 180 torus. "Settles" means the stability check fired.

- **Star VIII default pattern, square grid**: settles at generation 2,561 (window 280).
- **Star VIII default pattern, hex grid**: 1,164 live cells after generation 1 fall to about 240; settles at generation 353 with window 280, or 313 with window 240.
- **Sparse random fills on hex**: 10% and 25% fills lose one team within 30 generations (4 boards).
- **Dense random fills on hex, window 280**: 40% to 60% fills (10 boards) settle between generations 321 and 423 with 79 to 3,414 live cells; one 60% board never settled.
- **Window comparison on 16 random hex boards**: 240 settled all 16 (generations 304 to 388); 280 left 4 unsettled after 5,000 generations; 360 left 1; 720 settled all 16, about 475 generations later than 240.

## Verification

All checks below pass. The harness scripts live in the session scratchpad.

- **Engine**: `hex_life.js` loaded in Node with stub browser objects:
  - every cell has six distinct neighbors and is listed back by each of them (sizes 280 x 180, 8 x 6, 7 x 6, 3 x 4), matching the scratch script's neighbor table
  - hand-built cases: birth on exactly 2, survival on 3 to 5 and death on 0, 1, 2, and 6, the alive to dead-wait to dead timeline, a dead-wait cell blocked from rebirth, majority colors, referee births
  - generation-by-generation team counts identical to the scratch script for 500 generations of Star VIII's default pattern on a 280 x 180 board and 300 generations of four random boards (60 x 40, 61 x 42, 7 x 6, 33 x 20); the scratch script itself matches the unmodified Star VIII engine for 500 generations on the square grid
- **Pixels**: eight board and cell sizes (cellSize 0 to 19, including 280 x 180):
  - every canvas pixel has exactly one owner, and all cells of a row parity own the same number of pixels
  - pixels of different cells only touch when the cells are hex neighbors, and each cell touches all six neighbors (cellSize 1 and up)
  - midline pixels sit only on the middle-column and middle-row boundaries
  - the click lookup returns each pixel's owner, and incremental repaints after three generations equal a full redraw
  - PNG renders show regular hexes, the zigzag and sawtooth midlines, and split cells on both edges
- **Python engine**: `HexGOL` in gollyx-python (branch `feature/hex`) matches `hex_life.js` count for count on every generation of four stepped boards, and stops on the same generation with the same counts on three full 120 x 100 games (`tests/test_hex.py`, fixtures made from this file by `scripts/make_hex_fixtures.js`). A local Hex Cup season run through gollyx-automator-data replays on `hex_life.js` in Node for all 36 sampled games.
- **Browser**: a local Pelican build against a local Hex Cup API (one season from a local data run, packed by gollyx-nongo) and a local maps API, driven in headless Brave over the Chrome DevTools Protocol (Claude in Chrome is turned off in settings):
  - the index, season, postseason, league and maps pages load with a clean console: 110 regular-season game cards; 15 LDS games and 4 Hex Cup Series games, with the table of contents linking `#hxs`; both Cascadia leagues with 20 team icons; 15 map cards whose 720 x 500 images all load
  - the default sandbox shows B23/S23/C14 and 12 dead wait generations; `?patternName=chicago&b=2&c=8` loads the 120 x 100 hex map from `/map/hex/...` and runs B2/S23/C8; game mode keeps B23/S23/C14 whatever the URL says
  - pressing Run in game mode replays a Hex Cup Series game, an LDS game and a regular-season game to the record's generation and scores (6,497, 3,466 and 1,413 generations)
  - `?b=2&s=345`, `?b=2&s=24`, `?b=2&s=245`, `?b=23&s=245`, and `?b=2&s=23` show their rule under the canvas and stop at the same generation as the scratch reference engine on the default pattern; `?b=02&s=245` runs B2/S245
  - B2/S23/C3, B2/S23/C6, B23/S23/C10, and B2/S345/C4 match a scratch reference engine with C as a parameter in live cells for every one of 120 stepped generations, and two Grid toggles (two full redraws) leave the canvas identical to the incremental repaint
  - `?cols=60&rows=40&cellSize=14&grid=1` draws 900 x 520, every speed position advances generations, the fastest shows HYPER, and the trail, color, and grid toggles redraw
  - `rows=41` draws 40 rows
  - clicking the left half of the split edge cell paints both halves team 1, and clicking the right half moves the same cell to team 2
