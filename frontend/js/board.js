const API_URL = "https://whodunnit404.onrender.com:3000/api";
const LOGIN_URL = "login.html";
const MENU_URL = "menu.html";
const MAP_URL = "map.html";

const GAME_URL = `${API_URL}/games`; // GET /games/:id
const PROFILE_URL = `${API_URL}/profile`;

// PENDING: the route of the weapons is not confirmed by the backend yet.
// Only this function and readWeapons() change when it is
function weaponsUrl() {
  return `${GAME_URL}/${gameId}/weapons`;
}

const DEFAULT_ERROR_TITLE = "No pudimos cargar el tablero";
const DEFAULT_ERROR_TEXT =
  "El servidor no responde o la partida ya no está disponible.";

const TYPE_LABELS = { suspect: "Sospechoso", weapon: "Arma", place: "Lugar" };
const SLOT_TYPES = ["suspect", "weapon", "place"]; // one slot per category
const EMPTY_SLOT = {
  suspect: "Asigna un sospechoso",
  weapon: "Asigna un arma",
  place: "Asigna un lugar",
};

const params = new URLSearchParams(window.location.search);
const gameId = params.get("game");

// Back to the map without opening the case file again (resume=1)
const mapUrl = `${MAP_URL}?${new URLSearchParams({ game: gameId || "", resume: "1" })}`;

const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const contentState = document.getElementById("content-state");

// The board. board-move.js (US11) reads and changes `placement`
const Board = {
  items: [], // { key, type: "suspect" | "weapon" | "place", name, imageUrl }
  placement: {}, // key -> "investigation" | "discarded" | "accusation"
  serverPlacement: null, // saved board that the server sends (US13)
  status: "IN_PROGRESS", // of the game: IN_PROGRESS, SOLVED, FAILED
  locked: false, // true when the game is over (US12): no more moves or accusations
  // AC35: everything starts in the Under Investigation section
  sectionOf(key) {
    return this.placement[key] || "investigation";
  },
  render,
};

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

// ---------- Data ----------
// Suspects and places come from the game: each zone has its assigned character
function readGameItems(body) {
  const data = body.data || body;
  const zones = data.zones || [];

  // The server calls it "suspect". A suspect without id is skipped:
  // two cards with the same key would move together
  const suspects = zones
    .map((zone) => zone.suspect || zone.character)
    .filter((suspect) => suspect && (suspect.id || suspect._id))
    .map((suspect) => ({
      key: `suspect:${suspect.id || suspect._id}`,
      type: "suspect",
      name: suspect.name || suspect.suspect_name,
      imageUrl: assetUrl(suspect.imgUrl || suspect.imageUrl || suspect.img_url),
    }));

  const places = zones
    .filter((zone) => zone.id || zone._id)
    .map((zone) => ({
      key: `place:${zone.id || zone._id}`,
      type: "place",
      name: zone.name,
      imageUrl: assetUrl(zone.imageUrl),
    }));

  // The weapons may come inside the game. If not, they are requested apart
  const weapons = readWeapons(data.weapons || []);

  return { caseTitle: data.title, status: data.status, boardState: data.boardState, suspects, places, weapons };
}

function readWeapons(body) {
  const data = body.data || body;
  const list = Array.isArray(data) ? data : data.weapons || [];

  return list.map((weapon) => ({
    key: `weapon:${weapon.id || weapon._id}`,
    type: "weapon",
    name: weapon.name || weapon.weapon_name,
    imageUrl: assetUrl(
      weapon.imgUrl || weapon.imageUrl || weapon.image_url || weapon.img_url,
    ),
  }));
}

// If the weapons are not available the board still works without them
async function loadWeapons() {
  try {
    const response = await request(weaponsUrl());
    if (!response.ok) throw new Error(`Status ${response.status}`);
    return readWeapons(await response.json());
  } catch (error) {
    console.warn("Weapons are not available yet:", error.message);
    return [];
  }
}

