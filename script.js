document.addEventListener("DOMContentLoaded", init);

// 1. CONFIGURATION, STATE, AND DOM ELEMENTS


//  Configuration constants

const config = {
  API_KEY: "62b2e16a2a9425371c57b5aff3cd9754",
  BASE_URL: "https://api.themoviedb.org/3",
  IMAGE_BASE_URL: "https://image.tmdb.org/t/p/w500",
};

//  Application state
const state = {
  currentPage: 1,
  currentSortBy: "popularity.desc",
  currentFilters: {},
  selectedLanguage: "none",
  lastScrollY: window.scrollY,
  selectedKeywords: [],
  suggestionDebounceTimer: null,
};


//  DOM element cache
const DOM = {
  body: document.querySelector(".body"),
  header: document.querySelector(".header"),
  moviesGrid: document.getElementById("movies-grid"),
  loadMoreBtn: document.getElementById("load-more-btn"),
  loadingIndicator: document.getElementById("loading-indicator"),
  errorMessage: document.getElementById("error-message"),

  // Search & Sort
  sortOptions: document.getElementById("sort-options"),
  searchButton: document.getElementById("search-button"),
  stickySearchBtn: document.getElementById("sticky-search"),

  // Mobile Menu
  burgerMenuBtn: document.getElementById("burger-menu-btn"),
  mobileMenuPanel: document.getElementById("mobile-menu-panel"),

  // Filters
  sidebar: document.querySelector(".sidebar"),
  filterPanel: document.querySelector(
    '.collapsible-panel[data-section="filters"]'
  ),
  genreCheckboxesContainer: document.getElementById("genre-checkboxes"),
  dateFromInput: document.getElementById("date-from"),
  dateToInput: document.getElementById("date-to"),

  // Release Date Filters
  searchAllReleasesCheckbox: document.getElementById("search-all-releases"),
  advancedReleaseOptionsContainer: document.getElementById(
    "advanced-release-options"
  ),
  searchAllCountriesCheckbox: document.getElementById("search-all-countries"),
  countrySelectContainer: document.getElementById("country-select-container"),
  countrySelect: document.getElementById("country-select"),
  releaseTypesContainer: document.getElementById("release-types-container"),

  // Language Filters
  languageSelectWrapper: document.getElementById("language-select-wrapper"),
  languageSelectButton: document.getElementById("language-select-button"),
  languageSelectValue: document.getElementById("language-select-value"),
  languageSelectPanel: document.getElementById("language-select-panel"),
  languageSearchInput: document.getElementById("language-search-input"),
  languageOptionsList: document.getElementById("language-options-list"),

  // Keyword Filters
  keywordsWrapper: document.getElementById("keywords-wrapper"),
  keywordTagsList: document.getElementById("keyword-tags-list"),
  keywordInput: document.getElementById("keyword-input"),
  keywordSuggestionsPanel: document.getElementById(
    "keyword-suggestions-panel"
  ),
  keywordSuggestionsList: document.getElementById("keyword-suggestions-list"),
  clearAllKeywordsBtn: document.getElementById("clear-all-keywords-btn"),

  // Slider Filters
  scoreMinSlider: document.getElementById("user-score-min"),
  scoreMaxSlider: document.getElementById("user-score-max"),
  scoreTrack: document.getElementById("score-track"),
  scoreMinLabel: document.getElementById("score-min-label"),
  scoreMaxLabel: document.getElementById("score-max-label"),
  votesSlider: document.getElementById("min-votes-slider"),
  votesTrack: document.getElementById("votes-track"),
  votesMinLabel: document.getElementById("votes-min-label"),
  runtimeMinSlider: document.getElementById("runtime-min"),
  runtimeMaxSlider: document.getElementById("runtime-max"),
  runtimeTrack: document.getElementById("runtime-track"),
  runtimeMinLabel: document.getElementById("runtime-min-label"),
  runtimeMaxLabel: document.getElementById("runtime-max-label"),
};

// 2. INITIALIZATION

