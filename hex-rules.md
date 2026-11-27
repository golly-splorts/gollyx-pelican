# Rulesets we have not tried



# Rulesets we have tried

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

