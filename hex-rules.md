# Picked rules and map sets

Four rules, each with its own set of starting maps. The numbers come from runs of `hex-data/hex_data.js`, and `hex-data/report.md` has each map's numbers under "Map sets for the picked rules".

* **Runs:** each rule on 10 versions of each of the 27 Star VIII maps from the maps API, at 120 x 100. Every request to the maps API returns a new random version of a map, so a `patternName=` link starts a different game each time.
* **End conditions:** the simulator's own, a shutout when one team reaches zero cells or the stability check (settled), with a stop at generation 10,000.
* **Left out:** versions the maps API serves with an empty team, 1 of Combs and 8 of Iron Horse. Iron Horse's classes rest on its 2 remaining versions.
* **Team balance:** no map tilts clearly toward one team. With about 10 decided games per map, a 2-to-8 split happens by chance about 11% of the time.

Map classes:

* **Long game:** ends at generation 1,000 or later.
* **Quick game:** a shutout before generation 300.
* **Kept:** 80% or more of a map's versions give long games, and none gives a quick game.
* **Dud:** under half of a map's versions give long games.
* **Middle:** every other map.
* **Strike:** a median of 0 lead changes. It counts against a map in any class.
* **Lead change:** the leading team switches. A team leads once it is ahead by more than 5% of team cells.

## B23/S23/C14

