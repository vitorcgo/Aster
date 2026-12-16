// Grava trechos reais do Aster para o vídeo: screencast do Chrome (JPEG de alta qualidade, quadro a quadro)
// com um cursor visível que anda suave e mostra o clique. Cada trecho vira frames/<clip>/ + <clip>.json
// (tempos de cada quadro e de cada clique, para sincronizar os sons no Remotion).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.resolve(process.argv[2]);
const FILES = path.resolve(process.argv[3]);
const ONLY = (process.argv[4] || 'upload,ask,sim,lab,models').split(',');
const BASE = 'http://127.0.0.1:3000';
const QUESTION = 'Qual a diferença entre precisão e revocação? Quando eu uso a curva ROC?';

const CURSOR = `
(() => {
  if (window.__cursor) return;
  window.__cursor = true;
  const install = () => {
    const c = document.createElement('div');
    c.id = '__cursor';
    c.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M4 2.5l15 9.2-6.6 1.5 3.9 7.3-3 1.5-3.8-7.4L4.6 19z" fill="#fff" stroke="#0b1636" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '-100px', top: '-100px', zIndex: 2147483647, pointerEvents: 'none', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.45))', transition: 'transform 90ms ease' });
    document.documentElement.appendChild(c);
    addEventListener('mousemove', (e) => { c.style.left = (e.clientX - 5) + 'px'; c.style.top = (e.clientY - 3) + 'px'; }, true);
    addEventListener('mousedown', (e) => {
      c.style.transform = 'scale(.82)';
      const r = document.createElement('div');
      Object.assign(r.style, { position: 'fixed', left: (e.clientX - 28) + 'px', top: (e.clientY - 28) + 'px', width: '56px', height: '56px', borderRadius: '50%', border: '3px solid #d6ff4a', boxShadow: '0 0 18px #d6ff4a', zIndex: 2147483646, pointerEvents: 'none', opacity: '1', transform: 'scale(.3)', transition: 'transform 420ms cubic-bezier(.2,.8,.2,1), opacity 420ms ease' });
      document.documentElement.appendChild(r);
      requestAnimationFrame(() => { r.style.transform = 'scale(1.25)'; r.style.opacity = '0'; });
      setTimeout(() => r.remove(), 500);
    }, true);
    addEventListener('mouseup', () => { c.style.transform = 'scale(1)'; }, true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', install); else install();
})();`;

function fileBuffers(names) {
  return names.map((name) => ({
    name,
    mimeType: name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    buffer: fs.readFileSync(path.join(FILES, name)),
  }));
}

