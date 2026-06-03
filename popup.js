// ChessMaster AI — Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  // Vérifier si on est sur chess.com
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const isChessCom = tab?.url?.includes('chess.com');

  if (!isChessCom) {
    document.getElementById('main-content').style.display = 'none';
    document.getElementById('not-chess-msg').style.display = 'block';
    return;
  }

  // Charger la profondeur sauvegardée
  const { analysisDepth = 4 } = await chrome.storage.local.get('analysisDepth');
  setActiveDepth(analysisDepth);

  // Boutons de profondeur
  document.querySelectorAll('.depth-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const depth = parseInt(btn.dataset.depth);
      setActiveDepth(depth);
      chrome.storage.local.set({ analysisDepth: depth });
      chrome.tabs.sendMessage(tab.id, { type: 'SET_DEPTH', depth });
    });
  });

  // Toggle panel
  document.getElementById('btn-toggle-panel').addEventListener('click', () => {
    chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_PANEL' });
    window.close();
  });

  // Analyser maintenant
  document.getElementById('btn-analyze-now').addEventListener('click', () => {
    chrome.tabs.sendMessage(tab.id, { type: 'ANALYZE_NOW' });
    window.close();
  });
});

function setActiveDepth(depth) {
  document.querySelectorAll('.depth-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.depth) === depth);
  });
}
