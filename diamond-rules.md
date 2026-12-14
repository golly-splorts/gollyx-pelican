# Diamond Cup rule and maps

The Diamond Cup plays B34/S234/C4 on the triangle grid: a dead triangle is born with 3 or 4 live neighbors out of its 12, a live triangle survives with 2, 3 or 4, and a triangle that dies waits 2 generations before it can be born again. The numbers come from `diamond-data/diamond_data.js`, which runs the site's own engine (`gollyx-diamond-pelican/pelican/content/simulator/tri_life.js`) in Node, and `diamond-data/report.md` has every rule's and every map's numbers.

* **Board:** 168 columns by 66 rows, the simulator's default (cellSize 10, an 840 x 594 canvas).
* **Maps:** the 27 Star VIII maps from the maps API at 168 x 66, 10 versions of each. Every request to the maps API returns a new random version of a map.
* **End conditions:** the simulator's own, a shutout when one team reaches zero cells or the stability check over a window of 240 generations (settled), with a cap at generation 15,000.
* **Counted game:** a game that stops by itself at or after a minimum generation, before the cap, without a tie. The life worker draws a new board for every other game, so the share of counted games is the share of draws the worker keeps.
* **Left out:** map versions the maps API serves with no cells for a team.

## Field

17 rules on the first 3 versions of each map: B23/S23, B23/S234, B23/S345, B34/S234 and B34/S345, each at C4, C8 and C14, with B2/S345/C4 and B3/S234/C4 as controls. Counted games at the cup's minimums of 2,000 generations (regular season) and 3,000 (playoffs):

* **B34/S234/C4:** 75% at 2,000 and 63% at 3,000, no game at the cap, median 9 lead changes.
* **B23/S345/C8:** 72% and 65%, but a median of 2 lead changes and 10 of 79 games at the cap.
* **B34/S345/C4:** 71% and 54%, 14 games at the cap, median 3 lead changes.
* **B23/S23/C4:** 67% and 57%, median 10 lead changes.
* **Rules with C14:** 58% or less at 2,000 and 35% or less at 3,000.
* **Early settlers:** B23/S234/C8, B23/S234/C14 and B23/S345/C4 settle with a median end before generation 1,000 and count no game at 2,000.
* **Controls:** B2/S345/C4 and B3/S234/C4 settle with a median of 0 and 1 lead changes, and count no game at 2,000.

B34/S234/C4, B23/S23/C4 and B34/S234/C8 went on to all 10 versions.

## Finalists on every version

* **B34/S234/C4:** 262 games, 73% counted at 2,000 and 53% at 3,000, median end at generation 3,168, median 7 lead changes, 8 games at the cap.
* **B23/S23/C4:** 68% and 53%, median 8 lead changes, 17 games at the cap.
* **B34/S234/C8:** 55% and 32%.

B34/S234/C4 counts the most games at both minimums and leaves the fewest games running to the cap.

## Stopping window

The window stays at 240 generations. None of the 8 B34/S234/C4 games at the cap repeats its team counts with a period of 1,500 generations or less over its last 3,000 generations, so no cycle length asks for another window. Other rules in the field cycle at 11, 140, 220, 420 and 720 generations.

## Map set

Fifteen maps named for diamond cuts, all starting with live cells only.

* **Star VIII maps:** the 11 kept under B34/S234/C4, each with 80% or more of its 10 versions counted at 2,000 and no shutout before generation 300: Dinner Plate (Brilliant), New York Style (Princess), Flying V 1 (Marquise), Flying V 2 (Pear), Gas Tank (Oval), Dead End Terminal (Emerald), Dessert Plate (Cushion), Square Star (Asscher), Rusty Tank (Radiant), Two Choo Choo (Briolette) and Horse With Ears (Heart). Together they count 97 of 110 games (88%) at 2,000 and 83 (75%) at 3,000.
* **Triangle-lattice maps:** drawn in gollyx-maps `diamond.py`, 12 versions each, counted at 2,000 and 3,000:
	* Trillion, two big triangles facing each other: 9 and 7, 2 games at the cap
	* Rose, six triangle petals with the teams in alternate petals: 8 and 7
	* Baguette, four long bars in alternate teams: 7 and 5, 1 game at the cap
	* Old Mine, a scatter of small solid triangles on each half: 11 and 10
* **Left out:** Iron Horse is a dud under B34/S234/C4 (fewer than half of its versions counted at 2,000), and the other 15 Star VIII maps count between half and 80%.

## Default board

Two random-fill strips per team at 45% (the team explorer's preview fill, seed 4). Under B34/S234/C4 team 2 shuts team 1 out at generation 4,106 after 20 lead changes.
