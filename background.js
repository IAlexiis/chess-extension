// Tempo — Service Worker
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ analysisDepth: 4, enabled: true });
  console.log('[Tempo] Extension installée');
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.url?.includes('chess.com')) {
    chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_PANEL' });
  }
});
