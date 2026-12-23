/**
 * Game cards for three-team games: fill a card from an API game, and lay a day's games out in three columns.
 */
var GameCard = (function () {

  var NTEAMS = 3;

  function each(elem, cls, fn) {
    Array.from(elem.getElementsByClassName(cls)).forEach(fn);
  }

  function record(wl) {
    return '(' + wl[0] + '-' + wl[1] + ')';
  }

  /**
   * Fill the card elem with game. opts.series puts each team's series record in its seed slot, else the slot is
   * removed; opts.baseUIUrl points the View Simulation button at the simulator.
   */
  function fill(elem, game, opts) {
    opts = opts || {};
    var scores = [];
    for (var k = 1; k <= NTEAMS; k++) {
      var t = 'team' + k;
      if (!game.hasOwnProperty(t + 'Name')) {
        each(elem, 'game-card-' + t, e => e.remove());
        continue;
      }
      each(elem, t + 'name', e => { e.innerHTML = game[t + 'Name']; });
      if (game[t + 'Color']) {
        each(elem, t + 'color', e => { e.style.color = game[t + 'Color']; });
      }
      if (game[t + 'Abbr']) {
        var mask = 'url(../img/' + game[t + 'Abbr'].toLowerCase() + '.svg)';
        each(elem, t + 'icon', e => { e.style.webkitMaskImage = mask; e.style.maskImage = mask; });
      }
      if (game[t + 'WinLoss']) {
        each(elem, t + 'record', e => { e.innerHTML = record(game[t + 'WinLoss']); });
      }
      if (game[t + 'SeriesWinLoss']) {
        each(elem, t + 'seriesrecord', e => { e.innerHTML = record(game[t + 'SeriesWinLoss']); });
      }
      if (opts.series && game[t + 'SeriesWinLoss']) {
        each(elem, t + 'seed', e => { e.innerHTML = record(game[t + 'SeriesWinLoss']); });
      } else {
        each(elem, t + 'seed', e => e.remove());
      }
      if (game.hasOwnProperty(t + 'Score')) {
        each(elem, 'livecells' + k, e => { e.innerHTML = game[t + 'Score']; });
        scores.push([k, game[t + 'Score']]);
      }
    }

    // On cards that show scores, mark the winner and grey out every other team
    if (scores.length > 1 && elem.getElementsByClassName('livecells1').length > 0) {
      var best = Math.max.apply(null, scores.map(s => s[1]));
      if (scores.filter(s => s[1] == best).length == 1) {
        scores.forEach(s => {
          var cls = (s[1] < best) ? 'game-card-lost' : 'game-card-won';
          each(elem, 'game-card-team' + s[0], e => e.classList.add(cls));
        });
      }
    }

    if (game.hasOwnProperty('description')) {
      each(elem, 'postseason-game-description', e => { e.innerHTML = game.description.replace(', ', '<br>'); });
    }
    if (game.hasOwnProperty('mapName')) {
      each(elem, 'map-name', e => { e.innerHTML = game.mapName; });
    }
    if (game.hasOwnProperty('generations')) {
      each(elem, 'generations-number', e => { e.innerHTML = game.generations; });
    }
    if (game.hasOwnProperty('id') && opts.baseUIUrl) {
      var url = opts.baseUIUrl + '/simulator/index.html?gameId=' + game.id;
      each(elem, 'simulate', e => e.setAttribute('href', url));
    }
  }

  /**
   * Clone the template, fill it with game, and append it to container.
   */
  function add(container, templateId, game, opts) {
    var fragment = document.getElementById(templateId).content.cloneNode(true);
    var card = fragment.querySelector('.card');
    if (game.hasOwnProperty('id')) {
      card.setAttribute('id', game.id);
    }
    container.appendChild(fragment);
    fill(card, game, opts);
    return card;
  }

  /**
   * Split a day's games into ncols columns of {name, games}. Division and league games go under their league,
   * in alphabetical order; interleague games have every league in them, so they are dealt across the columns,
   * and only the first column is headed Interleague.
   */
  function columns(games, ncols) {
    var leagues = Array.from(new Set(games.map(g => g.league))).sort();
    if (leagues.length == ncols) {
      return leagues.map(league => ({name: league, games: games.filter(g => g.league == league)}));
    }
    var cols = [];
    for (var i = 0; i < ncols; i++) {
      cols.push({name: i == 0 ? leagues.join(', ') : '&nbsp;', games: []});
    }
    games.forEach((g, i) => cols[i % ncols].games.push(g));
    return cols;
  }

  return {fill: fill, add: add, columns: columns};

}());
