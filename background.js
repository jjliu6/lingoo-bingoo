// Background service worker for Lingoo Bingoo

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});

// Set side panel behavior
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Error setting panel behavior:', error));

// Handle messages from side panel
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractPageContent') {
    extractCurrentPageContent()
      .then(sendResponse)
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep message channel open for async response
  }

  if (request.action === 'getSelectedText') {
    getSelectedTextFromPage()
      .then(sendResponse)
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === 'getActiveTabInfo') {
    chrome.tabs.query({ active: true, currentWindow: true })
      .then(tabs => {
        if (tabs[0]) {
          sendResponse({
            tabId: tabs[0].id,
            url: tabs[0].url,
            title: tabs[0].title
          });
        } else {
          sendResponse({ error: 'No active tab found' });
        }
      })
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }
});

// Extract content from the current active tab
async function extractCurrentPageContent() {
  try {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      throw new Error('No active tab found');
    }

    // Check if we can inject scripts into this tab
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      throw new Error('Cannot extract content from this page type');
    }

    // Inject and execute the content script
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content-script.js']
    });

    if (results && results[0] && results[0].result) {
      return results[0].result;
    } else {
      throw new Error('Failed to extract content from page');
    }
  } catch (error) {
    console.error('Error extracting page content:', error);
    throw error;
  }
}

// Get selected text from the current active tab
async function getSelectedTextFromPage() {
  try {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      throw new Error('No active tab found');
    }

    // Check if we can inject scripts into this tab
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      throw new Error('Cannot get selected text from this page type');
    }

    // Get selected text using inline script
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selectedText = window.getSelection().toString();
        return {
          selectedText: selectedText,
          title: document.title,
          url: window.location.href
        };
      }
    });

    if (results && results[0] && results[0].result) {
      return results[0].result;
    } else {
      throw new Error('Failed to get selected text from page');
    }
  } catch (error) {
    console.error('Error getting selected text:', error);
    throw error;
  }
}
