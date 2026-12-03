const openLinkMenuId = "open-link-with-tabnope";
const webLinkPatterns = ["http://*/*", "https://*/*"];

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: openLinkMenuId,
    title: "Open link with TabNope",
    contexts: ["link"],
    documentUrlPatterns: webLinkPatterns,
    targetUrlPatterns: webLinkPatterns,
  });
});

async function openSelectedLink(info, tab) {
  if (info.menuItemId !== openLinkMenuId || !info.linkUrl) return;

  try {
    const url = new URL(info.linkUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;

    // Open directly from the extension so the page is not the source of the tab.
    await chrome.tabs.create({ url: url.href, windowId: tab?.windowId });
  } catch (error) {
    console.debug("TabNope could not open the selected link", error);
  }
}

chrome.contextMenus.onClicked.addListener(openSelectedLink);

chrome.webNavigation.onCreatedNavigationTarget.addListener(async (target) => {
  if (target.tabId === target.sourceTabId) return;

  try {
    const source = await chrome.webNavigation.getFrame({
      tabId: target.sourceTabId,
      frameId: 0,
    });
    if (!source) return;

    const url = new URL(source.url);
    if (!["http:", "https:"].includes(url.protocol)) return;

    const key = `protected:${url.hostname}`;
    const settings = await chrome.storage.local.get(key);
    if (settings[key] === true) await chrome.tabs.remove(target.tabId);
  } catch (error) {
    // The source or target can disappear while the event is being processed.
    console.debug("TabNope could not process a new tab", error);
  }
});
