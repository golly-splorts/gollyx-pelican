/*
 * 12-team postseason bracket for three leagues: in each league the division series (seed 1 vs 4, seed 2 vs 3)
 * and the championship series; then the two pennant winners behind the one with the best record play the cup
 * semifinal, and its winner meets that pennant winner in the cup series.
 * Series wins come from the API's /postseason response, which holds only games that have aired; the games of the
 * series up next (API /currentGames) name the semifinal and cup series teams before their first game airs.
 */
var PostseasonBracket = (function () {

  var ROUNDS = [
    {series: 'LDS', name: 'Division Series', length: 'Best of 5'},
    {series: 'LCS', name: 'Championship Series', length: 'Best of 7'},
    {series: 'CSF', name: 'Cup Semifinal', length: 'Best of 5'},
    {series: 'MCS', name: 'Diamond Cup', length: 'Best of 7'}
  ];
  var WINS_NEEDED = {LDS: 3, LCS: 4, CSF: 3, MCS: 4};
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }

  // series -> team name -> wins, for every team that has played in the series
  function seriesWins(postseason) {
    var wins = {};
    Object.keys(postseason).forEach(function (series) {
      wins[series] = {};
      postseason[series].forEach(function (day) {
        day.forEach(function (g) {
          [g.team1Name, g.team2Name].forEach(function (n) {
            if (!(n in wins[series])) { wins[series][n] = 0; }
          });
          wins[series][g.team1Score > g.team2Score ? g.team1Name : g.team2Name] += 1;
        });
      });
    });
    return wins;
  }

  // The two teams of a series without a league, from its first aired game, or from the upcoming games of the
  // series up next; null while neither names them
  function seriesTeams(series, postseason, ctx) {
    var days = postseason[series] || [];
    var game = days.length ? days[0][0] : (series === ctx.activeSeries && ctx.upcoming.length ? ctx.upcoming[0] : null);
    return game ? [game.team1Name, game.team2Name] : null;
  }

  function matchup(series, teams, placeholders, wins) {
    var played = wins[series] || {};
    var winner = null;
    teams.forEach(function (n) {
      if (n && played[n] === WINS_NEEDED[series]) { winner = n; }
    });
    return {series: series, teams: teams, placeholders: placeholders, winner: winner};
  }

  function matchupBox(m, ctx, label) {
    var box = el('div', 'bracket-matchup');
    if (label) {
      box.appendChild(el('div', 'bracket-matchup-label', label));
    }
    if (m.series === ctx.activeSeries && !m.winner && m.teams[0] && m.teams[1]) {
      box.classList.add('bracket-matchup-active');
    }
    var played = ctx.wins[m.series] || {};
    m.teams.forEach(function (name, i) {
      var slot = el('div', 'bracket-slot');
      if (!name) {
        slot.classList.add('bracket-slot-empty');
        slot.appendChild(el('span', 'bracket-placeholder', m.placeholders[i]));
        box.appendChild(slot);
        return;
      }
      var team = ctx.teams[name] || {};
      var seed = ctx.seeds[name];
      slot.appendChild(el('span', 'bracket-seed', '#' + seed.number));
      var icon = el('span', 'bracket-icon');
      if (team.teamAbbr) {
        var url = 'url(../img/' + team.teamAbbr.toLowerCase() + '.svg)';
        icon.style.webkitMaskImage = url;
        icon.style.maskImage = url;
        icon.style.backgroundColor = team.teamColor;
      }
      slot.appendChild(icon);
      var label = el('span', 'bracket-name', name);
      label.style.color = team.teamColor;
      slot.appendChild(label);
      slot.appendChild(el('span', 'bracket-wins', name in played ? played[name] : ''));
      slot.title = name + ', seed #' + seed.number + ', ' + seed.record[0] + '-' + seed.record[1];
      if (m.winner) {
        slot.classList.add(m.winner === name ? 'bracket-slot-won' : 'bracket-slot-lost');
      }
      box.appendChild(slot);
    });
    return box;
  }

  function place(elem, column, row) {
    elem.style.gridColumn = column;
    elem.style.gridRow = row;
    return elem;
  }

  // Elbow lines from the right edge of each feeding matchup to the slot it fills
  function drawLines(grid, path, links) {
    var g = grid.getBoundingClientRect();
    var svg = path.parentNode;
    svg.setAttribute('width', g.width);
    svg.setAttribute('height', g.height);
    var d = '';
    links.forEach(function (link) {
      var a = link.from.getBoundingClientRect();
      var b = link.to.getElementsByClassName('bracket-slot')[link.slot].getBoundingClientRect();
      var x1 = a.right - g.left, y1 = Math.round(a.top + a.height / 2 - g.top) + 0.5;
      var x2 = b.left - g.left, y2 = Math.round(b.top + b.height / 2 - g.top) + 0.5;
      var xm = Math.round((x1 + x2) / 2) + 0.5;
      d += 'M' + x1 + ' ' + y1 + 'H' + xm + 'V' + y2 + 'H' + x2;
    });
    path.setAttribute('d', d);
  }

  /**
   * Draw the bracket into elem.
   * seeds: API /seeds ({league: [{teamName, teamWinLoss}, ...]} in seed order)
   * teams: API /teams ([{teamName, teamAbbr, teamColor, ...}])
   * postseason: API /postseason ({series: [[game, ...], ...]})
   * activeSeries: the series underway or up next ('LDS', 'LCS', 'CSF' or 'MCS'), outlined in the bracket
   * upcoming: API /currentGames while a series waits to start (optional)
   */
  function draw(elem, seeds, teams, postseason, activeSeries, upcoming) {
    var leagues = Object.keys(seeds).sort();
    if (leagues.length !== 3) {
      return;
    }
    var ctx = {activeSeries: activeSeries, upcoming: upcoming || [], wins: seriesWins(postseason), teams: {}, seeds: {}};
    teams.forEach(function (t) { ctx.teams[t.teamName] = t; });
    leagues.forEach(function (league) {
      seeds[league].forEach(function (t, i) {
        ctx.seeds[t.teamName] = {number: i + 1, record: t.teamWinLoss};
      });
    });

    elem.textContent = '';
    elem.appendChild(el('h2', 'bracket-heading text-center', 'Postseason Bracket'));
    var scroll = el('div', 'bracket-scroll');
    var grid = el('div', 'bracket');
    scroll.appendChild(grid);
    elem.appendChild(scroll);

    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'bracket-lines');
    var path = document.createElementNS(SVG_NS, 'path');
    svg.appendChild(path);
    grid.appendChild(svg);

    ROUNDS.forEach(function (r, i) {
      var head = el('div', 'bracket-round');
      head.appendChild(el('div', 'bracket-round-name', r.name));
      head.appendChild(el('div', 'bracket-round-length', r.length));
      grid.appendChild(place(head, i + 1, 1));
    });

    // Rows: 1 round names; per league a name row and two rows, one per division series
    var links = [];
    var champions = {};
    var lcsBoxes = {};
    leagues.forEach(function (league, iL) {
      var row = 2 + 3 * iL;
      var s = seeds[league].map(function (t) { return t.teamName; });
      grid.appendChild(place(el('div', 'bracket-league', league), '1 / 3', row));

      var lds = [
        matchup('LDS', [s[0], s[3]], [], ctx.wins),
        matchup('LDS', [s[1], s[2]], [], ctx.wins)
      ];
      var lcs = matchup('LCS', [lds[0].winner, lds[1].winner],
                        ['Division Series winner', 'Division Series winner'], ctx.wins);
      champions[league] = lcs.winner;

      var lcsBox = place(matchupBox(lcs, ctx), 2, (row + 1) + ' / ' + (row + 3));
      [0, 1].forEach(function (t) {
        var ldsBox = place(matchupBox(lds[t], ctx), 1, row + 1 + t);
        grid.appendChild(ldsBox);
        links.push({from: ldsBox, to: lcsBox, slot: t});
      });
      grid.appendChild(lcsBox);
      lcsBoxes[league] = lcsBox;
    });

    // The semifinal's games name its teams; the third pennant winner waits for the cup series
    var csfTeams = seriesTeams('CSF', postseason, ctx) || [null, null];
    var csf = matchup('CSF', csfTeams, ['Pennant winner', 'Pennant winner'], ctx.wins);
    var waiting = null;
    if (csfTeams[0]) {
      leagues.forEach(function (league) {
        var c = champions[league];
        if (c && csfTeams.indexOf(c) < 0) { waiting = c; }
      });
    }
    var cupTeams = seriesTeams('MCS', postseason, ctx) || [waiting, csf.winner];
    var cup = matchup('MCS', cupTeams, ['Best pennant winner', 'Semifinal winner'], ctx.wins);

    var csfBox = place(matchupBox(csf, ctx), 3, '5 / 9');
    var cupBox = place(matchupBox(cup, ctx), 4, '4 / 8');
    grid.appendChild(csfBox);
    grid.appendChild(cupBox);
    leagues.forEach(function (league) {
      var c = champions[league];
      if (c && csfTeams.indexOf(c) >= 0) {
        links.push({from: lcsBoxes[league], to: csfBox, slot: csfTeams.indexOf(c)});
      } else if (c && cupTeams.indexOf(c) >= 0) {
        links.push({from: lcsBoxes[league], to: cupBox, slot: cupTeams.indexOf(c)});
      }
    });
    var csfSlot = csf.winner && cupTeams.indexOf(csf.winner) >= 0 ? cupTeams.indexOf(csf.winner) : 1;
    links.push({from: csfBox, to: cupBox, slot: csfSlot});

    var redraw = function () { drawLines(grid, path, links); };
    if (window.ResizeObserver) {
      new ResizeObserver(redraw).observe(grid);
    }
    window.addEventListener('resize', redraw);
    redraw();
  }

  return {draw: draw};
})();
