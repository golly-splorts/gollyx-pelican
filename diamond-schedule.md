# Diamond Cup schedule

Every Diamond Cup game has three teams. A regular season is 33 game days of 9 games each, so all 27 teams play every day, and the schedule is a Kirkman triple system on the 27 teams.

## Kirkman triple system

Thomas Kirkman's schoolgirl problem (1850) asks for 15 schoolgirls to walk out in rows of three on 7 days so that no two girls walk in the same row twice. A Kirkman triple system is the general answer: a set of people split into groups of three, day after day, where every day uses everyone once and every pair of people shares exactly one group. One exists for every number of people that leaves 3 after division by 6, and 27 is one of those numbers (from memory, not checked against a source).

The Diamond Cup's 27 teams fit the system through the league shape:

- **Grid:** each team is a point on a 3 x 3 x 3 grid, its coordinates being its league, its division within the league, and its slot within the division, each counted 0, 1 or 2. The grid wraps around in every direction, as arithmetic modulo 3 does.
- **Games:** a game is a straight line through the grid, three points spaced by the same step in every coordinate. The lines in one direction split the 27 teams into 9 disjoint games, one full game day.
- **Directions:** the grid has 13 directions (the 26 nonzero steps, with a step and its reverse counted once). Any two teams lie on exactly one line, so 13 game days, one per direction, have every team meet every other team exactly once.

The directions sort into three kinds of game:

- **Division games:** 1 direction, the step along the slot coordinate. Each game is one division's three teams.
- **League games:** 3 directions, with no step in the league coordinate. Each game has one team from each division of a league.
- **Interleague games:** 9 directions, with a step in the league coordinate. Each game has one team from each league.

## Season

1. Days 1 to 3: division games, so division rivalries open the season.
2. Days 4 to 12: league games, rotating through the 3 league directions day by day.
3. Days 13 to 21: interleague games, one day per direction, so every team meets all 18 teams in the other two leagues.
4. Days 22 to 30: league games.
5. Days 31 to 33: division games, so the division races close the season.

Each team plays 33 games: 6 against each division mate, 6 against each other league-mate, and 1 against each of the 18 teams in the other two leagues. A game's winner takes a win and the other two teams each take a loss.

## Postseason

The 9 division winners play two rounds of three-team series, each ending when one team has 3 wins, so a round lasts at most 7 game days. The league round starts on day 34, with each league's 3 division winners playing for the league, and the 3 league champions then play the Diamond Cup final. Game days run one an hour from start to finish.
