/* ------------------------------------------------------------------ *
 * GrimDark Studios — in-browser PDF → HTML privacy-policy renderer.
 * Uses pdf.js (vendored in assets/js/). No build step, no server.
 * ------------------------------------------------------------------ */

const pdfjsLib = window["pdfjsLib"];
pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/js/pdf.worker.min.js";

const KNOWN_HEADINGS = new Set([
  "privacy policy", "information collection and use", "third party access",
  "opt-out rights", "data retention policy", "children", "security",
  "changes", "your consent", "contact us", "log data", "cookies",
  "service providers", "links to other sites", "data controller",
  "information we collect", "how we use your information",
  "sharing of your information", "your rights",
]);
const BULLETS = "●•▪◦‣·";

/* Load a PDF and return an ordered array of text lines with geometry. */
async function pdfToLines(url) {
  const pdf = await pdfjsLib.getDocument(url).promise;
  const lines = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items
      .filter((it) => it.str !== undefined)
      .map((it) => ({
        str: it.str,
        x: it.transform[4],
        y: it.transform[5],
        h: Math.abs(it.transform[3]) || it.height || 10,
      }))
      .filter((it) => it.str.trim() !== "" || it.str === " ");

    // Sort top→down, then left→right (PDF y grows upward).
    items.sort((a, b) => (b.y - a.y) || (a.x - b.x));

    let cur = null;
    for (const it of items) {
      if (cur && Math.abs(it.y - cur.y) <= cur.h * 0.6) {
        cur.str += it.str;
        cur.h = Math.max(cur.h, it.h);
      } else {
        if (cur) lines.push(cur);
        cur = { str: it.str, y: it.y, h: it.h, page: p };
      }
    }
    if (cur) lines.push(cur);
  }
  return lines.map((l) => ({ text: l.str.replace(/\s+/g, " ").trim(), y: l.y, h: l.h, page: l.page }))
              .filter((l) => l.text.length > 0);
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function linesToBlocks(lines) {
  const bodyH = median(lines.map((l) => l.h)) || 10;
  const bodySize = bodyH;
  const blocks = [];
  let buf = [];
  let prev = null;

  const flush = () => { if (buf.length) { blocks.push({ t: "p", text: buf.join(" ") }); buf = []; } };

  const isHeading = (text, h) => {
    const low = text.toLowerCase().replace(/:$/, "").trim();
    if (KNOWN_HEADINGS.has(low)) return true;
    return (
      text.length <= 42 &&
      text.split(/\s+/).length <= 6 &&
      !/[.;,)]$/.test(text) &&
      h >= bodySize * 1.06 &&
      /^[A-Z0-9]/.test(text)
    );
  };

  for (const ln of lines) {
    const samePage = prev && prev.page === ln.page;
    const gap = samePage ? prev.y - ln.y : Infinity;      // going down the page
    const bigGap = prev ? gap > bodyH * 1.4 : false;
    const first = ln.text[0];

    if (BULLETS.includes(first)) {
      flush();
      blocks.push({ t: "li", text: ln.text.replace(new RegExp("^[" + BULLETS + "\\s]+"), "").trim() });
    } else if (isHeading(ln.text, ln.h)) {
      flush();
      blocks.push({ t: "h", text: ln.text.replace(/:$/, "").trim() });
    } else if (blocks.length && blocks[blocks.length - 1].t === "li" && buf.length === 0 && !bigGap) {
      // continuation of the previous bullet
      blocks[blocks.length - 1].text += " " + ln.text;
    } else {
      if (bigGap) flush();
      buf.push(ln.text);
    }
    prev = ln;
  }
  flush();
  return blocks;
}

function metaFromBlocks(blocks, fallbackName) {
  const full = blocks.map((b) => b.text).join(" ");
  let game = fallbackName;
  let m = full.match(/applies to the\s+(.+?)\s+(?:app|application)\b/i)
       || full.match(/built the\s+(.+?)\s+app\b/i);
  if (m) game = m[1].replace(/\s+:/g, ":").replace(/\s+/g, " ").trim();
  let date = "";
  m = full.match(/effective as of\s+(\d{4})-(\d{2})-(\d{2})/i);
  if (m) {
    const months = ["January","February","March","April","May","June","July",
                    "August","September","October","November","December"];
    date = `${months[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
  }
  return { game, date };
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function blocksToHtml(blocks) {
  let html = "";
  let i = 0;
  // drop a leading "Privacy Policy" heading (the page already prints a title)
  while (i < blocks.length && blocks[i].t === "h" && blocks[i].text.toLowerCase() === "privacy policy") i++;
  while (i < blocks.length) {
    const b = blocks[i];
    if (b.t === "h") { html += `<h2>${esc(b.text)}</h2>\n`; i++; }
    else if (b.t === "li") {
      html += "<ul>\n";
      while (i < blocks.length && blocks[i].t === "li") { html += `<li>${esc(blocks[i].text)}</li>\n`; i++; }
      html += "</ul>\n";
    } else { html += `<p>${esc(b.text)}</p>\n`; i++; }
  }
  return html;
}

/* High-level helpers used by the pages. */
async function renderPolicy(url, fallbackName) {
  const lines = await pdfToLines(url);
  const blocks = linesToBlocks(lines);
  const meta = metaFromBlocks(blocks, fallbackName);
  return { html: blocksToHtml(blocks), ...meta };
}

async function policyMeta(url, fallbackName) {
  // Lighter: only needs the name/date, but reuse the same path.
  const lines = await pdfToLines(url);
  const blocks = linesToBlocks(lines);
  return metaFromBlocks(blocks, fallbackName);
}

function prettyName(slug) {
  return slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
