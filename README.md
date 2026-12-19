# ካርትዋይዝ · CartWise

**A smart shopping list in Amharic, built around the Ethiopian calendar. Works offline on your phone.**

**በአማርኛ የሚሰራ ብልህ የግብይት ዝርዝር — ከኢትዮጵያ ዘመን አቆጣጠር ጋር። ያለ ኢንተርኔት ይሰራል።**

<p align="center">
  <img src="docs/screenshot-tobuy-light.png" width="260" alt="CartWise shopping list, light mode">
  <img src="docs/screenshot-lists-light.png" width="260" alt="CartWise lists and Ethiopian calendar">
  <img src="docs/screenshot-share.png" width="260" alt="Sharing a list with a shopkeeper">
</p>

> **Live demo:** `https://YOUR-USERNAME.github.io/cartwise/` *(replace after you turn on GitHub Pages)*

## Features

- 🇪🇹 **Amharic-first interface** with Noto Sans Ethiopic
- 📅 **Real Ethiopian calendar** (Meskerem → Pagume, leap years included). "Today" is always correct
- 🛒 **To buy / In cart** tabs with a progress bar
- 🏷️ **Automatic categories**: type "ቲማቲም" and it files under vegetables & fruit
- 🏪 **Filter by shop** and mark items as urgent ("ለዛሬ ማታ")
- ⭐ **Usuals**: keep a list of things you buy all the time
- 🗂️ **Multiple lists** planned for different dates
- ↩️ **Undo** after deleting
- 🌙 **Dark mode**
- 📴 **Works offline** and can be installed on your home screen (PWA)
- 📤 **Share a saved list with a shopkeeper**: send it as a message (Telegram, WhatsApp, SMS…), copy it, or download it as a text file or an image. You can send only the items for one shop
- 💾 **Backup & restore** your lists as a JSON file
- 🔒 **Private**: everything stays on your device (`localStorage`). No account, no server, no tracking

## Use it

**Easiest:** open the live demo link above on your phone. In Chrome choose **⋮ → Add to Home screen**; in Safari choose **Share → Add to Home Screen**.

**Run it on your computer:**

```bash
git clone https://github.com/YOUR-USERNAME/cartwise.git
cd cartwise
python3 -m http.server 8000     # or: npx serve .
# open http://localhost:8000
```

(Offline mode needs `http://localhost` or `https://`. It does not work when you double-click `index.html`, but the app itself still runs.)

## Project structure

```
index.html             the page
js/app.js              all app logic (no framework)
css/style.css          generated Tailwind CSS (committed so the site works without a build)
src/input.css          Tailwind entry file + small custom styles
tailwind.config.js     design tokens ("Blueberry Ink" colours, fonts, spacing)
sw.js                  service worker (offline support)
manifest.webmanifest   makes the app installable
icons/                 app icons
```

## Developing

You only need Node.js if you change styles or Tailwind classes.

```bash
npm install
npm run watch     # rebuilds css/style.css whenever you save
npm run build     # one-time build
```

After changing `index.html`, `css/` or `js/`, bump `CACHE_VERSION` in `sw.js` (e.g. `cartwise-v2`) so installed copies pick up the update.

## Known limitations / ideas

- The calendar only lets you plan inside the current Ethiopian year
- Gregorian date toggle
- English UI option
- Price tracking and totals in ETB
- Self-host the fonts so the very first visit also works offline

Ideas and pull requests are welcome, especially from native Amharic speakers: wording, category keywords and extra units.

## Contributing

1. Fork this repository
2. Create a branch: `git checkout -b my-change`
3. Make your change (run `npm run build` if you touched styles)
4. Open a pull request

## License

[MIT](LICENSE) © CartWise contributors
