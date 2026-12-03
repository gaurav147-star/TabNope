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
