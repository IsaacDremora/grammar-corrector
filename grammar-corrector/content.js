// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "replaceSelectedText") {
    replaceSelectedText(request.text);
    sendResponse({ success: true });
  }
  return true;
});

function replaceSelectedText(newText) {
  const selection = window.getSelection();
  
  if (!selection.rangeCount) {
    showNotification('Не удалось найти выделенный текст', 'error');
    return;
  }
  
  const range = selection.getRangeAt(0);
  const selectedNode = range.commonAncestorContainer;
  
  // Check if we're in an input or textarea
  const activeElement = document.activeElement;
  
  if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
    // Handle input/textarea
    const start = activeElement.selectionStart;
    const end = activeElement.selectionEnd;
    const value = activeElement.value;
    const newValue = value.substring(0, start) + newText + value.substring(end);
    activeElement.value = newValue;
    
    // Trigger input event
    activeElement.dispatchEvent(new Event('input', { bubbles: true }));
    showNotification('✅ Текст заменен!', 'success');
    
  } else if (selectedNode && (selectedNode.isContentEditable || selectedNode.parentElement?.isContentEditable)) {
    // Handle contenteditable elements
    range.deleteContents();
    range.insertNode(document.createTextNode(newText));
    
    // Trigger input event
    const event = new Event('input', { bubbles: true });
    if (selectedNode.dispatchEvent) {
      selectedNode.dispatchEvent(event);
    }
    showNotification('✅ Текст заменен!', 'success');
    
  } else {
    // Handle regular text selection
    range.deleteContents();
    range.insertNode(document.createTextNode(newText));
    showNotification('✅ Текст заменен!', 'success');
  }
  
  // Clear selection
  selection.removeAllRanges();
}

function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 12px 20px;
    background: ${type === 'error' ? '#f44336' : '#4CAF50'};
    color: white;
    border-radius: 12px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
    font-size: 13px;
    font-weight: 500;
    z-index: 10001;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    animation: slideIn 0.3s ease;
    max-width: 300px;
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 2000);
}

// Add animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);