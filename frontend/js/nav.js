// "Evidencias" link of the navbar: the board needs the current game in the URL
(() => {
  const gameId = new URLSearchParams(window.location.search).get("game");
  const link = document.getElementById("nav-board");

  if (link && gameId) {
    link.href = `board.html?${new URLSearchParams({ game: gameId })}`;
  }
})();