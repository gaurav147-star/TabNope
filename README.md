# TabNope

TabNope is a Chrome extension that automatically closes new tabs opened by websites you choose to protect. It is designed for pages where clicking a control such as **Play** or **Download** can also open an unwanted tab.

Protection is off by default. You turn it on for each hostname from the extension popup. The current source version is **1.0.3** and uses **Manifest V3**.

## Install in Chrome

1. Extract the source archive if needed.
2. Open `chrome://extensions` in desktop Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the `tab-guard` folder that directly contains [`manifest.json`](./manifest.json).
4. Open Chrome's **Extensions** menu and select **TabNope**. Pin it from that menu if you want the icon in your toolbar.

Load the folder directly from disk. There are no packages to install and no build step. [Chrome's guide to loading an unpacked extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)

## Protect a site

1. Open the website you want to protect, then open the TabNope popup.
2. Confirm the hostname shown in the popup and click **Protect this site**. The status changes from **Off** to **Protected**.
3. Return to the page and use it as usual. The setting applies to new tabs the site opens after you enable it, without reloading the page.
4. If a download or other link needs a new tab, right-click it and choose **Open link with TabNope**. TabNope opens the selected link directly while protection stays on.

The right-click option works on HTTP and HTTPS links. If a button runs a script to generate the destination or the site requires its usual click flow, turn protection off for that site, use the button, then turn protection back on.

### How hostnames are matched

TabNope uses the exact hostname of the top-level page that opens the tab. For example, protecting `example.com` covers `https://example.com/watch` and `http://example.com:8080/download`. The protocol, port, and path are outside the hostname. Both `www.example.com` and `video.example.com` need their own settings. The same setting applies to any tab with that exact hostname in the Chrome profile.

The popup works on HTTP and HTTPS pages. On pages such as `chrome://extensions` or local `file://` pages, it shows **Unavailable** and hides the protection controls.

## What to expect

| When this happens | TabNope behavior |
| --- | --- |
| A protected site opens a new tab and Chrome reports it as a navigation target | TabNope attempts to close the new tab, regardless of its destination. |
| A protected site opens a legitimate new tab, including a same-site link or an external sign-in flow | The same rule applies, so the tab can also close. |
| You right-click a web link and choose **Open link with TabNope** | TabNope opens that link directly and keeps the source site's protection enabled. |
| An unprotected site opens a new tab that leads to a protected hostname | The tab stays open because the rule checks the source hostname. |
| A site follows a link or redirects within the current tab | The navigation continues. |
| A site starts a direct download without opening a tab | The download continues. If a download depends on a new tab, closing that tab may interrupt it. |
| A site shows an in-page ad or overlay | The page content stays as it is. |

TabNope acts after Chrome creates the target. A tab may briefly appear or start loading before it closes. Closing that tab also leaves the original page's click handling intact, so a site may still require another click to reveal a link or start playback.

## How it works

### Saving the setting

The popup script, [`popup.js`](./popup.js), gets the active tab in the current window through `chrome.tabs.query()` and parses its URL. For an HTTP or HTTPS page, it reads the key `protected:<hostname>` from `chrome.storage.local`. A stored value of `true` means protection is enabled. Turning protection on writes that value, and turning it off removes the key. The popup updates its status after Chrome confirms the write.

### Closing a new tab

1. The Manifest V3 service worker, [`background.js`](./background.js), listens for `chrome.webNavigation.onCreatedNavigationTarget`. Chrome's event supplies both the source tab ID and the new target tab ID. [Chrome's navigation event reference](https://developer.chrome.com/docs/extensions/reference/api/webNavigation#event-onCreatedNavigationTarget)
2. The worker skips events where the two IDs match. It calls `chrome.webNavigation.getFrame()` with the source tab ID and frame ID `0` to read the source tab's top-level URL. This means a new tab opened by an embedded frame is evaluated using the hostname of the page containing it. The worker stops if the source frame is missing or the URL uses a scheme other than HTTP or HTTPS.
3. The worker looks up `protected:<hostname>` in local storage. When the value is exactly `true`, it calls `chrome.tabs.remove(target.tabId)` to close the target. It reads storage for each eligible event, so a saved toggle takes effect without a page reload.
4. If processing fails, for example because the source or target tab disappeared while the event was being processed, the worker catches the error and logs a debug message.

## Permissions and data

| Permission | How TabNope uses it |
| --- | --- |
| `activeTab` | Reads the active tab's URL when you open the popup. [Chrome's activeTab documentation](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) |
| `contextMenus` | Adds **Open link with TabNope** to the right-click menu for web links. [Chrome's contextMenus documentation](https://developer.chrome.com/docs/extensions/reference/api/contextMenus) |
| `storage` | Saves and reads protected hostnames in `chrome.storage.local`. [Chrome's storage documentation](https://developer.chrome.com/docs/extensions/reference/api/storage#storage-areas) |
| `webNavigation` | Receives new-target events and reads the source tab's top-level URL. [Chrome's webNavigation documentation](https://developer.chrome.com/docs/extensions/reference/api/webNavigation) |

Protection settings stay in the Chrome profile that saved them and persist across browser restarts. Chrome clears the extension's local storage when you remove it. The source has no analytics or server calls, and the manifest declares no host permissions or content scripts. [Chrome's local storage behavior](https://developer.chrome.com/docs/extensions/reference/api/storage#storage-areas)

## Source layout

| File | Purpose |
| --- | --- |
| [`manifest.json`](./manifest.json) | Declares the extension's version, permissions, service worker, popup, and icons. |
| [`background.js`](./background.js) | Handles navigation events, checks the source hostname, and closes eligible targets. |
| [`popup.html`](./popup.html) | Defines the hostname display, protection status, and toggle. |
| [`popup.js`](./popup.js) | Reads the active tab, saves the setting, and updates the popup. |
| [`popup.css`](./popup.css) | Styles the popup, including its protection status and keyboard focus indicator. |
| [`icons/`](./icons/) | Contains the extension icons in 16, 32, 48, and 128 pixel sizes. |

## Develop and test locally

After editing the source, open `chrome://extensions` and click **Reload** on the TabNope card. Reopen the popup to see UI changes. To inspect background messages, use the **service worker** link on the extension card and enable **Verbose** output in the DevTools Console to see debug messages.

On an HTTP(S) page you control, add two links to a test destination. Use a normal link for same-tab navigation and add `target="_blank"` to the other link. Click the links on the page so Chrome can identify their source tab.

1. With protection **Off**, click the new-tab link and confirm that the target stays open.
2. Enable protection on the source page and click the same link. Confirm the target closes and the source tab stays open.
3. Right-click the same link and select **Open link with TabNope**. Confirm that the target opens and protection stays enabled. For a download flow, repeat with a link to a page serving a harmless test file.
4. Click a link that opens in the current tab and confirm that navigation succeeds.
5. Reopen the popup on the same hostname and confirm it still reads **Protected**. Open the popup on a different hostname or a subdomain and confirm it reads **Off** if you have never enabled protection there.
6. Disable protection and confirm that the new-tab link stays open again.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Chrome cannot load the extension | Select the folder containing `manifest.json` and check that Developer mode is enabled. |
| The popup shows **Unavailable** | Open an HTTP or HTTPS page. If you are already on one, reopen the popup after the page loads. |
| A new tab stays open | Open the popup from the page that opened the tab and check for **Protected** on that exact hostname. Chrome must also report the opening as a new navigation target. |
| A link or download stops working | Right-click the link and choose **Open link with TabNope**. For a sign-in flow or a button that needs the site's own click handling, turn protection off on the source site and retry. |
