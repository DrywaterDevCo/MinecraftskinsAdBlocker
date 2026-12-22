# Minecraft Skins Ad Blocker

A small Manifest V3 browser extension that hides common advertising containers on `minecraftskins.com`, including dynamically inserted ads.

The version is incremented for each update so the change is visible in the browser extensions page.

## Install locally

1. Open `chrome://extensions` (or the equivalent extensions page in Edge/Brave).
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select this project folder.
5. Reload any open `minecraftskins.com` tab.

The extension uses no remote code and requests only access to the Minecraft Skins pages it modifies.

## Notes

This is intentionally conservative: it targets elements marked as ads or known ad-network frames rather than removing arbitrary page content. If the site changes its markup, add the new selector to `SELECTORS` in `content.js` and to the matching rule in `styles.css`.