* **Play:** 248 of 261 games end in a shutout, 10 settle, and 3 are still running at generation 10,000. Games pick a winner and grind. In long games the trailing team holds 30% or more of team cells until a median generation of 1,710, then takes about 900 more generations to die, with a median of 3 lead changes. About 13% of the board is alive.
* **Maps:** the map matters more for this rule than for B2/S23. Long games range from 10 of 10 versions on New York Style to 2 of 10 on Horse With Ears and House With Ears. Four games on Dinner Plate, Faraday Cage and Space Elevator kept both teams exactly equal and settled in a tie.
* **Kept:**
	* [New York Style](http://localhost:8000/simulator/index.html?patternName=newyork&b=23&s=23&c=14)
	* [East Hellmouth](http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=14)
	* [Combs](http://localhost:8000/simulator/index.html?patternName=combs&b=23&s=23&c=14)
	* [Faraday Cage](http://localhost:8000/simulator/index.html?patternName=faradaycage&b=23&s=23&c=14)
* **Middle:** St. Louis Style, Chicago Style, Flying V 2, Kitchen Sink, Rice Pudding, Square Star, Evaporation, Flying V 1, Candy Choo Choo, Denaturation, Gas Tank, Dead End Terminal (strike), Dinner Plate, Fish Soup, Precipitation, Two Choo Choo
* **Duds:** Midnight Express, Dessert Plate, Space Elevator, Rusty Tank (strike), Horse With Ears, House With Ears, Iron Horse (strike)

## B2/S23

The three B2/S23 rules keep mostly the same maps. Raising C thins the board and shortens games. Faraday Cage and Candy Choo Choo are duds under all three: most of their games end within about 40 generations, with under 1% of the board alive.

### B2/S23/C8

* **Play:** 195 of 261 games are long, and 30 are still running at generation 10,000, the most of the three. Long games have a median of 8 lead changes and end at a median generation of 4,050. About 16% of the board is alive.
* **Kept:**
	* [Dessert Plate](http://localhost:8000/simulator/index.html?patternName=dessertplate&b=2&s=23&c=8)
	* [Gas Tank](http://localhost:8000/simulator/index.html?patternName=gastank&b=2&s=23&c=8)
	* [New York Style](http://localhost:8000/simulator/index.html?patternName=newyork&b=2&s=23&c=8)
	* [Rice Pudding](http://localhost:8000/simulator/index.html?patternName=ricepudding&b=2&s=23&c=8)
	* [East Hellmouth](http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23&c=8)
	* [Dinner Plate](http://localhost:8000/simulator/index.html?patternName=dinnerplate&b=2&s=23&c=8)
	* [Flying V 2](http://localhost:8000/simulator/index.html?patternName=flyingv2&b=2&s=23&c=8)
	* [Denaturation](http://localhost:8000/simulator/index.html?patternName=denaturation&b=2&s=23&c=8)
	* [St. Louis Style](http://localhost:8000/simulator/index.html?patternName=stlouis&b=2&s=23&c=8)
	* [Horse With Ears](http://localhost:8000/simulator/index.html?patternName=horsewithears&b=2&s=23&c=8)
	* [Precipitation](http://localhost:8000/simulator/index.html?patternName=precipitation&b=2&s=23&c=8)
	* [Square Star](http://localhost:8000/simulator/index.html?patternName=squarestar&b=2&s=23&c=8)
	* [Chicago Style](http://localhost:8000/simulator/index.html?patternName=chicago&b=2&s=23&c=8)
	* [Fish Soup](http://localhost:8000/simulator/index.html?patternName=fishsoup&b=2&s=23&c=8)
	* [Kitchen Sink](http://localhost:8000/simulator/index.html?patternName=kitchensink&b=2&s=23&c=8)
	* [Flying V 1](http://localhost:8000/simulator/index.html?patternName=flyingv1&b=2&s=23&c=8)
	* [Rusty Tank](http://localhost:8000/simulator/index.html?patternName=rustytank&b=2&s=23&c=8)
	* [Evaporation](http://localhost:8000/simulator/index.html?patternName=evaporation&b=2&s=23&c=8)
* **Middle:** Dead End Terminal, Midnight Express, Combs, Space Elevator, Iron Horse (strike)
* **Duds:** Two Choo Choo, Candy Choo Choo, House With Ears, Faraday Cage (strike)

### B2/S23/C12

* **Play:** 208 of 261 games are long, and 17 are still running at generation 10,000. Long games have a median of 8 lead changes and end at a median generation of 3,455. About 12% of the board is alive.
* **Kept:**
	* [Rice Pudding](http://localhost:8000/simulator/index.html?patternName=ricepudding&b=2&s=23&c=12)
	* [Dead End Terminal](http://localhost:8000/simulator/index.html?patternName=deadendterminal&b=2&s=23&c=12)
	* [Chicago Style](http://localhost:8000/simulator/index.html?patternName=chicago&b=2&s=23&c=12)
	* [Gas Tank](http://localhost:8000/simulator/index.html?patternName=gastank&b=2&s=23&c=12)
	* [Kitchen Sink](http://localhost:8000/simulator/index.html?patternName=kitchensink&b=2&s=23&c=12)
	* [Dinner Plate](http://localhost:8000/simulator/index.html?patternName=dinnerplate&b=2&s=23&c=12), strike
	* [Horse With Ears](http://localhost:8000/simulator/index.html?patternName=horsewithears&b=2&s=23&c=12)
	* [Fish Soup](http://localhost:8000/simulator/index.html?patternName=fishsoup&b=2&s=23&c=12)
	* [Dessert Plate](http://localhost:8000/simulator/index.html?patternName=dessertplate&b=2&s=23&c=12)
	* [Flying V 1](http://localhost:8000/simulator/index.html?patternName=flyingv1&b=2&s=23&c=12)
	* [Flying V 2](http://localhost:8000/simulator/index.html?patternName=flyingv2&b=2&s=23&c=12)
	* [East Hellmouth](http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23&c=12)
	* [Combs](http://localhost:8000/simulator/index.html?patternName=combs&b=2&s=23&c=12)
	* [Evaporation](http://localhost:8000/simulator/index.html?patternName=evaporation&b=2&s=23&c=12)
	* [Precipitation](http://localhost:8000/simulator/index.html?patternName=precipitation&b=2&s=23&c=12)
	* [St. Louis Style](http://localhost:8000/simulator/index.html?patternName=stlouis&b=2&s=23&c=12)
	* [Denaturation](http://localhost:8000/simulator/index.html?patternName=denaturation&b=2&s=23&c=12)
	* [Square Star](http://localhost:8000/simulator/index.html?patternName=squarestar&b=2&s=23&c=12)
* **Middle:** Space Elevator, Midnight Express, New York Style, Rusty Tank, House With Ears, Two Choo Choo, Iron Horse (strike)
* **Duds:** Candy Choo Choo, Faraday Cage (strike)

### B2/S23/C15

* **Play:** 198 of 261 games are long, and 11 are still running at generation 10,000. Long games have a median of 9 lead changes and end at a median generation of 3,221. About 10% of the board is alive.
* **Kept:**
	* [Fish Soup](http://localhost:8000/simulator/index.html?patternName=fishsoup&b=2&s=23&c=15)
	* [Dead End Terminal](http://localhost:8000/simulator/index.html?patternName=deadendterminal&b=2&s=23&c=15)
	* [Evaporation](http://localhost:8000/simulator/index.html?patternName=evaporation&b=2&s=23&c=15)
	* [Chicago Style](http://localhost:8000/simulator/index.html?patternName=chicago&b=2&s=23&c=15)
	* [Kitchen Sink](http://localhost:8000/simulator/index.html?patternName=kitchensink&b=2&s=23&c=15)
	* [Dinner Plate](http://localhost:8000/simulator/index.html?patternName=dinnerplate&b=2&s=23&c=15)
	* [Flying V 1](http://localhost:8000/simulator/index.html?patternName=flyingv1&b=2&s=23&c=15)
	* [Flying V 2](http://localhost:8000/simulator/index.html?patternName=flyingv2&b=2&s=23&c=15)
	* [Rice Pudding](http://localhost:8000/simulator/index.html?patternName=ricepudding&b=2&s=23&c=15)
	* [New York Style](http://localhost:8000/simulator/index.html?patternName=newyork&b=2&s=23&c=15)
	* [Denaturation](http://localhost:8000/simulator/index.html?patternName=denaturation&b=2&s=23&c=15)
	* [St. Louis Style](http://localhost:8000/simulator/index.html?patternName=stlouis&b=2&s=23&c=15)
	* [East Hellmouth](http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23&c=15)
	* [Combs](http://localhost:8000/simulator/index.html?patternName=combs&b=2&s=23&c=15)
	* [Square Star](http://localhost:8000/simulator/index.html?patternName=squarestar&b=2&s=23&c=15)
	* [Rusty Tank](http://localhost:8000/simulator/index.html?patternName=rustytank&b=2&s=23&c=15)
	* [Dessert Plate](http://localhost:8000/simulator/index.html?patternName=dessertplate&b=2&s=23&c=15)
	* [Gas Tank](http://localhost:8000/simulator/index.html?patternName=gastank&b=2&s=23&c=15)
* **Middle:** Horse With Ears, House With Ears, Space Elevator, Precipitation, Midnight Express (strike), Iron Horse (strike)
* **Duds:** Candy Choo Choo, Two Choo Choo, Faraday Cage (strike)

# Rulesets we have not tried



# Rulesets we have tried

## Data run

* B3/S23 at C8 to C16: every game ends by about generation 300 with under 1% of the board alive and no lead changes.
* Per-rule numbers for every rule in the run (B23/S23, B2/S23 and B3/S23 at C8 to C16, and B234/S23/C10) are in `hex-data/report.md`, "Rules" section.

## Round 2

* B2/S23/C11: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23&c=11>
	* decent behavior; less interlocking spirals, more butterfly wings, but similar style (bubbling, roiling, back and forth, not very stable, no clear driving force to equilibrium or to stopping)
* B2/S23/C10: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23&c=10>
	* leads to eventual shutouts
* B2/S23/C12: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23&c=12>
	* seems like this actually leads to shutouts, somewhat consistently, in the 5000+ generation range
* B234/S23/C10: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=10>
	* decent behavior, but slightly slower/more controlled than the B23 version. leads to quicker shutouts. probably too quick to work.
* B23/S23/C10: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=10>
	* decent behavior, seems like the match dynamics are for both teams to hammer at each other, and one team will have a slight advantage, and the other team will very very gradually be reduced to 0
* B23/S23/C14: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=14>
	* decent behavior, c=14 seems to stretch things out, but also seems to still hit that shutout condition.
* B23/S23/C15: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=15>
	* c=15 shows several games that reach a kind of stalemate state, and then end at an equilibrium. might be that goldilocks zone. 
	* If we do same thing but B=2, then the large-scale spiral structures go away, and we get back to the butterfly wings
* B23/S23/C8: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=8>
	* the C=8 seems to help teams bounce back easier, but that also means games never end. the only way this would work is if we changed the victory conditions (capture the flag, or king of the hill, or changing the window to be shorter...?)
* B23/S23/C11: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23&c=11>
	* for C=11, the games end in shutouts really fast (may be an artifact of the map though - rustytank - random seems to behave more like C=10...)
* B2/S24/C5: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=24&c=5>
	* this is the buncha gliders scenario, but adding c=5 creates a curious glider gun pattern (basically just a three-cell triangle) that shoots gliders in three directions (up, southwest, southeast)
* B2/S245/C5: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=245&c=5>
	* (similar to above, glider gun pattern)

## Round 1

* B2/S345: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=345>
	* dies off way too quickly
	* (adjusting the C parameter has no effect)
* B2/S23: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23>
	* beautiful, mezmerising pattern, but infinite: never slows down/reaches equilibrium
* B23/S23: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=23>
	* (same as above - beautiful, but no stopping criteria)
* B2/S234: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=234>
	* like ice freezing - whole map fills up instantly
	* (adjusting the C parameter has no effect, nothing ever dies)
* B2/S2345: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=2345>
	* (same as above - frozen)
* B2/S23456: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=23456>
	* (same as above - frozen)
* B2/S24: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=24>
	* many cells create a few small gliders that go diagonally or vertically; not interesting, small number of gliders, only eat each other
* B2/S245: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=245>
	* (same as above - small number of gliders)
* B23/S245: <http://localhost:8000/simulator/index.html?patternName=random&b=23&s=245>
	* this one has potential - similar to above, small number of gliders, but some of the gliders are actually large puffer-ships... i don't think this will work on its own, but very interesting at least
* B2/S34: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=34>
	* fades nearly instantly
* B2/S35: <http://localhost:8000/simulator/index.html?patternName=random&b=2&s=35>
	* (same as above)
* B24/S345: <http://localhost:8000/simulator/index.html?patternName=random&b=24&s=345>
	* (same as above)
* B3/S234: <http://localhost:8000/simulator/index.html?patternName=random&b=3&s=234>
	* like a combination of the freezing ice, and the small gliders: this is an ash field that completely freezes after a few generations

