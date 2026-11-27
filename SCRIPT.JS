/* =====================================================
   CINÉVERSE - COMPLETE MOVIE DISCOVERY WEBSITE
   TMDB API + CINEMATIC INTRO + YOUTUBE TRAILERS
   + MOVIE DETAILS + WATCHLIST
===================================================== */


/* =====================================================
   1. TMDB API CONFIGURATION
===================================================== */

const API_KEY = "1e04c1621093a38de1e8c32343294e59";

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";


/* =====================================================
   2. HTML ELEMENTS
===================================================== */

const movieGrid = document.getElementById("movieGrid");
const topGrid = document.getElementById("topGrid");
const watchlistGrid = document.getElementById("watchlistGrid");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const movieModal = document.getElementById("movieModal");
const modalPoster = document.getElementById("modalPoster");
const modalTitle = document.getElementById("modalTitle");
const modalRating = document.getElementById("modalRating");
const modalOverview = document.getElementById("modalOverview");
const closeModal = document.getElementById("closeModal");

const heroWatchlist = document.getElementById("hero-watchlist");


/* =====================================================
   3. GLOBAL VARIABLES
===================================================== */

let currentMovies = [];

const movieCache = new Map();

let watchlist = [];

try {
    const saved = JSON.parse(
        localStorage.getItem("cineverseWatchlist") || "[]"
    );

    watchlist = Array.isArray(saved) ? saved : [];

} catch (error) {
    watchlist = [];
}


/* =====================================================
   4. HTML ESCAPE FUNCTION
===================================================== */

function escapeHTML(value = "") {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

}


/* =====================================================
   5. TMDB API FUNCTION
===================================================== */

async function getMovies(endpoint, params = {}) {

    const url = new URL(BASE_URL + endpoint);

    url.search = new URLSearchParams({
        api_key: API_KEY,
        language: "en-US",
        ...params
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("TMDB API Error: " + response.status);
    }

    return await response.json();

}


/* =====================================================
   6. DISPLAY MOVIE CARDS
===================================================== */

function displayMovies(movies, container) {

    if (!container) return;

    if (!movies || movies.length === 0) {

        container.innerHTML = "<p>No movies found.</p>";
        return;

    }

    movies.forEach(movie => {
        movieCache.set(Number(movie.id), movie);
    });

    container.innerHTML = movies.map(movie => {

        const poster = movie.poster_path
            ? IMAGE_URL + movie.poster_path
            : "";

        const title = escapeHTML(movie.title || "Untitled");

        const rating = Number(
            movie.vote_average || 0
        ).toFixed(1);

        const year = movie.release_date
            ? movie.release_date.substring(0, 4)
            : "N/A";

        const saved = watchlist.some(
            item => Number(item.id) === Number(movie.id)
        );

        return `
            <div class="movie-card"
                 data-movie-id="${Number(movie.id)}">

                <img
                    src="${poster}"
                    alt="${title}"
                    loading="lazy"
                >

                <div class="movie-info">

                    <h3>${title}</h3>

                    <p>⭐ ${rating} | ${year}</p>

                    <button
                        class="watchlist-btn"
                        data-watchlist-id="${Number(movie.id)}"
                        type="button">

                        ${saved ? "♥ Saved" : "♡ Watchlist"}

                    </button>

                </div>

            </div>
        `;

    }).join("");

}


/* =====================================================
   7. FETCH TRENDING BOLLYWOOD MOVIES
===================================================== */

async function fetchMovies() {

    if (!movieGrid) return;

    movieGrid.innerHTML = "<p>Loading movies...</p>";

    try {

        const data = await getMovies("/discover/movie", {

            with_original_language: "hi",
            region: "IN",
            sort_by: "popularity.desc",
            page: 1

        });

        currentMovies = data.results || [];

        displayMovies(currentMovies, movieGrid);

    } catch (error) {

        console.error(error);

        movieGrid.innerHTML =
            "<p>Unable to load movies. Please try again.</p>";

    }

}


/* =====================================================
   8. FETCH TOP-RATED MOVIES
===================================================== */

async function fetchTopRated() {

    if (!topGrid) return;

    topGrid.innerHTML = "<p>Loading top-rated movies...</p>";

    try {

        const data = await getMovies("/discover/movie", {

            with_original_language: "hi",
            region: "IN",
            sort_by: "vote_average.desc",
            "vote_count.gte": 100,
            page: 1

        });

        displayMovies(data.results || [], topGrid);

    } catch (error) {

        console.error(error);

        topGrid.innerHTML =
            "<p>Unable to load top-rated movies.</p>";

    }

}


/* =====================================================
   9. GENRE FILTERS
===================================================== */

document.querySelectorAll(".filter").forEach(button => {

    button.addEventListener("click", async () => {

        document.querySelectorAll(".filter").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        const genre = button.dataset.genre;

        movieGrid.innerHTML = "<p>Loading movies...</p>";

        try {

            const params = {

                with_original_language: "hi",
                region: "IN",
                sort_by: "popularity.desc",
                page: 1

            };

            if (genre !== "all") {
                params.with_genres = genre;
            }

            const data = await getMovies(
                "/discover/movie",
                params
            );

            currentMovies = data.results || [];

            displayMovies(currentMovies, movieGrid);

        } catch (error) {

            console.error(error);

            movieGrid.innerHTML =
                "<p>Unable to load this genre.</p>";

        }

    });

});


/* =====================================================
   10. SEARCH MOVIES
===================================================== */

async function searchMovies() {

    const query = searchInput.value.trim();

    if (!query) {
        fetchMovies();
        return;
    }

    movieGrid.innerHTML = "<p>Searching movies...</p>";

    try {

        const data = await getMovies("/search/movie", {

            query: query,
            region: "IN",
            page: 1

        });

        const hindiMovies = (data.results || []).filter(
            movie => movie.original_language === "hi"
        );

        currentMovies = hindiMovies;

        displayMovies(hindiMovies, movieGrid);

    } catch (error) {

        console.error(error);

        movieGrid.innerHTML =
            "<p>Search failed. Please try again.</p>";

    }

}

searchBtn.addEventListener("click", searchMovies);

searchInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchMovies();
    }

});


