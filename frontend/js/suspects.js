const API_URL = "https://whodunnit404.onrender.com:3000/api";
const LOGIN_URL = "login.html";
const MENU_URL = "menu.html";
const MAP_URL = "map.html";

const GAME_URL = `${API_URL}/games`; // GET /games/:id
const PROFILE_URL = `${API_URL}/profile`;

const DEFAULT_ERROR_TITLE = "No pudimos cargar los sospechosos";
const DEFAULT_ERROR_TEXT = "El servidor no responde o la partida ya no está disponible.";
const NO_BIO_TEXT = "Aún no hay información sobre este sospechoso.";

const params = new URLSearchParams(window.location.search);
const gameId = params.get("game");

// Back to the map without opening the case file again (resume=1)
const mapUrl = `${MAP_URL}?${new URLSearchParams({ game: gameId || "", resume: "1" })}`;

const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const contentState = document.getElementById("content-state");
const grid = document.getElementById("suspects-grid");
const detailPortrait = document.getElementById("detail-portrait");
const detailName = document.getElementById("detail-name");
const detailBio = document.getElementById("detail-bio");

let suspects = []; // { id, name, bio, imageUrl }
let selectedId = null;

// Shows one state at a time: "loading", "error" or "content"
function showState(name) {
  loadingState.hidden = name !== "loading";
  errorState.hidden = name !== "error";
  contentState.hidden = name !== "content";
}

function showError(title = DEFAULT_ERROR_TITLE, text = DEFAULT_ERROR_TEXT) {
  document.getElementById("error-title").textContent = title;
  document.getElementById("error-text").textContent = text;
  showState("error");
}

// fetch with the session cookie. Sends the user to the login if it expired
async function request(url) {
  const response = await fetch(url, { credentials: "include" });

  if (response.status === 401) {
    window.location.href = LOGIN_URL;
    throw new Error("Session expired");
  }

  return response;
}

function createElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// The images are files of the frontend (frontend/assets/images).
// The API sends a path or a file name, and the page is in frontend/pages
function assetUrl(path) {
  if (!path || path === "/") return "";
  if (/^https?:\/\//.test(path)) return path;

  // Accepts "/assets/images/x.png", "images/x.png" and paths relative to the
  // backend like "../../../frontend/assets/images/x.png"
  const clean = path
    .replace(/^(\.{1,2}\/)+/, "")
    .replace(/^\/+/, "")
    .replace(/^frontend\//, "")
    .replace(/^assets\//, "")
    .replace(/^images\//, "");
  return `../assets/images/${clean}`;
}

// Resolves with the <img> only if it loads, so a broken image is never shown
function createImage(url, alt) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const image = new Image();
    image.alt = alt;
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function pad(number) {
  return String(number).padStart(2, "0");
}

// ---------- Data ----------
// Each zone of the game has its suspect. A suspect without id is skipped
function readGame(body) {
  const data = body.data || body;
  const zones = data.zones || [];

  const list = zones
    .map((zone) => zone.suspect || zone.character)
    .filter((suspect) => suspect && (suspect.id || suspect._id))
    .map((suspect) => ({
      id: String(suspect.id || suspect._id),
      name: suspect.name || suspect.suspect_name || "Sin nombre",
      bio: suspect.bio || "",
      imageUrl: assetUrl(suspect.imgUrl || suspect.imageUrl || suspect.img_url),
    }));

  return { caseTitle: data.title, suspects: list };
}

// ---------- Drawing ----------
function createCard(suspect) {
  const card = createElement("button", "suspect-card");
  card.type = "button";
  card.dataset.id = suspect.id;
  card.setAttribute("aria-pressed", "false");

  const thumb = createElement(
    "div",
    "suspect-thumb",
    suspect.name.charAt(0).toUpperCase(),
  );
  card.append(
    createElement("span", "suspect-selected", "Selección"),
    thumb,
    createElement("p", "suspect-name", suspect.name),
  );

  createImage(suspect.imageUrl, "").then((image) => {
    if (image) thumb.replaceChildren(image);
  });
  return card;
}

function select(id) {
  const suspect = suspects.find((candidate) => candidate.id === id);
  if (!suspect) return;
  selectedId = id;

  grid.querySelectorAll(".suspect-card").forEach((card) => {
    const active = card.dataset.id === id;
    card.classList.toggle("is-selected", active);
    card.setAttribute("aria-pressed", String(active));
  });

  detailName.textContent = suspect.name;
  detailBio.textContent = suspect.bio || NO_BIO_TEXT;
  detailPortrait.replaceChildren(
    createElement("span", "", suspect.name.charAt(0).toUpperCase()),
  );
  createImage(suspect.imageUrl, suspect.name).then((image) => {
    // The player may have chosen another suspect while the image loaded
    if (image && selectedId === id) detailPortrait.replaceChildren(image);
  });
}

function render(game) {
  suspects = game.suspects;
  document.getElementById("suspects-tag").textContent = game.caseTitle || "";
  document.getElementById("suspects-count").textContent =
    `${pad(suspects.length)} / ${pad(suspects.length)}`;

  grid.replaceChildren(...suspects.map(createCard));
  document.getElementById("suspects-empty").hidden = suspects.length > 0;
  document.querySelector(".suspect-detail").hidden = suspects.length === 0;

  if (suspects.length > 0) select(suspects[0].id);
}

async function loadUsername() {
  try {
    const response = await fetch(PROFILE_URL, { credentials: "include" });
    if (!response.ok) return;
    const body = await response.json();
    const data = body.data || body;
    document.getElementById("user-chip").textContent = data.username || "";
  } catch (error) {
    // The screen still works without the name in the navbar
  }
}

async function loadSuspects() {
  showState("loading");

  try {
    const response = await request(`${GAME_URL}/${gameId}`);

    if (response.status === 403) {
      showError("Sin acceso", "Esta partida pertenece a otro usuario.");
      return;
    }
    if (!response.ok) throw new Error("Game request failed");

    render(readGame(await response.json()));
    showState("content");

    // Floating case file button on this screen too (AC25)
    CaseFile.init({
      gameUrl: GAME_URL,
      gameId,
      loginUrl: LOGIN_URL,
      autoOpen: false,
    });
  } catch (error) {
    showError();
  }
}

grid.addEventListener("click", (event) => {
  const card = event.target.closest(".suspect-card");
  if (card) select(card.dataset.id);
});

document.getElementById("back-link").href = mapUrl;
document.getElementById("retry-btn").addEventListener("click", loadSuspects);

if (gameId) {
  loadUsername();
  loadSuspects();
} else {
  window.location.href = MENU_URL;
}