document.getElementById('saveBtn').addEventListener('click', () => {
  const apiKey = document.getElementById('apiKey').value.trim();
  const statusDiv = document.getElementById('status');
  
  if (!apiKey) {
    statusDiv.textContent = '❌ Please enter an API key';
    statusDiv.className = 'status error';
    statusDiv.style.display = 'block';
    return;
  }
  
  chrome.storage.sync.set({ apiKey }, () => {
    statusDiv.textContent = '✅ API key saved! You can now fix grammar with right-click.';
    statusDiv.className = 'status success';
    statusDiv.style.display = 'block';
    
    setTimeout(() => {
      statusDiv.style.display = 'none';
    }, 3000);
  });
});

chrome.storage.sync.get('apiKey', (data) => {
  if (data.apiKey) {
    document.getElementById('apiKey').value = data.apiKey;
  }
});