//  Main initialization function
function init() {
  // 1. Fetch initial data
  fetchGenres();
  fetchCountries();
  fetchLanguages();

  // 2. Set up all event listeners
  setupEventListeners();

  // 3. Initialize UI components
  updateDualSlider(
    DOM.scoreMinSlider,
    DOM.scoreMaxSlider,
    DOM.scoreTrack,
    DOM.scoreMinLabel,
    DOM.scoreMaxLabel
  );
  updateSingleSlider(DOM.votesSlider, DOM.votesTrack, DOM.votesMinLabel);
  updateDualSlider(
    DOM.runtimeMinSlider,
    DOM.runtimeMaxSlider,
    DOM.runtimeTrack,
    DOM.runtimeMinLabel,
    DOM.runtimeMaxLabel
  );
  handleReleaseOptionsToggle();
}


function setupEventListeners() {
  DOM.loadMoreBtn.addEventListener("click", handleLoadMore);

  // General Filters
  DOM.sortOptions.addEventListener("change", enableSearch);
  DOM.dateFromInput.addEventListener("change", enableSearch);
  DOM.dateToInput.addEventListener("change", enableSearch);

  // Keyword Listeners
  DOM.keywordInput.addEventListener("input", onKeywordInputChange);
  DOM.keywordInput.addEventListener("focus", () => onKeywordInputChange());
  DOM.clearAllKeywordsBtn.addEventListener("click", clearAllKeywords);
  document.addEventListener("click", (event) => {
    if (!DOM.keywordsWrapper.contains(event.target)) {
      DOM.keywordSuggestionsPanel.style.display = "none";
    }
  });

  // Slider Listeners
  DOM.scoreMinSlider.addEventListener("input", handleDualSlider);
  DOM.scoreMaxSlider.addEventListener("input", handleDualSlider);
  DOM.votesSlider.addEventListener("input", handleSingleSlider);
  DOM.runtimeMinSlider.addEventListener("input", handleDualSlider);
  DOM.runtimeMaxSlider.addEventListener("input", handleDualSlider);

  // Release Date Listeners
  DOM.searchAllReleasesCheckbox.addEventListener(
    "change",
    handleReleaseOptionsToggle
  );
  DOM.searchAllCountriesCheckbox.addEventListener(
    "change",
    handleCountryOptionsToggle
  );
  const releaseTypeCheckboxes = DOM.releaseTypesContainer.querySelectorAll(
    ".release-type-checkbox"
  );
  releaseTypeCheckboxes.forEach((box) =>
    box.addEventListener("change", enableSearch)
  );

  // Language Filter Listeners
  DOM.languageSelectButton.addEventListener("click", toggleLanguageDropdown);
  DOM.languageSearchInput.addEventListener("input", filterLanguages);
  document.addEventListener("click", (event) => {
    if (
      !DOM.languageSelectWrapper.contains(event.target) &&
      DOM.languageSelectButton.getAttribute("aria-expanded") === "true"
    ) {
      toggleLanguageDropdown(false);
    }
  });

  // Search Buttons
  DOM.searchButton.addEventListener("click", handleFilterSearch);
  DOM.stickySearchBtn.addEventListener("click", handleFilterSearch);

  // Collapsible Panels
  const panelHeaders = document.querySelectorAll(
    ".collapsible-panel .panel-header"
  );
  panelHeaders.forEach((header) => {
    header.addEventListener("click", () => {
      const panel = header.closest(".collapsible-panel");
      panel.classList.toggle("open");
    });
  });

  // Sticky Search Button Observer
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (entry.isIntersecting) {
        DOM.stickySearchBtn.style.display = "none";
      } else {
        if (!DOM.searchButton.disabled) {
          DOM.stickySearchBtn.style.display = "block";
        }
      }
    },
    { root: null, threshold: 0.1 }
  );
  observer.observe(DOM.searchButton);

  window.addEventListener("scroll", handleHeaderScroll);
  DOM.burgerMenuBtn.addEventListener("click", toggleMobileMenu);
}

// 3. API FETCHING

