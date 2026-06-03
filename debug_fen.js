// Script de debug à coller dans la console chess.com
// pour voir exactement comment les pièces sont encodées
(function() {
  const board = document.querySelector('chess-board') || document.querySelector('.board');
  if (!board) { console.log('no board'); return; }
  const pieces = board.querySelectorAll('[class*="piece"]');
  console.log('=== PIECES ===', pieces.length);
  [...pieces].slice(0, 6).forEach(el => {
    console.log(String(el.className));
  });
})();
