(function () {

  var PostseasonPage = {

    baseApiUrl : getBaseApiUrl(),
    baseUIUrl : getBaseUIUrl(),

    mode : null,

    loadingElem : null,

    containers : [
      'season-header-container',
      'postseason-toc-container',
      'postseason-champion-container',
      'postseason-bracket-container',
      'postseason-mcs-container',
      'postseason-lcs-container'
    ],

    init : function() {
      this.loading();
      this.loadConfig();
    },

    /**
     * Handle the case of an error, tell the user something is wrong
     */
    error : function(mode) {

      // Hide elements
      this.loading(false);

      for (var c in this.containers) {
        try {
          var elem = document.getElementById(this.containers[c]);
          elem.classList.add('invisible');
        } catch (e) {
          // do nothing
        }
      }

      // Show error 
      var container = document.getElementById('container-error');
      container.classList.remove("invisible");
    },

    /**
     * Show/hide the site loading message while waiting for the API response
     */
    loading : function(show = true) {
      var loadingMessages = document.getElementsByClassName("loading-message");
      var m;
      for (m = 0; m < loadingMessages.length; m++) {
        var elem = loadingMessages[m];
        if (show) {
          // Reveal the loading message
          elem.classList.remove('invisible');
        } else {
          // Remove the loading message
          elem.remove();
        }
      }
      var loadingContainer = document.getElementById('loading-container');
      if (show) {
        // Make loading message container uninvisible
        if (loadingContainer != null) {
          loadingContainer.classList.remove('invisible');
        }
      } else {
        // Remove the loading message container
        if (loadingContainer != null) {
          loadingContainer.remove();
        }
      }
    },

    /**
     * Load parameters from the URL (if any are specified)
     * and pass them along to the API-calling functions.
     */
    loadConfig : function() {

      // season parameter is zero-indexed
      var url_season = this.helpers.getUrlParameter('season');
      // which_season parameter is one-indexed
      var url_which_season = this.helpers.getUrlParameter('which_season');

      // Check current season and day
      let url = this.baseApiUrl + '/mode';
      fetch(url)
      .then(res => res.json())
      .then((modeApiResult) => {

        if (!modeApiResult.hasOwnProperty('season') || !modeApiResult.hasOwnProperty('mode')) {
          throw "Did not find required keys (mode, season) in API /mode response"
        }
        this.currentSeason = modeApiResult.season;
        this.mode = mode = modeApiResult.mode;

        if (url_which_season != null) {
          this.season = url_which_season - 1;
        } else if (url_season != null) {
          this.season = url_season;
        } else {
          this.season = this.currentSeason;
        }

        if (this.season < this.currentSeason) {
          this.updatePostseasonHeader(this.season);
          this.processPostseasonData(this.season);

        } else if (this.season == this.currentSeason) {
          this.updatePostseasonHeader(this.season);
          if (mode < 0) {
            throw "Invalid mode " + mode;
          } else if (mode <= 20) {
            // Waiting for the postseason (the league championship series) to start
            this.postseasonWaitingMessage()
          } else if (mode==30 && modeApiResult.elapsed<3600) {
            // Waiting for the first league championship series games to finish
            this.postseasonWaitingMessage()
          } else {
            this.processPostseasonData(this.season);
          }

        } else {
          throw "Invalid season number requested: " + this.season;
        }

      })
      .catch(err => {
        console.log("Encountered error while calling /mode API endpoint");
        console.log(err);
        this.error(-1);
      });

    },

    postseasonWaitingMessage : function() {
      // Hide loading message
      this.loading(false);
      // Show waiting message
      var waitingElem = document.getElementById('container-postseason-waiting');
      waitingElem.classList.remove('invisible');
    },

    /**
     * Update the "Season X" header
     */
    updatePostseasonHeader : function(season0) {

      var seasonHeaderContainer = document.getElementById('season-header-container');

      // get element by id "landing-header-season" and change innerHTML to current season
      var seasonHead = document.getElementById('season-header-season-number');
      if (seasonHead != null) {
        var sp1 = parseInt(season0) + 1;
        seasonHead.innerHTML = sp1;
      }

      seasonHeaderContainer.classList.remove('invisible');

    },

    /**
     * Get the postseason games and fill the bracket, the Diamond Cup series (MCS) and the three league
     * championship series (LCS).
     */
    processPostseasonData : function(season0) {

      let postseasonUrl = this.baseApiUrl + '/postseason/' + season0;
      fetch(postseasonUrl)
      .then(res => res.json())
      .then((postseasonApiResult) => {

        this.loading(false);

        // Show table of contents
        var tocElem = document.getElementById('postseason-toc-container');
        tocElem.classList.remove('invisible');

        if (this.mode >= 40 || season0 < this.currentSeason) {
          this.fillChampionsContainer(season0);
        }

        this.fillBracket(season0, postseasonApiResult);

        // In the current season, a series that has not started is missing or an empty list
        var lcs = postseasonApiResult['LCS'] || [];
        var mcs = postseasonApiResult['MCS'] || [];
        if (mcs.length > 0) {
          this.addTocLink('mcs');
          this.fillMcsContainer(mcs);
        }
        if (lcs.length > 0) {
          this.addTocLink('lcs');
          this.fillLcsContainer(lcs);
        }

      })
      .catch(err => {
        console.log("Encountered error while calling /postseason endpoint");
        console.log(err);
        this.error(-1);
      });

    },

    /**
     * Draw the radial tree bracket from the API /seeds and /teams endpoints and the postseason games so far.
     */
    fillBracket : function(season0, postseasonApiResult) {
      var container = document.getElementById('postseason-bracket-container');
      var elem = document.getElementById('postseason-bracket');
      var api = this.baseApiUrl;
      Promise.all(['/seeds/', '/teams/'].map(endpoint => fetch(api + endpoint + season0).then(res => res.json())))
      .then(([seeds, teams]) => {
        if (Object.keys(seeds).length == 0) {
          return;
        }
        PostseasonBracket.draw(elem, seeds, teams, postseasonApiResult);
        this.addTocLink('bracket');
        container.classList.remove('invisible');
      })
      .catch(err => {
        console.log("Error while drawing the postseason bracket");
        console.log(err);
        this.error(-1);
      });
    },

    /**
     * Fill the three league columns with each league's LCS games, in game order.
     */
    fillLcsContainer : function(miniseason) {
      var games = [].concat.apply([], miniseason);
      var leagues = Array.from(new Set(games.map(g => g.league))).sort();
      leagues.forEach((league, iL) => {
        var nameElem = document.getElementById('lcs-league-' + (iL + 1) + '-name');
        if (nameElem != null) {
          nameElem.innerHTML = league + ' Championship Series';
        }
        var column = document.getElementById('lcs-league-' + (iL + 1) + '-container');
        if (column != null) {
          games.filter(g => g.league == league).forEach(g => this.addGame(g, column));
        }
      });
      document.getElementById('postseason-lcs-container').classList.remove('invisible');
    },

    /**
     * Fill the Diamond Cup series row, one column per game.
     */
    fillMcsContainer : function(miniseason) {
      var row = document.getElementById('mcs-league-container');
      [].concat.apply([], miniseason).forEach(g => {
        var column = document.createElement('div');
        column.classList.add('col-lg-4', 'league-container');
        row.appendChild(column);
        this.addGame(g, column);
      });
      document.getElementById('postseason-mcs-container').classList.remove('invisible');
    },

    addGame : function(game, container) {
      GameCard.add(container, 'finished-postgame-template', game, {baseUIUrl: this.baseUIUrl});
    },

    /**
     * Populate a champion title with the champion, if there is one.
     */
    fillChampionsContainer : function(season0) {

      var container = document.getElementById('postseason-champion-container');
      var championTeamElem = document.getElementById('champion-team');

      // Get champion
      let champUrl = this.baseApiUrl + '/champion/' + season0;
      fetch(champUrl)
      .then(res => res.json())
      .then((champApiResult) => {

        var winTeamname, winTeamColor, winTeamAbbr;

        if (!champApiResult.hasOwnProperty('teamName')) {
          throw "Error getting required key (teamName) from /champion API response";
        } else {
          winTeamName = champApiResult.teamName;
        }

        if (!champApiResult.hasOwnProperty('teamColor')) {
          throw "Error getting required key (teamColor) from /champion API response";
        } else {
          winTeamColor = champApiResult.teamColor;
        }

        if (!champApiResult.hasOwnProperty('teamAbbr')) {
          throw "Error getting required key (teamAbbr) from /champion API response";
        } else {
          winTeamAbbr = champApiResult.teamAbbr;
        }

        // Populate champion name/color
        if (winTeamName != null && winTeamColor != null) {
          championTeamElem.innerHTML = winTeamName;
          championTeamElem.style.color = winTeamColor;
          container.classList.remove('invisible');
        } else {
          throw "Error finding winning team name/color from /champion API response";
        }

        // Draw team icon
        if (winTeamAbbr != null) {

          var iconSize = "250";
          var iconId = "champion-icon";
          var icontainerId = "champion-icon-container";
          var icontainer = document.getElementById(icontainerId);
          var svg = document.createElement("object");
          svg.setAttribute('type', 'image/svg+xml');
          svg.setAttribute('rel', 'prefetch');
          svg.setAttribute('data', '../img/' + winTeamAbbr.toLowerCase() + '.svg');
          svg.setAttribute('height', iconSize);
          svg.setAttribute('width', iconSize);
          svg.setAttribute('id', iconId);
          svg.classList.add('icon');
          svg.classList.add('team-icon');
          svg.classList.add('invisible');
          icontainer.appendChild(svg);

          // Wait a little bit for the data to load,
          // then modify the color and make it visible
          var paint = function(color, elemId) {
            var mysvg = $('#' + elemId).getSVG();
            var child = mysvg.find("g path:first-child()");
            if (child.length > 0) {
              child.attr('fill', color);
              $('#' + elemId).removeClass('invisible');
            }
          }
          // This fails pretty often, so try a few times.
          setTimeout(paint, 100,  winTeamColor, iconId);
          setTimeout(paint, 250,  winTeamColor, iconId);
          setTimeout(paint, 500,  winTeamColor, iconId);
          setTimeout(paint, 1000, winTeamColor, iconId);
          setTimeout(paint, 1500, winTeamColor, iconId);

        } else {
          throw "Error finding winning team abbr from /champion API response";
        }

      })
      .catch(err => {
        console.log("Encountered error while calling /champion API endpoint");
        console.log(err);
        this.error(-1);
      }); // end /champion api call

    },

    /**
     * Show the table of contents link to a section (bracket, mcs or lcs)
     */
    addTocLink : function(lower) {
      var idLabel = lower + '-postseason-toc-text';
      var tocElem = document.getElementById(idLabel);
      if (tocElem==null) {
        throw "Could not find table of contents element with id " + idLabel;
      }
      tocElem.style.display = '';
    },

    /***************************************************
     * Helper functions
     */
    helpers : {
      urlParameters : null, // Cache

      /**
       * Register Event
       */
      registerEvent : function (element, event, handler, capture) {
        if (/msie/i.test(navigator.userAgent)) {
          element.attachEvent('on' + event, handler);
        } else {
          element.addEventListener(event, handler, capture);
        }
      },


      /**
       * Get URL Parameters
       */
      getUrlParameter : function(name) {
        if (this.urlParameters === null) { // Cache miss
          var hash, hashes, i;

          this.urlParameters = [];
          hashes = window.location.href.slice(window.location.href.indexOf('?') + 1).split('&');

          for (i = 0; i < hashes.length; i++) {
            hash = hashes[i].split('=');
            this.urlParameters.push(hash[0]);
            this.urlParameters[hash[0]] = hash[1];
          }
        }

        return this.urlParameters[name];
      }

    },

  };

  PostseasonPage.helpers.registerEvent(window, 'load', function () {
    PostseasonPage.init();
  }, false);

}());