//  Fetches movies based on current state (filters, sorting, page)
async function fetchMovies(isNewQuery) {
  if (isNewQuery) {
    DOM.loadMoreBtn.style.display = "none";
  } else {
    DOM.loadingIndicator.style.display = "block";
  }
  DOM.errorMessage.style.display = "none";

  let params = new URLSearchParams({
    api_key: config.API_KEY,
    sort_by: state.currentSortBy,
    page: state.currentPage,
  });

  for (const key in state.currentFilters) {
    if (state.currentFilters[key]) {
      params.append(key, state.currentFilters[key]);
    }
  }

  const url = `${config.BASE_URL}/discover/movie?${params.toString()}`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
    const data = await response.json();
    renderMovies(data.results, isNewQuery);

    if (state.currentPage < data.total_pages && data.results.length > 0) {
      DOM.loadMoreBtn.style.display = "block";
    } else {
      DOM.loadMoreBtn.style.display = "none";
    }
  } catch (error) {
    console.error("Movie API Error:", error);
    showStatus("error", "Failed to load movies. Please try again.");
  } finally {
    DOM.loadingIndicator.style.display = "none";
  }
}

//  Fetches movie genres and populates the filter
async function fetchGenres() {
  const url = `${config.BASE_URL}/genre/movie/list?api_key=${config.API_KEY}`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch genres");
    const data = await response.json();
    renderGenreFilters(data.genres);
    handleFilterSearch();
  } catch (error) {
    console.error("Genre API Error:", error);
    DOM.genreCheckboxesContainer.textContent = "";
    const errorP = document.createElement("p");
    errorP.classList.add("error");
    errorP.textContent = "Could not load filters.";
    DOM.genreCheckboxesContainer.appendChild(errorP);
    showStatus("error", "Failed to load filters. Check your network.");
  }
}

// Fetches countries for the release date filter
async function fetchCountries() {
  const url = `${config.BASE_URL}/configuration/countries?api_key=${config.API_KEY}`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch countries");
    let countries = await response.json();
    countries.sort((a, b) => a.english_name.localeCompare(b.english_name));
    renderCountries(countries);
  } catch (error) {
    console.error("Country API Error:", error);
    DOM.countrySelect.disabled = true;
    DOM.countrySelect.textContent = "";
    const option = document.createElement("option");
    option.textContent = "Error loading countries";
    DOM.countrySelect.appendChild(option);
  }
}

//  Fetches languages for the language filter
async function fetchLanguages() {
  const url = `${config.BASE_URL}/configuration/languages?api_key=${config.API_KEY}`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch languages");
    let languages = await response.json();
    languages.sort((a, b) => a.english_name.localeCompare(b.english_name));
    renderLanguages(languages);
  } catch (error) {
    console.error("Language API Error:", error);
    DOM.languageOptionsList.textContent = "";
    const errorLi = document.createElement("li");
    errorLi.textContent = "Error loading languages";
    DOM.languageOptionsList.appendChild(errorLi);
  }
}

/**
 * Fetches keyword suggestions as the user types
 */
