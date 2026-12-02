// Saving of the game state on the server (US13): the evidence board and the
// current location. The server keeps both with the game of the player
const GameState = (() => {
  const SAVE_DELAY_MS = 500;
  let timer = null;
  let pending = null; // { gameUrl, gameId, body } waiting to be sent

  // true if the server saved it. A 409 means the case is closed: nothing to save
  async function send(gameUrl, gameId, body, keepalive = false) {
    try {
      const response = await fetch(`${gameUrl}/${gameId}/state`, {
        method: "PATCH",
        credentials: "include",
        keepalive,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  // The location is null when the player is on the map or on the board
  function saveLocation(gameUrl, gameId, placeId) {
    return send(gameUrl, gameId, { current_place_id: placeId });
  }

  // The board waits a moment, so a series of moves is sent only once
  function saveBoard(gameUrl, gameId, placement) {
    const boardState = {};
    Object.entries(placement).forEach(([key, section]) => {
    boardState[key.slice(key.indexOf(":") + 1)] = section;
  });
  pending = { gameUrl, gameId, body: { board_state: boardState } };
  clearTimeout(timer);
  timer = setTimeout(() => flush(), SAVE_DELAY_MS);
  }

  // Sends now what is waiting. Resolves when the server has answered
  function flush(keepalive = false) {
    clearTimeout(timer);
    if (!pending) return Promise.resolve(true);

    const { gameUrl, gameId, body } = pending;
    pending = null;
    return send(gameUrl, gameId, body, keepalive);
  }

  // When the player leaves the page, the board that is waiting is sent (AC47)
  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush(true);
  });

  return { saveLocation, saveBoard, flush };
})();