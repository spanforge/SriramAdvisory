import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

// Run against an installed Chrome with --remote-debugging-port=9223.
const target = await (await fetch('http://127.0.0.1:9223/json/new?about:blank', { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let nextId = 0;
const pending = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  const waiter = pending.get(message.id);
  if (waiter) {
    pending.delete(message.id);
    if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
    else waiter.resolve(message.result);
  }
};
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function ready() {
  await evaluate(`new Promise(resolve => {
    const done = async () => { await Promise.all([...document.images].map(img => img.decode().catch(() => {}))); await document.fonts.ready; requestAnimationFrame(() => requestAnimationFrame(resolve)); };
    if (document.readyState === 'complete') done(); else window.addEventListener('load', done, { once: true });
  })`);
}
await mkdir(new URL('../.qa/', import.meta.url), { recursive: true });
try {
  await call('Page.enable');
  // Compose a sharing card with the unmodified approved logo images.
  await call('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  const brands = await Promise.all([['think-sriram.webp','Think Sriram'],['ainternals.webp','AInternals'],['spanforge.svg','Spanforge']].map(async ([file, name]) => {
    const bytes = await readFile(new URL(`../assets/${file}`, import.meta.url));
    const mime = file.endsWith('.svg') ? 'image/svg+xml' : 'image/webp';
    return `<div class="brand"><img src="data:${mime};base64,${bytes.toString('base64')}" alt="${name}"><h2>${name}</h2></div>`;
  }));
  const socialHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#fafaf8;color:#182620;font-family:"Segoe UI",Arial,Helvetica,sans-serif;padding:54px 56px}
    h1{font-size:52px;letter-spacing:-2px;margin:0 0 12px;text-align:center}p{text-align:center;color:#58645d;font-size:22px;margin:0}
    .brands{display:flex;gap:24px;margin-top:36px}.brand{flex:1;text-align:center;background:white;border:1px solid #dfe4df;border-radius:10px;padding:22px}
    img{width:184px;height:184px;object-fit:contain;border-radius:12px}h2{font-size:24px;margin:16px 0 0}footer{text-align:center;margin-top:26px;color:#58645d;font-size:18px}
    </style></head><body><h1>Sriram Advisory</h1><p>Careers, AI economics, and AI governance.</p><div class="brands">${brands.join('')}</div><footer>sriramadvisory.com</footer></body></html>`;
  await call('Page.navigate', { url: `data:text/html;charset=utf-8,${encodeURIComponent(socialHtml)}` });
  await ready();
  assert.equal(await evaluate('[...document.images].every(image => image.naturalWidth > 0)'), true);
  const social = await call('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
  await writeFile(new URL('../assets/social-preview.png', import.meta.url), Buffer.from(social.data, 'base64'));

  const results = [];
  const widths = [320, 375, 768, 1024, 1099, 1100, 1440];
  for (const width of widths) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await call('Page.navigate', { url: 'http://localhost:3002/' });
    await ready();
    const result = await evaluate(`(() => {
      const cards = [...document.querySelectorAll('.initiative')];
      const rect = selector => [...document.querySelectorAll(selector)].map(el => { const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; });
      return {width:innerWidth,overflow:document.documentElement.scrollWidth > innerWidth,columns:getComputedStyle(document.querySelector('.initiatives')).gridTemplateColumns.split(' ').length,images:[...document.images].every(img => img.naturalWidth > 0),logos:rect('.logo'),actions:rect('.website-link'),descriptions:rect('.description'),cards:rect('.initiative')};
    })()`);
    assert.equal(result.overflow, false, `Overflow at ${width}px`);
    assert.equal(result.images, true, `Missing images at ${width}px`);
    assert.equal(result.cards.length, 3, 'Three initiatives');
    assert.equal(result.columns, width >= 1100 ? 3 : 1);
    assert.ok(result.actions.every(action => action.height >= 44));
    assert.ok(result.logos.every(logo => logo.width <= 176));
    if (width >= 1100) {
      const spread = list => Math.max(...list.map(r => r.y)) - Math.min(...list.map(r => r.y));
      assert.ok(spread(result.actions) < 1, `Buttons should align at ${width}px`);
      assert.ok(spread(result.descriptions) < 1, `Descriptions should align at ${width}px`);
    }
    const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await writeFile(new URL(`../.qa/${width}.png`, import.meta.url), Buffer.from(shot.data, 'base64'));
    results.push(result);
  }
  // A 1440px desktop at 200% browser zoom has 720 CSS pixels available.
  await call('Emulation.setDeviceMetricsOverride', { width: 720, height: 450, deviceScaleFactor: 2, mobile: false });
  await ready();
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, '200% zoom equivalent reflow');
  await call('Page.navigate', { url: 'http://localhost:3002/' });
  await ready();
  const tab = async () => {
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    return evaluate(`({label:document.activeElement.textContent,visible:document.activeElement.matches(':focus-visible'),outline:getComputedStyle(document.activeElement).outlineWidth,top:document.activeElement.getBoundingClientRect().top})`);
  };
  const skip = await tab();
  assert.ok(skip.label.includes('Skip to content'), 'First Tab reaches the skip link');
  assert.ok(skip.top >= 0, 'Skip link is visible when focused');
  const focus = await tab();
  assert.ok(focus.label.includes('Visit Think Sriram'));
  assert.equal(focus.visible, true);
  assert.equal(focus.outline, '3px');
  await writeFile(new URL('../.qa/results.json', import.meta.url), JSON.stringify({ results, zoomEquivalentReflow: true, skipLink: skip, keyboardFocus: focus }, null, 2));
  console.log(`PASS: ${widths.length} viewport widths, three cards, aligned desktop content and buttons, logo limits, 200% zoom equivalent reflow, skip link, and visible keyboard focus.`);
} finally {
  await call('Page.close');
  socket.close();
}
