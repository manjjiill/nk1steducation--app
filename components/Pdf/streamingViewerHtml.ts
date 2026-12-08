/*
 * The page shown inside the streaming PDF viewer's WebView. Kept apart from
 * the component (no React Native code) so it can be loaded in a browser.
 */

// Safe inside an inline <script>: no "</script>" or "<!--" can appear.
function scriptLiteral(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/*
 * The page inside the WebView. PDF.js asks for byte ranges as pages come
 * into view; the app answers with the bytes (from the server or decrypted
 * from the saved note). Pages are drawn only near the screen and dropped
 * again further away, so a 300-page note uses as little memory as a short one.
 */
export function buildStreamingViewerHtml(
  lib: string,
  worker: string,
  config: { length: number; chunkSize: number; initialPage: number },
) {
  return `<!doctype html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes">
<style>
  html, body { margin: 0; background: #f3f4f6; -webkit-user-select: none; user-select: none; }
  #pages { padding: 8px 0 24px; }
  .page { position: relative; margin: 0 auto 8px; background: #fff;
          box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 2px 8px rgba(0,0,0,.05); }
  .page canvas { display: block; width: 100%; height: 100%; }
</style></head>
<body><div id="pages"></div>
<script>
const LIB = ${scriptLiteral(lib)};
const WORKER = ${scriptLiteral(worker)};
const CONFIG = ${scriptLiteral(config)};

const post = (message) => window.ReactNativeWebView.postMessage(JSON.stringify(message));
const fail = (error) => post({ type: "error", message: String((error && error.message) || error) });
window.addEventListener("error", (event) => fail(event.message));
window.addEventListener("unhandledrejection", (event) => fail(event.reason));

const blobUrl = (source) => URL.createObjectURL(new Blob([source], { type: "text/javascript" }));

let transport = null;
window.__nkRange = (begin, base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  transport.onDataRange(begin, bytes);
};
window.__nkRangeFailed = (message) => fail(message);

(async () => {
  const pdfjsLib = await import(blobUrl(LIB));
  pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl(WORKER);

  class AppTransport extends pdfjsLib.PDFDataRangeTransport {
    requestDataRange(begin, end) { post({ type: "range", begin, end }); }
  }
  transport = new AppTransport(CONFIG.length, null);

  const doc = await pdfjsLib.getDocument({
    range: transport,
    length: CONFIG.length,
    rangeChunkSize: CONFIG.chunkSize,
    disableAutoFetch: true,
    disableStream: true,
    isEvalSupported: false,
    enableXfa: false,
  }).promise;

  const total = doc.numPages;
  post({ type: "loaded", numPages: total });

  const container = document.getElementById("pages");
  const pageWidth = () => Math.max(200, document.documentElement.clientWidth - 16);
  const firstPage = await doc.getPage(1);
  const firstViewport = firstPage.getViewport({ scale: 1 });
  const defaultRatio = firstViewport.height / firstViewport.width;
  const ratios = new Array(total + 1).fill(defaultRatio);

  const elements = [];
  for (let n = 1; n <= total; n++) {
    const el = document.createElement("div");
    el.className = "page";
    el.dataset.n = String(n);
    container.appendChild(el);
    elements.push(el);
  }

  const sizePage = (n) => {
    const width = pageWidth();
    const el = elements[n - 1];
    el.style.width = width + "px";
    el.style.height = Math.round(width * ratios[n]) + "px";
  };
  // A page above the screen changing height would push the page being read
  // up or down (iOS does not correct for this), so move the scroll with it.
  const resizeKeepingPlace = (n) => {
    const el = elements[n - 1];
    const above = el.offsetTop + el.offsetHeight <= window.scrollY;
    const before = el.offsetHeight;
    sizePage(n);
    const change = el.offsetHeight - before;
    if (above && change !== 0) window.scrollTo(0, window.scrollY + change);
  };
  for (let n = 1; n <= total; n++) sizePage(n);

  // Draw one page at a time, nearest to the screen first, so the page being
  // read is never stuck behind others and a fast scroll does not pile up work.
  const rendered = new Map();
  const wanted = new Set();
  const pending = new Set();
  let busy = false;
  let firstShown = false;

  const drawPage = async (n) => {
    if (!wanted.has(n) || rendered.has(n)) return;
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const ratio = base.height / base.width;
    if (Math.abs(ratio - ratios[n]) > 0.001) { ratios[n] = ratio; resizeKeepingPlace(n); }
    if (!wanted.has(n)) return;

    const width = pageWidth();
    const pixelRatio = Math.min(window.devicePixelRatio || 2, 3);
    const viewport = page.getViewport({ scale: (width / base.width) * pixelRatio });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const entry = { canvas, task: null };
    rendered.set(n, entry);
    elements[n - 1].appendChild(canvas);
    entry.task = page.render({ canvasContext: canvas.getContext("2d"), viewport });
    try {
      await entry.task.promise;
      if (!firstShown) { firstShown = true; post({ type: "firstPage" }); }
    } catch (error) {
      if (!error || error.name !== "RenderingCancelledException") throw error;
    }
  };

  const nearest = () => {
    const middle = window.scrollY + window.innerHeight / 2;
    let best = 0, bestDistance = Infinity;
    for (const n of pending) {
      const el = elements[n - 1];
      const distance = Math.abs(el.offsetTop + el.offsetHeight / 2 - middle);
      if (distance < bestDistance) { bestDistance = distance; best = n; }
    }
    return best;
  };

  const pump = async () => {
    if (busy) return;
    busy = true;
    while (pending.size) {
      const n = nearest();
      pending.delete(n);
      await drawPage(n).catch(fail);
    }
    busy = false;
  };

  const draw = (n) => { pending.add(n); pump(); };

  const drop = (n) => {
    wanted.delete(n);
    pending.delete(n);
    const entry = rendered.get(n);
    if (!entry) return;
    if (entry.task) entry.task.cancel();
    entry.canvas.width = 0;
    entry.canvas.height = 0;
    entry.canvas.remove();
    rendered.delete(n);
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const n = Number(entry.target.dataset.n);
      if (entry.isIntersecting) { wanted.add(n); draw(n); } else { drop(n); }
    }
    // Half a screen above and one below: enough for smooth scrolling
    // without loading pages nobody is looking at yet.
  }, { rootMargin: "50% 0px 100% 0px" });

  // Open on the page the student was last on.
  const start = Math.min(Math.max(1, CONFIG.initialPage || 1), total);
  if (start > 1) window.scrollTo(0, elements[start - 1].offsetTop - 8);
  elements.forEach((el) => observer.observe(el));

  // Report the page in view: the one at the top of the screen.
  let lastReported = 0;
  let ticking = false;
  const report = () => {
    ticking = false;
    const line = window.scrollY + Math.min(48, window.innerHeight / 4);
    let low = 0, high = total - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (elements[mid].offsetTop <= line) low = mid; else high = mid - 1;
    }
    const page = low + 1;
    if (page !== lastReported) { lastReported = page; post({ type: "page", page, byReader: touched }); }
  };
  // Set once the reader touches the page: only then is a page change theirs.
  let touched = false;
  const markTouched = () => { touched = true; };
  window.addEventListener("touchstart", markTouched, { passive: true });
  window.addEventListener("wheel", markTouched, { passive: true });
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(report); }
  }, { passive: true });
  report();

  // Rotating the phone: resize every page and redraw the visible ones.
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const keep = lastReported || start;
      const visible = Array.from(wanted);
      visible.forEach(drop);
      for (let n = 1; n <= total; n++) sizePage(n);
      window.scrollTo(0, elements[keep - 1].offsetTop - 8);
      visible.forEach((n) => { wanted.add(n); draw(n); });
    }, 150);
  });
})().catch(fail);
</script></body></html>`;
}
