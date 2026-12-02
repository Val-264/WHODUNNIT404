/*Final accusation (US12): the "Resolver caso" button, its confirmation, the
verdict and the locked board. Needs board.js and board-move.js (it uses
their globals: Board, gameId, GAME_URL, SLOT_TYPES, createElement...) */
(() => {
  const ROLE_LABELS = { suspect: "Culpable", weapon: "Arma", place: "Lugar" };
  const verdictKey = `whodunnit404:verdict:${gameId}`;

  const solveBtn = document.getElementById("solve-btn");
  const solveHint = document.getElementById("solve-hint");
  const closedBanner = document.getElementById("case-closed");
  const closedTitle = document.getElementById("case-closed-title");
  const verdictBtn = document.getElementById("verdict-btn");
  const confirmOverlay = document.getElementById("confirm-overlay");
  const confirmCards = document.getElementById("confirm-cards");
  const confirmError = document.getElementById("confirm-error");
  const confirmCancel = document.getElementById("confirm-cancel");
  const confirmSubmit = document.getElementById("confirm-submit");
  const resultOverlay = document.getElementById("result-overlay");
  const resultPanel = document.getElementById("result-panel");
  const resultColumns = document.getElementById("result-columns");

  let verdict = null; // { status, solution } sent by the server
  let busy = false;

  // ---------- The accusation on the board ----------
  function idOf(item) {
    return item.key.slice(item.key.indexOf(":") + 1);
  }

  // One card per category, as the board allows (AC37)
  function accusedItems() {
    const accused = {};
    Board.items.forEach((item) => {
      if (Board.sectionOf(item.key) === "accusation" && !accused[item.type]) {
        accused[item.type] = item;
      }
    });
    return accused;
  }

  function isComplete(accused) {
    return SLOT_TYPES.every((type) => accused[type]);
  }

  function fromItem(item) {
    return {
      id: idOf(item),
      name: item.name,
      imageUrl: item.imageUrl, // board.js already resolved it
    };
  }

  // Suspects and weapons send imgUrl, the place sends imageUrl
  function fromSolution(entity) {
    if (!entity) return null;
    return {
      id: String(entity.id || entity._id || ""),
      name: entity.name,
      imageUrl: assetUrl(entity.imgUrl || entity.imageUrl || entity.img_url),
    };
  }

  // ---------- Button (AC38) and closed case (AC40) ----------
  function canShowResult() {
    if (!isComplete(accusedItems())) return false;
    if (Board.status === "SOLVED") return true;
    return Board.status === "FAILED" && Boolean(verdict && verdict.solution);
  }

  function closedText() {
    if (Board.status === "SOLVED") return "Caso cerrado // Resuelto";
    if (Board.status === "FAILED") return "Caso cerrado // Fallido";
    return "Caso cerrado";
  }

  function refresh() {
    const accused = accusedItems();
    const missing = SLOT_TYPES.filter((type) => !accused[type]).length;

    if (Board.locked) {
      solveBtn.disabled = true;
      solveBtn.textContent = "Caso cerrado";
      solveHint.textContent = "Registro inmutable";
    } else {
      solveBtn.disabled = missing > 0;
      solveBtn.textContent = "Resolver caso";
      solveHint.textContent =
        missing > 0
          ? `Completa las tres ranuras para resolver el caso. Faltan ${missing} ${missing === 1 ? "evidencia" : "evidencias"}.`
          : "Acusación lista. Revísala antes de enviarla.";
    }

    closedBanner.hidden = !Board.locked;
    closedTitle.textContent = closedText();
    verdictBtn.hidden = !(Board.locked && canShowResult());
  }

  // ---------- Pieces of the windows ----------
  function openOverlay(overlay, focusTarget) {
    overlay.hidden = false;
    focusTarget.focus();
  }

  function closeOverlay(overlay) {
    overlay.hidden = true;
  }

  function createThumb(entity) {
    const letter = (entity.name || "?").charAt(0).toUpperCase();
    const thumb = createElement("div", "verdict-thumb", letter);
    createImage(entity.imageUrl, "").then((image) => {
      if (image) thumb.replaceChildren(image);
    });
    return thumb;
  }

  function createName(entity) {
    return createElement("p", "verdict-name", entity.name || "Sin nombre");
  }

  function fillConfirm() {
    const accused = accusedItems();
    confirmError.hidden = true;
    confirmCards.replaceChildren(
      ...SLOT_TYPES.map((type) => {
        const entity = fromItem(accused[type]);
        const card = createElement("div", "verdict-card");
        card.append(
          createElement("span", "verdict-role", ROLE_LABELS[type]),
          createThumb(entity),
          createName(entity),
        );
        return card;
      }),
    );
  }

  function createRow(type, entity, mark) {
    const row = createElement("div", "verdict-row");
    const text = createElement("div", "verdict-row-text");
    text.append(createElement("small", "", ROLE_LABELS[type]), createName(entity));
    row.append(createThumb(entity), text);
    if (mark) {
      row.append(
        createElement("span", `verdict-mark is-${mark}`, mark === "ok" ? "✓" : "✕"),
      );
    }
    return row;
  }

  function createColumn(title, countText, rows, className) {
    const column = createElement("div", `verdict-column ${className}`);
    const head = createElement("div", "verdict-column-head");
    head.append(
      createElement("h3", "", title),
      createElement("span", "verdict-count", countText),
    );
    column.append(head, ...rows);
    return column;
  }

  // ---------- Result (AC39) ----------
  function showResult() {
    const accused = accusedItems();
    const solved = Board.status === "SOLVED";

    resultPanel.classList.toggle("is-solved", solved);
    resultPanel.classList.toggle("is-failed", !solved);
    document.getElementById("result-tag").textContent = solved
      ? "Dictamen forense"
      : "Discrepancia forense";
    document.getElementById("result-title").textContent = solved
      ? "Dictamen forense confirmado"
      : "Acusación desestimada";
    document.getElementById("result-text").textContent = solved
      ? "Tu acusación coincide con la solución."
      : "Tu acusación no coincide con la solución.";
    document.getElementById("result-stamp").textContent = solved
      ? "Caso resuelto"
      : "Caso fallido";

    if (solved) {
      resultColumns.className = "verdict-columns";
      resultColumns.replaceChildren(
        createColumn(
          "Tu acusación",
          "3/3 correctos",
          SLOT_TYPES.map((type) => createRow(type, fromItem(accused[type]), "ok")),
          "",
        ),
      );
    } else {
      // The server sends the solution only when the accusation fails (AC43)
      const solution = (verdict && verdict.solution) || {};
      let wrong = 0;

      const mine = SLOT_TYPES.map((type) => {
        const entity = fromItem(accused[type]);
        const real = fromSolution(solution[type]);
        const correct = Boolean(real) && real.id === entity.id;
        if (!correct) wrong += 1;
        return createRow(type, entity, correct ? "ok" : "bad");
      });

      const real = SLOT_TYPES.map((type) => {
        const entity = fromSolution(solution[type]);
        return entity
          ? createRow(type, entity, null)
          : createRow(type, { name: "No disponible" }, null);
      });

      resultColumns.className = "verdict-columns is-two";
      resultColumns.replaceChildren(
        createColumn("Tu acusación", `${wrong}/3 incorrectos`, mine, ""),
        createColumn("La solución", "Verdad forense", real, "is-solution"),
      );
    }

    openOverlay(resultOverlay, document.getElementById("result-board"));
  }

  // ---------- Saved verdict (the server sends the solution only once) ----------
  function loadVerdict() {
    try {
      const saved = JSON.parse(localStorage.getItem(verdictKey));
      if (saved && typeof saved === "object") verdict = saved;
    } catch (error) {
      verdict = null;
    }
  }

  function saveVerdict() {
    try {
      localStorage.setItem(verdictKey, JSON.stringify(verdict));
    } catch (error) {
      // The result is shown anyway. It only cannot be shown again after a reload
    }
  }

  // ---------- Sending the accusation ----------
  function setBusy(value) {
    busy = value;
    confirmCancel.disabled = value;
    confirmSubmit.disabled = value;
    confirmSubmit.textContent = value ? "Enviando..." : "Resolver caso";
  }

  function showConfirmError(text) {
    confirmError.textContent = text;
    confirmError.hidden = false;
  }

  function closeCase(status) {
    Board.status = status;
    Board.locked = true;
    closeOverlay(confirmOverlay);
    Board.render(); // draws the locked board and refreshes the button
  }

  async function submit() {
    const accused = accusedItems();
    if (busy || Board.locked || !isComplete(accused)) return;

    setBusy(true);
    confirmError.hidden = true;

    try {
      await GameState.flush(); // saves the last moves before closing the case
      const response = await fetch(`${GAME_URL}/${gameId}/accuse`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          suspect_id: idOf(accused.suspect),
          weapon_id: idOf(accused.weapon),
          place_id: idOf(accused.place),
        }),
      });

      if (response.status === 401) {
        window.location.href = LOGIN_URL;
        return;
      }

      // The case was already closed (for example in another tab)
      if (response.status === 409) {
        closeCase("CLOSED");
        return;
      }

      if (response.status === 403) {
        showConfirmError("Esta partida pertenece a otro usuario.");
        return;
      }

      if (!response.ok) {
        showConfirmError(
          "No pudimos enviar la acusación. Recarga la página e inténtalo de nuevo.",
        );
        return;
      }

      const body = await response.json();
      // The backend answers with "data" (a typo made it "date" for a while)
      const data = body.data || body.date || body;
      if (data.status !== "SOLVED" && data.status !== "FAILED") {
        showConfirmError("La respuesta del servidor no es válida.");
        return;
      }

      verdict = { status: data.status, solution: data.solution || null };
      saveVerdict();
      closeCase(data.status);
      showResult();
    } catch (error) {
      showConfirmError("No pudimos conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  // ---------- Events ----------
  solveBtn.addEventListener("click", () => {
    if (Board.locked || solveBtn.disabled) return;
    fillConfirm();
    openOverlay(confirmOverlay, confirmSubmit);
  });

  confirmCancel.addEventListener("click", () => closeOverlay(confirmOverlay));
  confirmSubmit.addEventListener("click", submit);
  verdictBtn.addEventListener("click", showResult);
  document
    .getElementById("result-board")
    .addEventListener("click", () => closeOverlay(resultOverlay));

  // A click outside of a window closes it, unless an accusation is being sent
  confirmOverlay.addEventListener("click", (event) => {
    if (event.target === confirmOverlay && !busy) closeOverlay(confirmOverlay);
  });
  resultOverlay.addEventListener("click", (event) => {
    if (event.target === resultOverlay) closeOverlay(resultOverlay);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!resultOverlay.hidden) closeOverlay(resultOverlay);
    else if (!confirmOverlay.hidden && !busy) closeOverlay(confirmOverlay);
  });

  // board.js tells when the board is ready and every time it is drawn
  document.addEventListener("board:ready", loadVerdict);
  document.addEventListener("board:rendered", refresh);
})();