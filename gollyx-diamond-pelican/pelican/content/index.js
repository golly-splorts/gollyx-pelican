(function () {

  var LandingPage = {

    // http://localhost:8989/endpoint
    // ^^^^^^^^^^^^^^^^^^^^^
    //      baseApiUrl
    // http://localhost:8000/landing.html
    // ^^^^^^^^^^^^^^^^^^^^^
    //      baseUIUrl
    baseApiUrl : getBaseApiUrl(),
    baseUIUrl : getBaseUIUrl(),

    landingDivIds : [
      'container-loading',
      'container-mode0009',
      'container-mode1019',
      'container-mode11',
      'container-mode20',
      'container-mode21',
      'container-mode30',
      'container-mode31',
      'container-mode40plus'
    ],

    init : function() {

      this.loading();

      // Load a game from the /game API endpoint
      let url = this.baseApiUrl + '/mode';
      fetch(url)
      .then(res => res.json())
      .then((modeApiResult) => {

        if (!modeApiResult.hasOwnProperty('mode') || !modeApiResult.hasOwnProperty('season')) {
          console.log(modeApiResult);
          throw "Error with required keys (mode, season) in /mode response";
        }

        var mode;
        mode = this.mode = modeApiResult.mode;

        var season;
        season = this.season = modeApiResult.season;

        var start;
        if (modeApiResult.hasOwnProperty('start')) {
          start = modeApiResult.start;
        } else {
          start = 0;
        }

        try {

          if (mode < 0) {
            this.error(mode);
          } else if (mode < 10) {
            this.mode0009(mode, start);
          } else if (mode < 20) {
            this.mode1019(mode, start);
          } else if (mode < 30) {
            this.mode2029(mode, start);
          } else if (mode < 40) {
            this.mode3039(mode);
          } else {
            this.mode40plus(mode);
          }

        } catch(err) {

          console.log('Encountered an error setting up page for specified mode ' + mode);
          console.log(err);
          this.error(-1);

        }

      })
      .catch(err => {
        console.log('Encountered an error while calling /mode');
        console.log(err);
        this.error(-1);
      });
      // Done loading game from /game API endpoint
    },

    /**
     * Handle the case of an error, tell the user something is wrong
     */
    error : function(mode) {

      // Hide elements
      this.loading(false);

      for (var c in this.landingDivIds) {
        try {
          var elem = document.getElementById(this.landingDivIds[c]);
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
      var loadingContainer = document.getElementById('container-loading');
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
     * Given a container div id, remove all other container divs
     */
    filterContainers : function(saveid) {
      var ix = this.landingDivIds.indexOf(saveid);
      if (ix<0) {
        console.log("Could not find container with ID " + saveid);
        this.error(-1);
      }
      var i;
      for (i=0; i<this.landingDivIds.length; i++) {
        if (i!=ix) {
          // Remove every div except the one with specified id
          try {
            var elem = document.getElementById(this.landingDivIds[i]);
            elem.parentNode.removeChild(elem);
          } catch (e) {
          }
        }
      }
      var container = document.getElementById(saveid);
      container.classList.remove("invisible");
      return container
    },

    /**
     * Function called if site is in mode 0-9 (pre-season)
     */
    mode0009 : function(mode, countdownStart) {
      var container = this.filterContainers('container-mode0009');
      this.updateSeasonHeader();
      this.updateCountdownClock(countdownStart);
      this.loading(false);
      this.minilife();
    },

    /**
     * Function called if site is in mode 10-19 (season underway)
     */
    mode1019 : function(mode, countdownStart) {
      if (mode == 11) {
        // Between game blocks: count down to the next game day and list its games
        var container = this.filterContainers('container-mode11');
        this.updateSeasonHeader();
        this.updateBreakTitle(countdownStart);
        this.updateCountdownClock(countdownStart);
        this.populateSeasonGames(mode, container);
        return;
      }
      var container = this.filterContainers('container-mode1019');
      this.updateSeasonHeader();
      this.populateSeasonGames(mode, container);
    },

    /**
     * Function called if site is in mode 20-29 (waiting for postseason)
     */
    mode2029 : function(mode, countdownStart) {

      // 20: league series up next, 21: Diamond Cup series up next
      var container;
      if (mode==20 || mode==21) {
        container = this.filterContainers('container-mode' + mode);
      } else {
        this.error(-1);
        return;
      }
      this.updateSeasonHeader();
      this.updateCountdownClock(countdownStart);
      this.updateBracket();
      this.populatePostseasonWaiting(mode, container);
    },

    /**
     * Function called if site is in mode 30-39 (postseason underway)
     */
    mode3039 : function(mode) {

      // 30: league series underway, 31: Diamond Cup series underway
      var container;
      if (mode==30 || mode==31) {
        container = this.filterContainers('container-mode' + mode);
      } else {
        this.error(-1);
        return;
      }
      this.updateSeasonHeader();
      this.updateBracket();
      this.populatePostseasonOngoing(mode, container);
    },

    /**
     * Function called if site is in mode 40+ (season and postseason over)
     */
    mode40plus : function(mode) {
      container = this.filterContainers('container-mode40plus');
      this.updateSeasonHeader();
      this.updateChampions();
      this.minilife();
    },

    /**
     * Use the stored site mode and current season to update the Season X header.
     * If we need to add Day Y information, call the /today endpoint.
     */
    updateSeasonHeader : function() {

      // Update the season number
      var elemId = 'landing-header-season-number';
      var seasonNumber = document.getElementById(elemId);
      if (seasonNumber == null) {
        throw "Error using season from /mode endpoint: could not find element " + elemId;
      } else if (this.season < 0) {
        throw "Error using season from /mode endpoint: invalid season " + this.season;
      } else {
        seasonNumber.innerHTML = this.season + 1;
      }

      // handle case where there is a Day to handle
      if ((this.mode >= 10) && (this.mode < 20)) {
        // Regular season days require us to look up the current day with the /today endpoint
        // #landing-header-day contains the Day Y text
        // #landing-header-day-number contains just Y

        // Hide Day Y while we're looking it up (if present...)
        dayTextId = 'landing-header-day';
        var dayText = document.getElementById(dayTextId);
        if (dayText != null) {

          dayText.classList.add('invisible');
      
          // Get current day info from API /today
          let url = this.baseApiUrl + '/today';
          fetch(url)
          .then(res => res.json())
          .then((todayApiResult) => {
            // /today gives the last day played (0-indexed); between game blocks the header names the next day
            var day = todayApiResult[1] + ((this.mode == 11) ? 2 : 1);
            var dayNumber = document.getElementById('landing-header-day-number');
            dayNumber.innerHTML = day;
            dayText.classList.remove('invisible');
            dayText.style="display: inline";
          })
          .catch(err => {
            console.log('Encountered an error while calling /today:');
            console.log(err);
            this.error(-1);
          });
        } else {
          console.log("Could not find element with id " + dayTextId + ", continuing");
        }
      }

    },

    /**
     * Title the page between game blocks: Night Watch until 6 AM (6 hours before the 12 PM block), then Day Break
     */
    updateBreakTitle : function(countdownSeconds) {
      var title = document.getElementById('landing-header-break-title');
      var dawnSeconds = 6 * 3600;
      if (countdownSeconds > dawnSeconds) {
        title.innerHTML = 'Night Watch';
        setTimeout(function() { title.innerHTML = 'Day Break'; }, (countdownSeconds - dawnSeconds) * 1000);
      } else {
        title.innerHTML = 'Day Break';
      }
    },

    updateCountdownClock : function(countdownSeconds) {
      var unixStart = Math.floor(Date.now() / 1000) + countdownSeconds;
      var flipdown = new FlipDown(unixStart, {
        headings: ["D", "H", "M", "S"],
        theme: "light",
      }).start();
    },

    /**
     * Draw the postseason bracket in the container's .postseason-bracket div from the API /seeds, /teams
     * and /postseason endpoints; the series underway or up next is outlined.
     */
    updateBracket : function() {
      var elem = document.getElementsByClassName('postseason-bracket')[0];
      if (elem == null) {
        return;
      }
      var activeSeries = {20: 'LCS', 30: 'LCS', 21: 'MCS', 31: 'MCS'}[this.mode];
      var api = this.baseApiUrl;
      Promise.all(['/seeds', '/teams', '/postseason'].map(endpoint => fetch(api + endpoint).then(res => res.json())))
      .then(([seeds, teams, postseason]) => {
        PostseasonBracket.draw(elem, seeds, teams, postseason, activeSeries);
      })
      .catch(err => {
        console.log("Error while drawing the postseason bracket");
        console.log(err);
        this.error(-1);
      });
    },

    /**
     * Populate the champion information on the season-is-over page
     * using information from the API /champion endpoint.
     */
    updateChampions : function() {

      var champs = document.getElementById('champion-team');
      var champsIcon = document.getElementById('champion-icon');
      var champsName = document.getElementById('champion-name-header');

      // get current champion from API
      let url = this.baseApiUrl + '/champion';
      fetch(url)
      .then(res => res.json())
      .then((apiResult) => {

        if (apiResult.hasOwnProperty('teamName') && apiResult.hasOwnProperty('teamAbbr')) {

          this.loading(false);

          champs.innerHTML = apiResult.teamName;
          champs.style.color = apiResult.teamColor;

          // Make champion name header visible
          champsName.classList.remove('invisible');

          var iconSize = "200";
          var iconId = "champion-icon";
          var icontainerId = "champion-icon-container";
          var icontainer = document.getElementById(icontainerId);
          var svg = document.createElement("object");
          svg.setAttribute('type', 'image/svg+xml');
          svg.setAttribute('data', '../img/' + apiResult.teamAbbr.toLowerCase() + '.svg');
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
              child.attr('fill', apiResult.teamColor);
              $('#' + elemId).removeClass('invisible');
            }
          }

          // This fails pretty often, so try a few times.
          setTimeout(paint, 100,  apiResult.teamColor, iconId);
          setTimeout(paint, 500,  apiResult.teamColor, iconId);
          setTimeout(paint, 1500, apiResult.teamColor, iconId);

        } else {
          throw "Missing required keys (teamName, teamAbbr) from /champion API response";
        }

      })
      .catch(err => {
        console.log("Encountered an error calling /champion API endpoint");
        console.log(err);
        this.error(-1);
      }); // end /champion api call

    },

    /**
     * Add the minilife player to the appropriate <div> element
     */
    minilife : function() {
      var minilife = document.getElementById('minilife-player');
      var template = document.getElementById('minilife-template');
      var clone = template.content.cloneNode(true);
      minilife.appendChild(clone);

      var bod = document.getElementsByTagName('body')[0];
      var jsfiles = ['json-sans-eval.js', 'minilife.js'];
      for (let j in jsfiles) {
        var script = document.createElement('script');
        script.setAttribute('type', 'text/javascript');
        script.setAttribute('src', this.baseUIUrl + '/theme/js/' + jsfiles[j]);
        bod.append(script);
        if (j==1) {
          script.onload = () => {
            MiniGOL.init();
          }
        }
      }
    },

    /**
     * Lay games out in the page's three league columns (#league-N-container, #league-N-name), one card each.
     */
    fillColumns : function(games, templateId, opts) {
      var cols = GameCard.columns(games, 3);
      for (var i = 0; i < cols.length; i++) {
        var container = document.getElementById('league-' + (i + 1) + '-container');
        var name = document.getElementById('league-' + (i + 1) + '-name');
        if (container == null || name == null) {
          throw "Could not find the column for league " + (i + 1);
        }
        name.innerHTML = cols[i].name;
        cols[i].games.forEach(game => GameCard.add(container, templateId, game, opts));
      }
    },

    /**
     * Get the games underway (or up next) from the API /currentGames endpoint and hand them to fn.
     */
    withCurrentGames : function(fn) {
      fetch(this.baseApiUrl + '/currentGames')
      .then(res => res.json())
      .then((games) => {
        this.loading(false);
        fn(games);
      })
      .catch(err => {
        console.log("Encountered an error in the /currentGames API call");
        console.log(err);
        this.error(-1);
      });
    },

    /**
     * Regular season: today's games, three teams per card, in the three league columns.
     */
    populateSeasonGames : function(mode, container) {
      var templateId = (mode == 11) ? 'scheduled-game-template' : 'inprogress-game-template';
      this.withCurrentGames(games => this.fillColumns(games, templateId, {baseUIUrl: this.baseUIUrl}));
    },

    /**
     * Postseason, waiting: the first game of each league series (mode 20) or of the Diamond Cup series (mode 21).
     */
    populatePostseasonWaiting : function(mode, container) {
      this.withCurrentGames(games => {
        if (mode == 20) {
          this.fillColumns(games, 'scheduled-postgame-template', {});
        } else {
          var cup = document.getElementById('mcs-league-waiting-container');
          games.forEach(game => GameCard.add(cup, 'scheduled-postgame-template', game, {}));
        }
      });
    },

    /**
     * Postseason, underway: today's league series games (mode 30) or Diamond Cup series game (mode 31),
     * with each team's series record.
     */
    populatePostseasonOngoing : function(mode, container) {
      var opts = {series: true, baseUIUrl: this.baseUIUrl};
      this.withCurrentGames(games => {
        if (mode == 30) {
          this.fillColumns(games, 'inprogress-postgame-template', opts);
        } else {
          var cup = document.getElementById('mcs-league-ongoing-container');
          games.forEach(game => GameCard.add(cup, 'inprogress-postgame-template', game, opts));
        }
      });
    },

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

  };

  LandingPage.registerEvent(window, 'load', function () {
    LandingPage.init();
  }, false);

}());
