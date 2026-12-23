(function () {

  var SeasonPage = {

    baseApiUrl : getBaseApiUrl(),
    baseUIUrl : getBaseUIUrl(),

    loadingElem: null,

    containers : [
      'season-header-container',
      'day-buttons-container',
      'season-days-container'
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
          this.updateSeasonHeader(this.season);
          this.processSeasonData(this.season);

        } else if (this.season == this.currentSeason) {
          this.updateSeasonHeader(this.season);
          if (mode < 0) {
            throw "Invalid mode " + mode;
          } else if (mode < 10) {
            // Season has not started
            this.seasonWaitingMessage();
          } else if (mode < 20 && modeApiResult.elapsed < 3600) {
            // For the first 1 day, there is no data to show
            this.seasonWaitingMessage();
          } else {
            // Show all the data
            this.processSeasonData(this.season);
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

    seasonWaitingMessage : function() {
      // Hide loading message
      this.loading(false);
      // Show waiting for postseason message
      var waitingElem = document.getElementById('container-season-waiting');
      waitingElem.classList.remove('invisible');
    },

    /**
     * Update the "Season X" or "Season X Day Y" header with information
     * from the API /today endpoint.
     */
    updateSeasonHeader : function(season0) {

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
     * Get season data from the API and process it.
     */
    processSeasonData : function(season) {

      // Get all games for this season
      let url = this.baseApiUrl + '/season/' + season;
      fetch(url)
      .then(res => res.json())
      .then((seasonApiResult) => {

        this.loading(false);

        var seasonDaysContainer = document.getElementById('season-days-container');
        seasonDaysContainer.classList.remove('invisible');

        this.setDayButtons(seasonApiResult);
        this.populateSeasonDays(season, seasonApiResult);

      })
      .catch(err => {
        console.log("Encountered error while calling /season API endpoint");
        console.log(err);
        this.error(-1);
      });

    },

    /**
     * Use the number of days in the season returned
     * to create a button for each day in the season.
     */
    setDayButtons : function(seasonApiResult) {
      var dayContainer = document.getElementById('day-buttons-container');
      dayContainer.classList.remove('invisible');

      // eleven day buttons per row: the 33 days make three rows, one per game block
      var daysPerRow = 11;
      var dayButtonsDivRow, rowButtonUlList;

      for (var iDay = 0; iDay < seasonApiResult.length; iDay++) {
        if (iDay % daysPerRow == 0) {
          dayButtonsDivRow = document.createElement('div');
          dayButtonsDivRow.classList.add('row');
          dayButtonsDivRow.classList.add('justify-content-center');

          rowButtonUlList = document.createElement('ul');
          rowButtonUlList.classList.add('pagination');
          rowButtonUlList.classList.add('pagination-sm');
          rowButtonUlList.classList.add('mb-1');

          dayButtonsDivRow.appendChild(rowButtonUlList);
          dayContainer.appendChild(dayButtonsDivRow);
        }
        // Create a button for this day
        var day = iDay + 1;
        var buttonLiElement = document.createElement('li');
        buttonLiElement.classList.add('page-item');
        buttonLiElement.classList.add('text-center');
        buttonLiElement.classList.add('season-number-button');

        var a = document.createElement('a');
        a.classList.add('page-link');
        a.setAttribute('href', '#' + day);
        a.innerHTML = day;

        buttonLiElement.appendChild(a);
        rowButtonUlList.appendChild(buttonLiElement);
      }
    },

    /**
     * The core function.
     * Create day containers for each day, and add each game to each day container.
     */
    populateSeasonDays : function(season, seasonApiResult) {

      var seasonDaysContainer = document.getElementById('season-days-container');
      var seasonDayContainerTemplate = document.getElementById('season-day-container-template');
      seasonDaysContainer.classList.remove('invisible');

      // Newest day first
      for (var iDay = seasonApiResult.length - 1; iDay >= 0; iDay--) {
        var dayCloneFragment = seasonDayContainerTemplate.content.cloneNode(true);
        var todayDiv = dayCloneFragment.querySelector(".season-day-container");
        todayDiv.setAttribute("id", "season-" + season + "-day-" + (iDay + 1));
        seasonDaysContainer.appendChild(dayCloneFragment);

        Array.from(todayDiv.getElementsByClassName('season-day-anchor')).forEach(e => e.setAttribute('name', iDay + 1));
        Array.from(todayDiv.getElementsByClassName('season-day')).forEach(e => { e.innerHTML = iDay + 1; });

        // Three columns: one per league on division and league days, interleague games dealt across all three
        var cols = GameCard.columns(seasonApiResult[iDay], 3);
        for (var iL = 0; iL < cols.length; iL++) {
          Array.from(todayDiv.getElementsByClassName("league-" + (iL + 1) + "-name")).forEach(e => { e.innerHTML = cols[iL].name; });
          var containers = todayDiv.getElementsByClassName('league-' + (iL + 1) + '-container');
          for (var iC = 0; iC < containers.length; iC++) {
            for (var iG = 0; iG < cols[iL].games.length; iG++) {
              GameCard.add(containers[iC], 'finished-game-template', cols[iL].games[iG], {baseUIUrl: this.baseUIUrl});
            }
          }
        }
      }
    },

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

  SeasonPage.helpers.registerEvent(window, 'load', function () {
    SeasonPage.init();
  }, false);

}());
