/*
 * Radial tree bracket: the nine division winners on the outer ring, each league's champion on the inner ring, and
 * the Diamond Cup champion in the center. Each league championship series (LCS) and the Diamond Cup series (MCS)
 * is three teams per game, first to 3 wins; the winner's path is drawn thick in its team color.
 * Series wins come from the API's /postseason response, which holds only games that have aired.
 */
var PostseasonBracket = (function () {

  var WINS_NEEDED = 3;
  var NTEAMS = 3;
  var NODE = '#1f2228', MUTED = '#4a515e', EDGE = '#3c424d';
  var RL = 112, RT = 208, R = [46, 28, 26];  // inner and outer ring radii, node radii from the center out

  // City names of the Great Basin Union; a team name is split into city and nickname for its two label lines
  var CITIES = ['Battle Mountain', 'Blue Diamond', 'Boulder City', 'Carlin', 'Carson City', 'Crystal Bay', 'Ely',
    'Enterprise', 'Fallon', 'Gardnerville', 'Indian Springs', 'Laughlin', 'Lovelock', 'Nellis', 'Owyhee', 'Pahrump',
    'Primm', 'Reno', 'Silver Springs', 'Sparks', 'Spring Valley', 'Stateline', 'Sun Valley', 'Tonopah', 'Wells',
    'West Wendover', 'Winnemucca'];

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function n1(v) { return v.toFixed(1); }

  function polar(r, a) {
    var t = a * Math.PI / 180;
    return [r * Math.sin(t), -r * Math.cos(t)];
  }

  function splitName(name) {
    var city = CITIES.filter(c => name.indexOf(c + ' ') === 0)[0];
    if (!city) {
      // Unknown city: break at the space that leaves the longest line shortest
      var words = name.split(' '), best = 1, bestLen = Infinity;
      for (var i = 1; i < words.length; i++) {
        var len = Math.max(words.slice(0, i).join(' ').length, words.slice(i).join(' ').length);
        if (len < bestLen) { best = i; bestLen = len; }
      }
      city = words.slice(0, best).join(' ');
    }
    return [city, name.slice(city.length + 1)];
  }

  // series -> team name -> wins, for every team that has played in the series
  function seriesWins(postseason) {
    var wins = {};
    Object.keys(postseason).forEach(series => {
      wins[series] = {};
      postseason[series].forEach(day => day.forEach(g => {
        var best = null;
        for (var k = 1; k <= NTEAMS; k++) {
          var n = g['team' + k + 'Name'];
          if (!n) { continue; }
          if (!(n in wins[series])) { wins[series][n] = 0; }
          if (best === null || g['team' + k + 'Score'] > g['team' + best + 'Score']) { best = k; }
        }
        wins[series][g['team' + best + 'Name']] += 1;
      }));
    });
    return wins;
  }

  function winnerOf(names, wins) {
    return names.filter(n => wins[n] === WINS_NEEDED)[0] || null;
  }

  function icon(t, cx, cy, size) {
    if (!t.d) { return ''; }
    return '<path d="' + t.d + '" fill="' + t.color + '" transform="translate(' + n1(cx - size / 2) + ' ' +
      n1(cy - size / 2) + ') scale(' + (size / 512).toFixed(4) + ')"/>';
  }

  function node(p, r, t, title) {
    if (!t) {
      return '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + r + '" fill="' + NODE + '" stroke="' + MUTED +
        '" stroke-width="1.5" stroke-dasharray="4 4"/>';
    }
    return '<g><title>' + esc(title) + '</title><circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + r +
      '" fill="' + NODE + '" stroke="' + t.color + '" stroke-width="2.5"/>' + icon(t, p[0], p[1], r * 1.2) + '</g>';
  }

  function edge(p, q, t) {
    return '<line x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '" stroke="' +
      (t ? t.color : EDGE) + '" stroke-width="' + (t ? 5 : 1.5) + '" stroke-linecap="round"/>';
  }

  // Text lines beside a point, anchored by which side of the wheel the point is on
  function textBlock(p, a, lines) {
    var s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), lh = 15;
    var anchor = s > 0.35 ? 'start' : s < -0.35 ? 'end' : 'middle';
    var h = lh * lines.length;
    var top = c > 0.35 ? p[1] - h + 4 : c < -0.35 ? p[1] + 11 : p[1] - h / 2 + 11;
    return lines.map((ln, i) => '<text x="' + n1(p[0]) + '" y="' + n1(top + i * lh) + '" text-anchor="' + anchor +
      '" class="bracket-' + ln.cls + '">' + esc(ln.text) + '</text>').join('');
  }

  function plural(n) { return n + (n === 1 ? ' win' : ' wins'); }

  function svg(leagues, seeds, info, wins) {
    var edges = '', nodes = '', labels = '';
    var lcs = wins.LCS || {}, mcs = wins.MCS || {};
    var champs = leagues.map(league => winnerOf(seeds[league].map(t => t.teamName), lcs));
    var cup = winnerOf(champs.filter(c => c), mcs);

    leagues.forEach((league, i) => {
      var al = i * 120, pl = polar(RL, al), lw = champs[i];
      edges += edge([0, 0], pl, cup && cup === lw ? info[lw] : null);
      seeds[league].forEach((seed, j) => {
        var name = seed.teamName, t = info[name] || {color: MUTED};
        var a = al + (j - 1) * 40, pt = polar(RT, a);
        edges += edge(pl, pt, lw === name ? t : null);
        var rec = seed.teamWinLoss ? ' (' + seed.teamWinLoss[0] + '-' + seed.teamWinLoss[1] + ')' : '';
        nodes += node(pt, R[2], t, name + ', ' + (t.division || league) + ' winner' + rec);
        var parts = splitName(name);
        var lines = [{text: parts[0], cls: 'city'}, {text: parts[1], cls: 'nick'}];
        if (name in lcs && !lw) {
          lines.push({text: plural(lcs[name]), cls: 'wins'});
        }
        if (j === 1) {
          var header = {text: league.toUpperCase(), cls: 'league'};
          if (Math.cos(a * Math.PI / 180) > 0.35) {
            lines.unshift(header, {text: '', cls: 'gap'});
          } else {
            lines.push({text: '', cls: 'gap'}, header);
          }
        }
        labels += textBlock(polar(RT + R[2] + 10, a), a, lines);
      });
      var title = lw ? league + ': ' + lw + ' won the league series' +
        (lw in mcs ? ', ' + plural(mcs[lw]) + ' in the Diamond Cup series' : '') : '';
      nodes += node(pl, R[1], lw ? info[lw] : null, title);
    });
    nodes += node([0, 0], R[0], cup ? info[cup] : null, cup ? cup + ' won the Diamond Cup' : '');
    return '<svg viewBox="-380 -340 760 680" role="img" aria-label="Postseason bracket">' + edges + nodes + labels +
      '</svg>';
  }

  // Path data of a team icon: each icon file is one path in a 512 by 512 box
  function iconPath(abbr) {
    return fetch('../img/' + abbr.toLowerCase() + '.svg')
      .then(res => res.text())
      .then(text => {
        var path = new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('path');
        return path ? path.getAttribute('d') : null;
      })
      .catch(() => null);
  }

  /**
   * Draw the bracket into elem.
   * seeds: API /seeds ({league: [{teamName, teamWinLoss}, ...]}, the league's three division winners)
   * teams: API /teams ([{teamName, teamAbbr, teamColor, division, ...}])
   * postseason: API /postseason ({LCS: [[game, ...], ...], MCS: [[game], ...]})
   */
  function draw(elem, seeds, teams, postseason) {
    var leagues = Object.keys(seeds).sort();
    if (leagues.length !== 3) {
      return;
    }
    var info = {};
    teams.forEach(t => { info[t.teamName] = {color: t.teamColor, abbr: t.teamAbbr, division: t.division}; });
    var names = [].concat.apply([], leagues.map(l => seeds[l].map(t => t.teamName))).filter(n => info[n]);
    Promise.all(names.map(n => iconPath(info[n].abbr))).then(paths => {
      names.forEach((n, i) => { info[n].d = paths[i]; });
      elem.innerHTML = '<h2 class="bracket-heading text-center">Postseason Bracket</h2>' +
        '<div class="bracket-tree">' + svg(leagues, seeds, info, seriesWins(postseason)) + '</div>';
    });
  }

  return {draw: draw};
})();