/* =====================================================
   11. MOVIE DETAILS MODAL + YOUTUBE TRAILER
===================================================== */

async function openMovieDetails(movieId) {

    movieModal.classList.add("show");

    modalTitle.textContent = "Loading movie details...";

    modalRating.textContent = "";

    modalOverview.textContent = "";

    modalPoster.src = "";

    // Remove previous trailer button
    document.getElementById("trailerButton")?.remove();

    try {

        // Fetch movie details and trailer videos together
        const [movie, videoData] = await Promise.all([

            getMovies(`/movie/${movieId}`),

            getMovies(`/movie/${movieId}/videos`)

        ]);

        // Movie poster
        modalPoster.src = movie.poster_path
            ? IMAGE_URL + movie.poster_path
            : "";

        // Movie title
        modalTitle.textContent = movie.title || "Untitled";

        // Rating and release date
        modalRating.textContent =
            `⭐ ${Number(movie.vote_average || 0).toFixed(1)} / 10
            | ${movie.release_date || "N/A"}`;

        // Movie description
        modalOverview.textContent =
            movie.overview || "No description available.";

        // Find official YouTube trailer first
        const trailer = (videoData.results || []).find(video =>
            video.site === "YouTube" &&
            video.type === "Trailer" &&
            video.official
        ) || (videoData.results || []).find(video =>
            video.site === "YouTube" &&
            video.type === "Trailer"
        );

        // Create trailer button
        const trailerButton = document.createElement("button");

        trailerButton.id = "trailerButton";

        trailerButton.className = "play-trailer";

        if (trailer) {

            trailerButton.textContent = "▶ Watch Official Trailer";

            trailerButton.addEventListener("click", () => {

                const youtubeURL =
                    "https://www.youtube.com/watch?v=" +
                    encodeURIComponent(trailer.key);

                window.open(
                    youtubeURL,
                    "_blank",
                    "noopener,noreferrer"
                );

            });

        } else {

            trailerButton.textContent = "Trailer Not Available";

            trailerButton.disabled = true;

        }

        document.querySelector(".modal-info")
            .appendChild(trailerButton);

    } catch (error) {

        console.error(error);

        modalTitle.textContent =
            "Unable to load movie details.";

    }

}


/* =====================================================
   12. CLOSE MOVIE MODAL
===================================================== */

closeModal.addEventListener("click", () => {

    movieModal.classList.remove("show");

});

movieModal.addEventListener("click", event => {

    if (event.target === movieModal) {

        movieModal.classList.remove("show");

    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        movieModal.classList.remove("show");

    }

});


/* =====================================================
   13. WATCHLIST STORAGE
===================================================== */

function saveWatchlist() {

    localStorage.setItem(
        "cineverseWatchlist",
        JSON.stringify(watchlist)
    );

}


/* =====================================================
   14. ADD / REMOVE MOVIE FROM WATCHLIST
===================================================== */

function toggleWatchlist(movieId) {

    const movie = movieCache.get(Number(movieId));

    if (!movie) return;

    const alreadySaved = watchlist.some(
        item => Number(item.id) === Number(movieId)
    );

    if (alreadySaved) {

        watchlist = watchlist.filter(
            item => Number(item.id) !== Number(movieId)
        );

    } else {

        watchlist.push(movie);

    }

    saveWatchlist();

    renderWatchlist();

    displayMovies(currentMovies, movieGrid);

    fetchTopRated();

}


