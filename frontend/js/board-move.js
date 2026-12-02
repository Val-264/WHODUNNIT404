// Evidence board interaction (US11): move cards between sections by drag and
// drop or by click-to-select. Needs board.js (it uses its global `Board`)
(() => {
  const SECTIONS = ["investigation", "discarded", "accusation"];
  const LIMIT_MESSAGES = {
    suspect: "Ya hay un sospechoso en la acusación. Quítalo antes de añadir otro.",
    weapon: "Ya hay un arma en la acusación. Quítala antes de añadir otra.",
    place: "Ya hay un lugar en la acusación. Quítalo antes de añadir otro.",
  };
  // At least one card of each category must stay out of the discarded section
  const LAST_MESSAGES = {
    suspect: "Debe quedar al menos un sospechoso sin descartar.",
    weapon: "Debe quedar al menos un arma sin descartar.",
    place: "Debe quedar al menos un lugar sin descartar.",
  };
  const WARNING_MS = 4000;

  const boardEl = document.getElementById("board");
  const warnings = boardEl.querySelectorAll("[data-warning]");
  const gameId = new URLSearchParams(window.location.search).get("game");
  const storageKey = `whodunnit404:board:${gameId}`;

  let selectedKey = null;
  let warningTimer = null;

  // ---------- Saved board (one per game) ----------
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Board.placement));
    } catch (error) {
      // The board still works if the browser does not allow saving
    }
    GameState.saveBoard(GAME_URL, gameId, Board.placement);
  }

  // Keeps only valid data: known cards, known sections, one per category
  function restore() {
    try {
      const saved = Board.serverPlacement || JSON.parse(localStorage.getItem(storageKey));
      if (!saved || typeof saved !== "object") return;

      const placement = {};
      const taken = new Set();
      Board.items.forEach((item) => {
        const section = saved[item.key];
        if (!SECTIONS.includes(section)) return;
        if (section === "accusation") {
          if (taken.has(item.type)) return;
          taken.add(item.type);
        }
        placement[item.key] = section;
      });
      Board.placement = placement;
    } catch (error) {
      // A damaged save is ignored: the board starts from zero
    }
  }

  // ---------- Warning (one box in the accusation, one in the discarded) ----------
  function hideWarning() {
    clearTimeout(warningTimer);
    warnings.forEach((box) => {
      box.hidden = true;
    });
  }

  function showWarning(section, message) {
    hideWarning();
    const box = boardEl.querySelector(`[data-warning="${section}"]`);
    box.querySelector("span").textContent = message;
    box.hidden = false;
    warningTimer = setTimeout(hideWarning, WARNING_MS);
  }

  // ---------- Selection (click to select, then click a section) ----------
  function clearSelection() {
    selectedKey = null;
    boardEl.classList.remove("has-selection");
    boardEl.querySelectorAll(".card.is-selected").forEach((card) => {
      card.classList.remove("is-selected");
      const hint = card.querySelector(".card-hint");
      if (hint) hint.remove();
    });
  }

  function select(card) {
    clearSelection();
    hideWarning();
    selectedKey = card.dataset.key;
    card.classList.add("is-selected");

    const hint = document.createElement("p");
    hint.className = "card-hint";
    hint.textContent = "Haz clic en una sección para moverla";
    card.querySelector(".card-body").append(hint);
    boardEl.classList.add("has-selection");
  }

  function toggleSelection(card) {
    if (card.dataset.key === selectedKey) clearSelection();
    else select(card);
  }

  // ---------- Moving a card (AC36) and the limit of the accusation (AC37) ----------
  function move(key, section) {
    if (Board.locked) return; // the case is closed
    const item = Board.items.find((candidate) => candidate.key === key);
    if (!item || !SECTIONS.includes(section)) return;
    if (Board.sectionOf(key) === section) return;

    if (section === "accusation") {
      const occupied = Board.items.some(
        (other) =>
          other.type === item.type &&
          other.key !== key &&
          Board.sectionOf(other.key) === "accusation",
      );
      if (occupied) {
        showWarning("accusation", LIMIT_MESSAGES[item.type]);
        return;
      }
    }

    // The last card of a category cannot be discarded
    if (section === "discarded") {
      const keepsOne = Board.items.some(
        (other) =>
          other.type === item.type &&
          other.key !== key &&
          Board.sectionOf(other.key) !== "discarded",
      );
      if (!keepsOne) {
        showWarning("discarded", LAST_MESSAGES[item.type]);
        return;
      }
    }

    Board.placement[key] = section;
    save();
    clearSelection();
    hideWarning();
    Board.render();
  }

  // ---------- Drag and drop ----------
  function clearOver() {
    boardEl
      .querySelectorAll(".panel.is-over")
      .forEach((panel) => panel.classList.remove("is-over"));
  }

  function clearDragState() {
    clearOver();
    boardEl
      .querySelectorAll(".card.is-dragging")
      .forEach((card) => card.classList.remove("is-dragging"));
  }

  boardEl.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".card");
    if (!card) return;
    clearSelection();
    event.dataTransfer.setData("text/plain", card.dataset.key);
    event.dataTransfer.effectAllowed = "move";
    card.classList.add("is-dragging");
  });

  boardEl.addEventListener("dragend", clearDragState);

  boardEl.addEventListener("dragover", (event) => {
    const panel = event.target.closest(".panel");
    if (!panel) return;
    event.preventDefault(); // allows the drop
    if (!panel.classList.contains("is-over")) {
      clearOver();
      panel.classList.add("is-over");
    }
  });

  boardEl.addEventListener("dragleave", (event) => {
    if (!boardEl.contains(event.relatedTarget)) clearOver();
  });

  boardEl.addEventListener("drop", (event) => {
    const panel = event.target.closest(".panel");
    const key = event.dataTransfer.getData("text/plain");
    clearDragState();
    if (!panel || !key) return;
    event.preventDefault();
    move(key, panel.dataset.section);
  });

  // ---------- Click ----------
  boardEl.addEventListener("click", (event) => {
    if (Board.locked) return;
    const removeButton = event.target.closest("[data-action='remove']");
    if (removeButton) {
      move(removeButton.dataset.key, "investigation");
      return;
    }

    const card = event.target.closest(".card");
    if (card) {
      toggleSelection(card);
      return;
    }

    const panel = event.target.closest(".panel");
    if (panel && selectedKey) move(selectedKey, panel.dataset.section);
  });

  // The same with the keyboard: Enter or Space on a card or on a section
  boardEl.addEventListener("keydown", (event) => {
    if (Board.locked) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    if (event.target.closest("button")) return;

    const card = event.target.closest(".card");
    if (card) {
      event.preventDefault();
      toggleSelection(card);
    } else if (event.target.classList.contains("panel") && selectedKey) {
      event.preventDefault();
      move(selectedKey, event.target.dataset.section);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") clearSelection();
  });

  // ---------- Hooks to board.js ----------
  document.addEventListener("board:ready", restore);

  // Every drawing creates new cards, so they are made draggable again
  document.addEventListener("board:rendered", () => {
    boardEl.querySelectorAll(".card").forEach((card) => {
      card.draggable = !Board.locked;
    });
  });

  // Sections can be focused to receive the selected card with the keyboard
  boardEl.querySelectorAll(".panel").forEach((panel) => {
    panel.tabIndex = 0;
  });
})();