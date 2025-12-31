chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "READ_INPUT",
    title: "Transform Message",
    contexts: ["editable"], // IMPORTANT
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "READ_INPUT") {
    chrome.tabs.sendMessage(tab.id, { action: "GET_INPUT_VALUE" });
  }
});
