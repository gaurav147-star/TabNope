const site = document.querySelector("#site");
const state = document.querySelector("#state");
const toggle = document.querySelector("#toggle");
const help = document.querySelector("#help");

async function initialize() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url ? new URL(tab.url) : null;

  if (!url || !["http:", "https:"].includes(url.protocol)) {
    site.textContent = "Open a website to use TabNope.";
    state.textContent = "Unavailable";
    toggle.hidden = true;
    help.hidden = true;
    return;
  }

  site.textContent = url.hostname;
  const key = `protected:${url.hostname}`;
  let enabled = (await chrome.storage.local.get(key))[key] === true;

  function render() {
    state.textContent = enabled ? "Protected" : "Off";
    state.classList.toggle("protected", enabled);
    toggle.textContent = enabled ? "Turn off protection" : "Protect this site";
  }

  render();
  toggle.disabled = false;
  toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      if (enabled) {
        await chrome.storage.local.remove(key);
      } else {
        await chrome.storage.local.set({ [key]: true });
      }
      enabled = !enabled;
      render();
    } catch {
      state.textContent = "Could not save";
      state.classList.remove("protected");
    } finally {
      toggle.disabled = false;
    }
  });
}

initialize().catch(() => {
  state.textContent = "Unavailable";
  site.textContent = "Could not read this tab.";
  toggle.hidden = true;
  help.hidden = true;
});