/* =====================================================
   15. RENDER WATCHLIST
===================================================== */

function renderWatchlist() {

    if (!watchlistGrid) return;

    displayMovies(watchlist, watchlistGrid);

}


/* =====================================================
   16. WATCHLIST BUTTON CLICK
===================================================== */

document.addEventListener("click", event => {

    const button = event.target.closest("[data-watchlist-id]");

    if (!button) return;

    event.stopPropagation();

    const movieId = Number(button.dataset.watchlistId);

    toggleWatchlist(movieId);

});


/* =====================================================
   17. HERO WATCHLIST BUTTON
===================================================== */

if (heroWatchlist) {

    heroWatchlist.addEventListener("click", () => {

        if (currentMovies.length === 0) return;

        toggleWatchlist(currentMovies[0].id);

    });

}


/* =====================================================
   18. MOVIE CARD CLICK
===================================================== */

document.addEventListener("click", event => {

    const card = event.target.closest(".movie-card");

    if (!card) return;

    // Don't open movie details when Watchlist is clicked
    if (event.target.closest("[data-watchlist-id]")) return;

    const movieId = Number(card.dataset.movieId);

    if (movieId) {
        openMovieDetails(movieId);
    }

});


/* =====================================================
   19. CINÉVERSE CINEMATIC INTRO
===================================================== */

function createCineVerseIntro() {

    if (document.getElementById("cinemaIntro")) return;

    const intro = document.createElement("div");

    intro.id = "cinemaIntro";

    intro.innerHTML = `

        <div class="intro-content">

            <h1 class="intro-title">
                CINÉVERSE
            </h1>

            <div class="intro-line"></div>

            <p class="intro-subtitle">
                YOUR UNIVERSE OF INDIAN CINEMA
            </p>

        </div>

    `;

    document.body.appendChild(intro);

    setTimeout(() => {
        playCinematicSound();
    }, 500);

    setTimeout(() => {

        intro.classList.add("intro-exit");

        setTimeout(() => {
            intro.remove();
        }, 1100);

    }, 3800);

}


/* =====================================================
   20. CINEMATIC SOUND EFFECT
===================================================== */

let audioContext = null;

let soundPlayed = false;


function playCinematicSound() {

    if (soundPlayed) return;

    try {

        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state !== "running") return;

        soundPlayed = true;

        const now = audioContext.currentTime;


        // MAIN LOW CINEMATIC SOUND

        const oscillator = audioContext.createOscillator();

        const gain = audioContext.createGain();

        oscillator.type = "sawtooth";

        oscillator.frequency.setValueAtTime(110, now);

        oscillator.frequency.exponentialRampToValueAtTime(
            55,
            now + 2.2
        );

        gain.gain.setValueAtTime(0.0001, now);

        gain.gain.exponentialRampToValueAtTime(
            0.12,
            now + 0.25
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + 2.5
        );

        oscillator.connect(gain);

        gain.connect(audioContext.destination);

        oscillator.start(now);

        oscillator.stop(now + 2.6);


        // HIGH CINEMATIC SHIMMER

        const shimmer = audioContext.createOscillator();

        const shimmerGain = audioContext.createGain();

        shimmer.type = "sine";

        shimmer.frequency.setValueAtTime(880, now);

        shimmer.frequency.exponentialRampToValueAtTime(
            440,
            now + 1.8
        );

        shimmerGain.gain.setValueAtTime(0.0001, now);

        shimmerGain.gain.linearRampToValueAtTime(
            0.035,
            now + 0.3
        );

        shimmerGain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + 2
        );

        shimmer.connect(shimmerGain);

        shimmerGain.connect(audioContext.destination);

        shimmer.start(now);

        shimmer.stop(now + 2.1);

    } catch (error) {

        console.warn("Cinematic sound error:", error);

    }

}


/* =====================================================
   21. HANDLE BROWSER SOUND RESTRICTIONS
===================================================== */

function unlockSound() {

    if (!audioContext) {

        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = new AudioContextClass();

    }

    if (audioContext.state === "suspended") {

        audioContext.resume().then(() => {

            if (!soundPlayed) {
                playCinematicSound();
            }

        }).catch(error => {
            console.warn("Audio could not start:", error);
        });

    } else if (!soundPlayed) {

        playCinematicSound();

    }

}

["click", "touchstart", "keydown"].forEach(eventName => {

    document.addEventListener(
        eventName,
        unlockSound,
        { once: true }
    );

});


/* =====================================================
   22. START CINÉVERSE
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    createCineVerseIntro();

    fetchMovies();

    fetchTopRated();

    renderWatchlist();

});