async function fetchKeywordSuggestions(query) {
  if (query.length === 0) return;
  const url = `${config.BASE_URL}/search/keyword?api_key=${
    config.API_KEY
  }&query=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Keyword suggestion fetch failed");
    const data = await response.json();
    renderKeywordSuggestions(data.results);
  } catch (error) {
    console.error("Keyword Suggestion Error:", error);
    DOM.keywordSuggestionsPanel.style.display = "none";
  }
}

// 4. RENDERING FUNCTIONS

//  Renders the list of movies to the grid
function renderMovies(movies, isNewQuery) {
  if (isNewQuery) {
    DOM.moviesGrid.textContent = "";
  }
  if (movies.length === 0 && isNewQuery) {
    const messageP = document.createElement("p");
    messageP.classList.add("message-status");
    messageP.textContent = "No movies found matching your criteria.";
    DOM.moviesGrid.appendChild(messageP);
    DOM.loadMoreBtn.style.display = "none";
    return;
  }
  movies.forEach((movie) => {
    //Create ALL elements for both views 
    const movieCard = document.createElement("div");
    const poster = document.createElement("img");
    const ratingCircle = document.createElement("div");
    const ratingText = document.createElement("span");
    const percentSign = document.createElement("span");
    const descriptionP = document.createElement("p");
    const infoDiv = document.createElement("div");
    const titleH3 = document.createElement("h3");
    const dateP = document.createElement("p");

    // Data setup
    const posterPath = movie.poster_path
      ? `${config.IMAGE_BASE_URL}${movie.poster_path}`
      : "https://via.placeholder.com/500x750?text=No+Image";
    const ratingPercent = Math.round(movie.vote_average * 10);
    const releaseDate = movie.release_date
      ? new Date(movie.release_date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "TBA";

    // Rating circle logic
    let ratingColor = "var(--accent-green)";
    let ratingTrackColor = "#204529";
    if (ratingPercent < 70) {
      ratingColor = "#d2d531";
      ratingTrackColor = "#423d0f";
    }
    if (ratingPercent < 40) {
      ratingColor = "#db2360";
      ratingTrackColor = "#571435";
    }

    // --- Build elements ---
    movieCard.classList.add("movie-card");
    poster.classList.add("poster");
    poster.src = posterPath;
    poster.alt = `${movie.title} Poster`;

    // Build Rating Circle (for desktop)
    ratingCircle.classList.add("rating-circle");
    ratingCircle.title = `Rating: ${movie.vote_average.toFixed(1)} / 10`;
    ratingCircle.style.background = `conic-gradient(${ratingColor} 0%, ${ratingColor} ${ratingPercent}%, ${ratingTrackColor} ${ratingPercent}%, ${ratingTrackColor} 100%)`;
    ratingText.classList.add("rating-text");
    ratingText.textContent = ratingPercent;
    percentSign.style.fontSize = "0.5em";
    percentSign.textContent = "%";
    ratingText.appendChild(percentSign);
    ratingCircle.appendChild(ratingText);

    // Build Description (for mobile)
    descriptionP.classList.add("movie-description");
    descriptionP.textContent = movie.overview;

    // Build common info
    infoDiv.classList.add("movie-info");
    titleH3.textContent = movie.title;
    dateP.classList.add("release-date");
    dateP.textContent = releaseDate;

    // Append ALL elements 
    infoDiv.appendChild(ratingCircle); // Hidden on mobile
    infoDiv.appendChild(titleH3);
    infoDiv.appendChild(dateP);
    infoDiv.appendChild(descriptionP); // Hidden on desktop

    movieCard.appendChild(poster);
    movieCard.appendChild(infoDiv);
    DOM.moviesGrid.appendChild(movieCard);
  });
}

//  Renders the genre tags in the filter panel
function renderGenreFilters(genres) {
  DOM.genreCheckboxesContainer.textContent = "";
  genres.forEach((genre) => {
    const tag = document.createElement("div");
    tag.classList.add("genre-tag");
    tag.dataset.id = genre.id;
    tag.textContent = genre.name;
    tag.addEventListener("click", () => {
      tag.classList.toggle("selected");
      enableSearch();
    });
    DOM.genreCheckboxesContainer.appendChild(tag);
  });
  DOM.searchButton.disabled = true;
  DOM.stickySearchBtn.disabled = true;
}

//  Renders the country list in the dropdown
function renderCountries(countries) {
  DOM.countrySelect.textContent = "";
  countries.forEach((country) => {
    const option = document.createElement("option");
    option.value = country.iso_3166_1;
    option.textContent = country.english_name;
    DOM.countrySelect.appendChild(option);
  });
  DOM.countrySelect.value = "AM"; 
  DOM.countrySelect.addEventListener("change", enableSearch);
}

//  Renders the language list in the custom dropdown
function renderLanguages(languages) {
  DOM.languageOptionsList.textContent = "";

  const noneLi = document.createElement("li");
  noneLi.classList.add("option", "selected");
  noneLi.setAttribute("role", "option");
  noneLi.dataset.value = "none";
  noneLi.textContent = "None Selected";
  noneLi.addEventListener("click", () => selectLanguage(noneLi));
  DOM.languageOptionsList.appendChild(noneLi);

  languages.forEach((lang) => {
    if (lang.iso_639_1) {
      const li = document.createElement("li");
      li.classList.add("option");
      li.setAttribute("role", "option");
      li.dataset.value = lang.iso_639_1;
      li.textContent = lang.english_name;
      li.addEventListener("click", () => selectLanguage(li));
      DOM.languageOptionsList.appendChild(li);
    }
  });
}

//  Renders the keyword suggestion dropdown
function renderKeywordSuggestions(suggestions) {
  DOM.keywordSuggestionsList.textContent = ""; 

  if (suggestions.length === 0) {
    DOM.keywordSuggestionsPanel.style.display = "none";
    return;
  }

  suggestions.forEach((suggestion) => {
    const li = document.createElement("li");
    li.classList.add("suggestion-item");
    li.textContent = suggestion.name;
    li.addEventListener("click", () => addKeywordTag(suggestion));
    DOM.keywordSuggestionsList.appendChild(li);
  });

  DOM.keywordSuggestionsPanel.style.display = "block";
}

//  Renders the selected keyword tags
function renderSelectedKeywordTags() {
  DOM.keywordTagsList.textContent = ""; 

  state.selectedKeywords.forEach((keyword) => {
    const tag = document.createElement("li");
    tag.classList.add("keyword-tag");

    const tagName = document.createElement("span");
    tagName.textContent = keyword.name;

    const removeIcon = document.createElement("i");
    removeIcon.classList.add("fas", "fa-times", "keyword-tag-remove");
    removeIcon.addEventListener("click", () => removeKeywordTag(keyword.id));

    tag.appendChild(tagName);
    tag.appendChild(removeIcon);
    DOM.keywordTagsList.appendChild(tag);
  });

  // Show/hide the "clear all" button
  DOM.clearAllKeywordsBtn.style.display =
    state.selectedKeywords.length > 0 ? "block" : "none";
}

//  Shows an error or status message

function showStatus(type, message) {
  if (type === "error") {
    DOM.errorMessage.textContent = message;
    DOM.errorMessage.style.display = "block";
  } else {
    DOM.errorMessage.textContent = "";
    DOM.errorMessage.style.display = "none";
  }
}

// 5. EVENT HANDLERS & HELPERS

//  Collects all filter data and triggers a new movie search
async function handleFilterSearch() {
  DOM.loadingIndicator.style.display = "block";

  const keywordIds = state.selectedKeywords.map((k) => k.id).join(",");
  state.currentSortBy = DOM.sortOptions.value;

  const selectedGenreNodes = DOM.genreCheckboxesContainer.querySelectorAll(
    ".genre-tag.selected"
  );
  const selectedGenres = Array.from(selectedGenreNodes).map(
    (tag) => tag.dataset.id
  );

  state.currentFilters = {
    "primary_release_date.gte": DOM.dateFromInput.value,
    "primary_release_date.lte": DOM.dateToInput.value,
    "vote_average.gte":
      DOM.scoreMinSlider.value > 0 ? DOM.scoreMinSlider.value : "",
    "vote_average.lte":
      DOM.scoreMaxSlider.value < 10 ? DOM.scoreMaxSlider.value : "",
    "vote_count.gte":
      DOM.votesSlider.value > 0 ? DOM.votesSlider.value : "",
    "with_runtime.gte":
      DOM.runtimeMinSlider.value > 0 ? DOM.runtimeMinSlider.value : "",
    "with_runtime.lte":
      DOM.runtimeMaxSlider.value < 360 ? DOM.runtimeMaxSlider.value : "",
    with_genres: selectedGenres.join(","),
  };

  if (keywordIds) {
    state.currentFilters["with_keywords"] = keywordIds;
  }

  if (state.selectedLanguage !== "none") {
    state.currentFilters["with_original_language"] = state.selectedLanguage;
  }

  if (!DOM.searchAllReleasesCheckbox.checked) {
    const checkedReleaseTypes = [];
    const releaseTypeCheckboxes = DOM.releaseTypesContainer.querySelectorAll(
      ".release-type-checkbox:checked"
    );
    releaseTypeCheckboxes.forEach((box) => checkedReleaseTypes.push(box.value));

    if (checkedReleaseTypes.length > 0) {
      state.currentFilters["with_release_type"] = checkedReleaseTypes.join("|");
    }
    if (!DOM.searchAllCountriesCheckbox.checked) {
      state.currentFilters["region"] = DOM.countrySelect.value;
    }
  }

  state.currentPage = 1;
  fetchMovies(true);

  DOM.searchButton.disabled = true;
  DOM.stickySearchBtn.disabled = true;
  DOM.stickySearchBtn.style.display = "none";
}

//  Increments page and fetches more movies

function handleLoadMore() {
  state.currentPage++;
  fetchMovies(false);
}

//  Enables the search buttons
function enableSearch() {
  DOM.searchButton.disabled = false;
  DOM.stickySearchBtn.disabled = false;

  const isRealButtonVisible =
    DOM.searchButton.getBoundingClientRect().top < window.innerHeight &&
    DOM.searchButton.getBoundingClientRect().bottom > 0;

  if (!isRealButtonVisible) {
    DOM.stickySearchBtn.style.display = "block";
  }
}

// Hides or shows the header based on scroll direction
function handleHeaderScroll() {
  const currentScrollY = window.scrollY;
  if (currentScrollY <= 0) {
    DOM.header.classList.remove("header--hidden");
  } else if (currentScrollY > state.lastScrollY) {
    DOM.header.classList.add("header--hidden");
  } else {
    DOM.header.classList.remove("header--hidden");
  }
  state.lastScrollY = currentScrollY;
}

//  Toggles the mobile navigation menu
function toggleMobileMenu(event) {
  event.preventDefault();
  const isMenuOpen = DOM.mobileMenuPanel.classList.toggle("open");
  DOM.body.classList.toggle("body--no-scroll", isMenuOpen);

  const icon = DOM.burgerMenuBtn.querySelector("i");
  if (isMenuOpen) {
    icon.classList.remove("fa-bars");
    icon.classList.add("fa-times");
  } else {
    icon.classList.remove("fa-times");
    icon.classList.add("fa-bars");
  }
}

// 6. COMPONENT: SLIDERS

function handleSingleSlider(event) {
  const slider = event.target;
  const wrapper = slider.closest(".slider-wrapper");
  const track = wrapper.querySelector(".slider-track");
  const label = document.getElementById("votes-min-label"); 

  updateSingleSlider(slider, track, label);
  enableSearch();
}

function updateSingleSlider(slider, track, label) {
  const min = slider.min;
  const max = slider.max;
  const val = slider.value;

  label.textContent = val;
  const percent = ((val - min) / (max - min)) * 100;
  track.style.left = "0%";
  track.style.right = 100 - percent + "%";
}

function handleDualSlider(event) {
  const slider = event.target;
  const wrapper = slider.closest(".slider-wrapper");
  const [minSlider, maxSlider] = wrapper.querySelectorAll(
    'input[type="range"]'
  );
  const track = wrapper.querySelector(".slider-track");

  let minLabel, maxLabel;
  if (wrapper.contains(DOM.scoreMinSlider)) {
    minLabel = DOM.scoreMinLabel;
    maxLabel = DOM.scoreMaxLabel;
  } else {
    minLabel = DOM.runtimeMinLabel;
    maxLabel = DOM.runtimeMaxLabel;
  }

  let minVal = parseFloat(minSlider.value);
  let maxVal = parseFloat(maxSlider.value);

  // Prevent sliders from crossing
  if (maxVal < minVal) {
    if (slider.id.includes("-max")) {
      minSlider.value = maxVal;
      minVal = maxVal;
    } else {
      maxSlider.value = minVal;
      maxVal = minVal;
    }
  }

  updateDualSlider(minSlider, maxSlider, track, minLabel, maxLabel);
  enableSearch();
}

function updateDualSlider(minSlider, maxSlider, track, minLabel, maxLabel) {
  const min = minSlider.min;
  const max = minSlider.max;
  const minVal = parseFloat(minSlider.value);
  const maxVal = parseFloat(maxSlider.value);

  minLabel.textContent = minVal;
  maxLabel.textContent = maxVal;

  const minPercent = ((minVal - min) / (max - min)) * 100;
  const maxPercent = ((maxVal - min) / (max - min)) * 100;

  track.style.left = minPercent + "%";
  track.style.right = 100 - maxPercent + "%";
}

// 7. COMPONENT: LANGUAGE DROPDOWN

function toggleLanguageDropdown(forceState) {
  const isExpanded =
    DOM.languageSelectButton.getAttribute("aria-expanded") === "true";
  const newState = forceState === undefined ? !isExpanded : forceState;

  if (newState) {
    DOM.languageSelectPanel.style.display = "block";
    DOM.languageSelectButton.setAttribute("aria-expanded", "true");
    DOM.languageSearchInput.value = "";
    filterLanguages();
    DOM.languageSearchInput.focus();
  } else {
    DOM.languageSelectPanel.style.display = "none";
    DOM.languageSelectButton.setAttribute("aria-expanded", "false");
  }
}

function filterLanguages() {
  const filter = DOM.languageSearchInput.value.toLowerCase();
  const options = DOM.languageOptionsList.querySelectorAll("li.option");

  options.forEach((option) => {
    const text = option.textContent.toLowerCase();
    option.classList.toggle("hidden", !text.includes(filter));
  });
}

function selectLanguage(liElement) {
  const value = liElement.dataset.value;
  const text = liElement.textContent;
  state.selectedLanguage = value;
  DOM.languageSelectValue.textContent = text;

  const currentSelected = DOM.languageOptionsList.querySelector("li.selected");
  if (currentSelected) {
    currentSelected.classList.remove("selected");
  }
  liElement.classList.add("selected");

  toggleLanguageDropdown(false);
  enableSearch();
}

// 8. COMPONENT: KEYWORD INPUT

function onKeywordInputChange() {
  clearTimeout(state.suggestionDebounceTimer);
  const query = DOM.keywordInput.value.trim();

  if (query.length === 0) {
    DOM.keywordSuggestionsPanel.style.display = "none";
    return;
  }

  state.suggestionDebounceTimer = setTimeout(() => {
    fetchKeywordSuggestions(query);
  }, 300);
}

function addKeywordTag(keyword) {
  if (state.selectedKeywords.find((k) => k.id === keyword.id)) {
    DOM.keywordInput.value = "";
    DOM.keywordSuggestionsPanel.style.display = "none";
    return;
  }

  state.selectedKeywords.push(keyword);
  renderSelectedKeywordTags();

  DOM.keywordInput.value = "";
  DOM.keywordSuggestionsPanel.style.display = "none";
  DOM.keywordInput.focus();
  enableSearch();
}

function removeKeywordTag(keywordId) {
  state.selectedKeywords = state.selectedKeywords.filter(
    (k) => k.id !== keywordId
  );
  renderSelectedKeywordTags();
  enableSearch();
}

function clearAllKeywords() {
  state.selectedKeywords = [];
  renderSelectedKeywordTags();
  enableSearch();
}

// 9. COMPONENT: RELEASE DATES

function handleReleaseOptionsToggle() {
  const isChecked = DOM.searchAllReleasesCheckbox.checked;
  DOM.advancedReleaseOptionsContainer.style.display = isChecked ? "none" : "block";
  if (!isChecked) {
    handleCountryOptionsToggle();
  }
  enableSearch();
}

function handleCountryOptionsToggle() {
  DOM.countrySelectContainer.style.display = DOM.searchAllCountriesCheckbox
    .checked
    ? "none"
    : "block";
  enableSearch();
}