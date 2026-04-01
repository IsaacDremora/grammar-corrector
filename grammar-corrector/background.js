// Create context menu when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "correctGrammar",
    title: "✍️ Исправить грамматику (русский)",
    contexts: ["selection"]
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "correctGrammar" && info.selectionText) {
    // Store selected text and send to popup
    chrome.storage.local.set({ 
      selectedText: info.selectionText,
      tabId: tab.id
    }, () => {
      // Open the popup
      chrome.action.openPopup();
    });
  }
});

// Listen for messages from popup to replace text
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "replaceText") {
    // Execute script in the active tab to replace selected text
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: "replaceSelectedText",
        text: request.text
      });
    });
    sendResponse({ success: true });
  }
  return true;
});