(async () => {
  const browser = await chromium.launch();
  const STATE = path.join(OUT, 'state.json');
  const reuse = !ONLY.includes('upload') && fs.existsSync(STATE);
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2, ...(reuse ? { storageState: STATE } : {}) });
  await context.addInitScript(CURSOR);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const cdp = await context.newCDPSession(page);
  let clip = null;
  let mouse = { x: 1500, y: 820 };

  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    try { await cdp.send('Page.screencastFrameAck', { sessionId }); } catch {}
    if (!clip) return;
    const n = clip.frames.length;
    const file = `f${String(n).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(clip.dir, file), Buffer.from(data, 'base64'));
    clip.frames.push({ file, t: metadata.timestamp });
  });

  const now = () => Date.now() / 1000;
  async function start(name) {
    const dir = path.join(OUT, 'frames', name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    clip = { name, dir, frames: [], clicks: [], marks: [], t0: now() };
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    await page.mouse.move(mouse.x, mouse.y);
    await page.waitForTimeout(400);
  }
  async function stop() {
    // um quadro final: o screencast só manda quadros quando a tela muda
    await page.waitForTimeout(300);
    await cdp.send('Page.stopScreencast');
    const end = now();
    fs.writeFileSync(path.join(OUT, `${clip.name}.json`), JSON.stringify({ t0: clip.t0, end, frames: clip.frames, clicks: clip.clicks, marks: clip.marks }, null, 1));
    console.log('clip', clip.name, clip.frames.length, 'quadros', (end - clip.t0).toFixed(1), 's');
    clip = null;
  }
  const mark = (label) => { if (clip) clip.marks.push({ label, t: now() - clip.t0 }); };

  async function glide(x, y, ms = 650) {
    const from = { ...mouse };
    const steps = Math.max(8, Math.round(ms / 16));
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
      await page.waitForTimeout(16);
    }
    mouse = { x, y };
  }
  async function to(locator, ms) {
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    const box = await locator.boundingBox();
    if (!box) throw new Error('sem caixa para ' + locator);
    await glide(box.x + box.width / 2, box.y + box.height / 2, ms);
  }
  async function click(locator, ms) {
    await to(locator, ms);
    await page.waitForTimeout(120);
    if (clip) clip.clicks.push(now() - clip.t0);
    await page.mouse.down();
    await page.waitForTimeout(70);
    await page.mouse.up();
  }
  async function fakeClick(locator, ms) {
    // ripple e som no lugar, mas a ação vem por outro caminho (enviar arquivos sem a janela do sistema)
    await to(locator, ms);
    await page.waitForTimeout(120);
    if (clip) clip.clicks.push(now() - clip.t0);
    await page.evaluate(({ x, y }) => {
      document.dispatchEvent(new MouseEvent('mousedown', { clientX: x, clientY: y, bubbles: true }));
      setTimeout(() => document.dispatchEvent(new MouseEvent('mouseup', { clientX: x, clientY: y, bubbles: true })), 80);
    }, mouse);
  }

  // ---------------------------------------------------------------- 1. envio em lote
  if (ONLY.includes('upload')) {
    await page.goto(BASE + '/');
    await page.waitForSelector('.hero-upload', { timeout: 30000 });
    await page.waitForTimeout(1500);
    await start('upload');
    await page.waitForTimeout(600);
    const drop = page.locator('.hero-upload .upload-drop');
    await fakeClick(drop, 900);
    const names = fs.readdirSync(FILES).filter((f) => !f.startsWith('Prova')).sort();
    await page.locator('.hero-upload input[type=file]').setInputFiles(fileBuffers(names));
    mark('enviados');
    await page.waitForTimeout(800);
    await glide(1250, 700, 700);
    await page.waitForSelector('.composer-hero textarea', { timeout: 240000 });
    mark('pronto');
    await page.waitForTimeout(2200);
    await to(page.locator('.status-materials'), 800);
    await page.waitForTimeout(1200);
    await stop();
    await context.storageState({ path: STATE });
  }

  // ---------------------------------------------------------------- 2. pergunta com a investigação ao vivo (SSE)
  if (ONLY.includes('ask')) {
    await page.goto(BASE + '/');
    await page.waitForSelector('.composer-hero textarea', { timeout: 30000 });
    await page.waitForTimeout(1200);
    await start('ask');
    // a web fica de fora (só os materiais): mostra o botão e deixa a resposta só com os arquivos do aluno
    const web = page.locator('.composer-hero .web-toggle');
    if ((await web.getAttribute('aria-pressed')) === 'true') { await click(web, 900); await page.waitForTimeout(700); }
    await click(page.locator('.composer-hero textarea'), 800);
    await page.keyboard.type(QUESTION, { delay: 38 });
    await page.waitForTimeout(400);
    await click(page.getByRole('button', { name: 'Enviar pergunta' }).first(), 600);
    mark('enviada');
    await glide(1450, 860, 900);
    const t = Date.now();
    while (Date.now() - t < 150000) {
      if (await page.locator('.answer-meta').count()) break;
      await page.waitForTimeout(300);
    }
    mark('resposta');
    await page.waitForTimeout(2500);
    // passa pela citação e abre a página citada
    const chip = page.locator('.answer .chip').nth(1);
    if (await chip.count()) { await click(chip, 900); await page.waitForTimeout(2200); }
    await stop();
  }

  // ---------------------------------------------------------------- 3. simulado com uma prova antiga
  if (ONLY.includes('sim')) {
    await page.goto(BASE + '/simulados');
    await page.waitForSelector('.scope-card', { timeout: 20000 });
    await page.waitForTimeout(1200);
    await start('sim');
    await click(page.locator('.scope-card', { hasText: 'Uma prova minha' }), 900);
    await page.waitForTimeout(700);
    const examDrop = page.locator('.exam-model .upload-drop');
    await fakeClick(examDrop, 800);
    await page.locator('.exam-model input[type=file]').setInputFiles(fileBuffers(['Prova 1 - 2025-2.docx']));
    mark('prova');
    await page.waitForSelector('.exam-analysis', { timeout: 180000 });
    mark('analise');
    await page.waitForTimeout(600);
    await page.locator('.exam-analysis').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    await page.waitForTimeout(3200);
    await click(page.locator('.segmented label', { hasText: /^5$/ }), 900);
    await page.waitForTimeout(300);
    await click(page.locator('.ticket-go'), 900);
    mark('montando');
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Começar a prova')); return b && !b.disabled; }, null, { timeout: 400000 });
    mark('pronta');
    await page.waitForTimeout(1500);
    await click(page.getByRole('button', { name: /Começar a prova/ }), 900);
    await page.waitForSelector('.quiz-card', { timeout: 20000 });
    await page.waitForTimeout(2600);
    await click(page.locator('.quiz-option').nth(1), 900);
    await page.waitForTimeout(500);
    await click(page.getByRole('button', { name: 'Confirmar' }), 700);
    mark('corrigida');
    await page.waitForTimeout(3500);
    await stop();
  }

  // ---------------------------------------------------------------- 4. Laboratório: SSE cru e a rede neural
  if (ONLY.includes('lab')) {
    await page.goto(BASE + '/laboratorio?etapa=streaming');
    await page.waitForTimeout(4000);
    await start('lab');
    await click(page.getByRole('button', { name: /Rodar ao vivo/ }).first(), 900);
    mark('rodando');
    await glide(1300, 780, 800);
    const t = Date.now();
    while (Date.now() - t < 120000) {
      const running = await page.getByRole('button', { name: /Recebendo/ }).count();
      if (!running) break;
      await page.waitForTimeout(400);
    }
    mark('recebido');
    await page.waitForTimeout(2000);
    await click(page.locator('.xray-track button, .xray-track a', { hasText: 'Uma rede neural reordena' }).first(), 900);
    await page.waitForTimeout(2500);
    await click(page.getByRole('button', { name: /Treinar/ }).first(), 900);
    mark('treinando');
    await glide(900, 650, 900);
    await page.waitForTimeout(6000);
    await stop();
  }

  // ---------------------------------------------------------------- 5. modelos: NVIDIA, logos e teste ao vivo
  if (ONLY.includes('models')) {
    await page.goto(BASE + '/');
    await page.waitForTimeout(2500);
    await start('models');
    await click(page.locator('.status-model'), 900);
    await page.waitForTimeout(1200);
    await click(page.locator('.provider-tab', { hasText: 'NVIDIA' }).first(), 800);
    await page.waitForTimeout(500);
    await click(page.locator('#visitor-key'), 700);
    await page.keyboard.type('nvapi-proxy-injected-0000', { delay: 22 });
    await click(page.getByRole('button', { name: 'Salvar' }), 600);
    await page.waitForSelector('.model-row', { timeout: 60000 });
    mark('lista');
    await page.waitForTimeout(1500);
    const list = page.locator('.model-list');
    await to(list, 700);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 140); await page.waitForTimeout(260); }
    await page.waitForTimeout(600);
    await click(page.locator('.model-filter'), 700);
    await page.keyboard.type('qwen', { delay: 70 });
    await page.waitForTimeout(800);
    const row = page.locator('.model-row', { hasText: 'qwen4-35b' }).first();
    await click(row.getByRole('button', { name: 'Testar' }), 800);
    await page.waitForSelector('.model-row .test-badge:not(:has-text("Testando")), .model-result :text("s")', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await click(row.getByRole('button', { name: /Adicionar|Na fila/ }), 800);
    await page.waitForTimeout(800);
    await page.locator('.model-filter').fill('');
    await click(page.locator('.model-filter'), 500);
    await page.keyboard.type('kimi', { delay: 70 });
    await page.waitForTimeout(700);
    await click(page.locator('.model-row', { hasText: 'kimi-k3.1-pro' }).first().getByRole('button', { name: /Adicionar|Na fila/ }), 800);
    await page.waitForTimeout(600);
    await page.locator('.model-filter').fill('');
    await click(page.locator('.model-filter'), 500);
    await page.keyboard.type('nemotron-3-ultra', { delay: 60 });
    await page.waitForTimeout(700);
    await click(page.locator('.model-row', { hasText: 'nemotron-3-ultra' }).first().getByRole('button', { name: /Adicionar|Na fila/ }), 800);
    await page.waitForTimeout(800);
    await page.locator('.chain').first().evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    await page.waitForTimeout(3000);
    await stop();
  }

  console.log('errors', errors);
  await browser.close();
})();
