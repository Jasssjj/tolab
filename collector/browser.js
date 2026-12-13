// Optional real-browser rendering for JavaScript-built pages. Needs: npm i playwright && npx playwright install chromium
// Enabled automatically only when playwright is installed; otherwise renderPage() returns null and the plain fetch result is kept.
let pw = null, browser = null, tried = false;
function available() {
  if (tried) return !!pw; tried = true;
  try { pw = require('playwright'); } catch { pw = null; }
  return !!pw;
}
async function renderPage(url) {
  if (!available()) return null;
  try {
    browser = browser || await pw.chromium.launch();
    const ctx = await browser.newContext({ userAgent: process.env.COLLECTOR_UA || 'TolabBot/0.1 (+study-abroad info aggregator)' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    const html = await page.content();
    await ctx.close();
    return html;
  } catch { return null; }
}
async function closeBrowser() { if (browser) { await browser.close(); browser = null; } }
module.exports = { available, renderPage, closeBrowser };
