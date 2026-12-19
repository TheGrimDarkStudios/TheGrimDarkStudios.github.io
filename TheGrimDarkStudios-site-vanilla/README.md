# GrimDark Studios — website (vanilla HTML5)

Plain HTML/CSS/JavaScript. **No Jekyll, no build step, no server code.**
Hosted on GitHub Pages at https://thegrimdarkstudios.github.io

Privacy policies are rendered **in the visitor's browser** from your PDF, using
[pdf.js] (vendored in `assets/js/`). You never pre-process anything: you upload
the PDF and the web page turns it into a readable HTML page on the fly.

## Publish (one-time)

1. Copy every file here into the root of your repo
   `TheGrimDarkStudios/TheGrimDarkStudios.github.io`.
2. Commit and push to `main`.
3. Repo → **Settings → Pages → Source = Deploy from a branch**, branch `main`,
   folder `/ (root)`.
4. Live in ~1 minute at `https://thegrimdarkstudios.github.io` (HTTPS, valid
   SSL, worldwide, no login).

## Add a privacy policy for a new game

1. Put the PDF in **`assets/pdf/`**, e.g. `assets/pdf/night-crawler.pdf`
   (lowercase, hyphens — the file name becomes the URL).
2. Add one line to **`policies.json`**:

   ```json
   [
     { "pdf": "weirdcore.pdf" },
     { "pdf": "night-crawler.pdf" }
   ]
   ```

3. Commit and push. Done.

The game name and "last updated" date are read automatically from the PDF text.
The policy appears on the home page and gets its own URL:

```
https://thegrimdarkstudios.github.io/policy.html?game=night-crawler
```

Paste **that URL** into Google Play Console → *Store listing → Privacy Policy*.

### Optional overrides

If the auto-detected title or date is wrong, set them by hand in
`policies.json`:

```json
{ "pdf": "night-crawler.pdf", "name": "Night Crawler", "updated": "December 19, 2026" }
```

## Preview locally

No tools needed beyond Python:

```bash
python -m http.server 8000
# open http://127.0.0.1:8000
```

(Open it through a local server, **not** by double-clicking the HTML file —
browsers block `fetch()` of the PDF from `file://`.)

## How the conversion works

`assets/js/policy-render.js` loads the PDF with pdf.js, reconstructs lines from
the text layout, and rebuilds headings, paragraphs and bullet lists as HTML.
A `<noscript>` fallback and a "Download PDF" button link to the original PDF.

## Files

| Path | What it is |
|---|---|
| `index.html` | Home: logo, bio, store links, auto-built policy list |
| `policy.html` | Renders one policy from its PDF (`?game=<slug>`) |
| `policies.json` | The list of policy PDFs (one line per game) |
| `assets/pdf/` | Your policy PDFs |
| `assets/js/policy-render.js` | In-browser PDF → HTML converter |
| `assets/js/pdf*.js` | pdf.js library (vendored) |
| `assets/css/style.css` | Styling |

[pdf.js]: https://mozilla.github.io/pdf.js/
