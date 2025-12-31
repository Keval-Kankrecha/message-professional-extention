document.getElementById("alertBtn").addEventListener("click", () => {
  // This sends a script to the current active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      function: () => alert("Hello from your Chrome Extension!"),
    });
  });
});
