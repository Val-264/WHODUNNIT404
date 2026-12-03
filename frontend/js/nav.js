
// Navbar links that need the current game in the URL: "Evidencias" and "Sospechosos"
(() => {
  const gameId = new URLSearchParams(window.location.search).get("game");
  if (!gameId) return;

  const query = new URLSearchParams({ game: gameId });
  [
    ["nav-board", "board.html"],
    ["nav-suspects", "suspects.html"],
  ].forEach(([id, page]) => {
    const link = document.getElementById(id);
    if (link) link.href = `${page}?${query}`;
  });
})();