// ---------- Drawing ----------
function createCard(item) {
  const card = createElement("div", "card");
  card.dataset.key = item.key;
  card.dataset.type = item.type;
  card.tabIndex = 0;

  const name = item.name || "Sin nombre";
  const thumb = createElement("div", "card-thumb", name.charAt(0).toUpperCase());

  const body = createElement("div", "card-body");
  body.append(
    createElement("span", "card-tag", TYPE_LABELS[item.type]),
    createElement("p", "card-name", name),
  );

  card.append(thumb, body);
  createImage(item.imageUrl, "").then((image) => {
    if (image) thumb.replaceChildren(image);
  });
  return card;
}

function createRemoveButton(item) {
  const button = createElement("button", "slot-remove", "✕");
  button.type = "button";
  button.dataset.action = "remove";
  button.dataset.key = item.key;
  button.setAttribute("aria-label", "Quitar de la acusación");
  return button;
}

function setCount(section, text) {
  document.querySelector(`[data-count="${section}"]`).textContent = text;
}

function countText(total) {
  return `${total} ${total === 1 ? "elemento" : "elementos"}`;
}

function render() {
  document.getElementById("board").classList.toggle("is-locked", Board.locked);
  const lists = { investigation: [], discarded: [] };
  const accusation = {}; // type -> item. The accusation takes one per category

  Board.items.forEach((item) => {
    const section = Board.sectionOf(item.key);
    if (section === "accusation" && !accusation[item.type]) {
      accusation[item.type] = item;
    } else {
      lists[section === "discarded" ? "discarded" : "investigation"].push(item);
    }
  });

  Object.keys(lists).forEach((section) => {
    document
      .querySelector(`[data-list="${section}"]`)
      .replaceChildren(...lists[section].map(createCard));
    setCount(section, countText(lists[section].length));
  });

  SLOT_TYPES.forEach((type) => {
    const item = accusation[type];
    const body = document.querySelector(`[data-slot-body="${type}"]`);
    body.replaceChildren(
      ...(item
        ? [createCard(item), createRemoveButton(item)]
        : [createElement("p", "slot-empty", EMPTY_SLOT[type])]),
    );
  });
  setCount("accusation", `${Object.keys(accusation).length}/3 completo`);

  document.dispatchEvent(new Event("board:rendered"));
}

async function loadUsername() {
  try {
    const response = await fetch(PROFILE_URL, { credentials: "include" });
    if (!response.ok) return;
    const body = await response.json();
    const data = body.data || body;
    document.getElementById("user-chip").textContent = data.username || "";
  } catch (error) {
    // The board still works without the name in the navbar
  }
}

async function loadBoard() {
  showState("loading");

  try {
    const response = await request(`${GAME_URL}/${gameId}`);

    if (response.status === 403) {
      showError("Sin acceso", "Esta partida pertenece a otro usuario.");
      return;
    }
    if (!response.ok) throw new Error("Game request failed");

    const game = readGameItems(await response.json());
    const weapons = game.weapons.length > 0 ? game.weapons : await loadWeapons();

    Board.items = [...game.suspects, ...weapons, ...game.places];
    Board.placement = {};
    Board.status = game.status || "IN_PROGRESS";
    Board.locked = Board.status !== "IN_PROGRESS";
    const saved = game.boardState || {};
    const restored = {}; Board.items.forEach((item) => {
      const id = item.key.slice(item.key.indexOf(":") + 1);
      if (saved[id]) restored[item.key] = saved[id];
    });
    Board.serverPlacement = Object.keys(restored).length > 0 ? restored : null;
    document.getElementById("board-tag").textContent = game.caseTitle || "";

    // Lets board-move.js restore a saved board before the first drawing
    document.dispatchEvent(new Event("board:ready"));
    Board.render();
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

document.getElementById("back-link").href = mapUrl;
document.getElementById("retry-btn").addEventListener("click", loadBoard);

if (gameId) {
  loadUsername();
  loadBoard();
} else {
  window.location.href = MENU_URL;
}