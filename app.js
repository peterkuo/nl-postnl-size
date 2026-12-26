'use strict';

const el = id => document.getElementById(id);
const storageKey = 'nl-postnl-size.language';
const stateKey = 'nl-postnl-size.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  lengthCm: 35.0,
  widthCm: 25.0,
  heightCm: 3.0,
  weightG: 450,
  itemType: 'goods',
  channel: 'online_home',
  tariffYear: '2026'
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatEuro(amount, lang = currentLang()) {
  if (amount === null || amount === undefined) return '—';
  const fixed = amount.toFixed(2);
  return '€' + (lang === 'nl' ? fixed.replace('.', ',') : fixed);
}

function formatDim(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function formatWeight(g) {
  return g >= 1000 ? (g / 1000).toFixed(2).replace(/\.?0+$/, '') + ' kg' : g + ' g';
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'nl-postnl-size', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const code = currentLang();
    const t = messages[code];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderDiagram(res) {
  const svg = el('fitSvg');
  if (!svg) return;
  const nodes = [];
  const { L, W, H } = res.sorted;

  // Left panel: Dutch mailbox slot cross-section (26.5 x 3.2 cm) vs sorted W x H
  nodes.push(svgEl('text', { x: 20, y: 22, fill: '#5b665e', 'font-size': 11.5, 'font-weight': 600 },
    'Slot 26.5 × 3.2 cm'));

  const slotX = 20;
  const slotY = 58;
  const scaleW = 240 / 26.5; // 26.5 cm -> 240 px
  const scaleH = 8.5;        // 3.2 cm -> 27.2 px (visually legible slit)
  const slotWpx = LIMITS.mailbox.maxW * scaleW;
  const slotHpx = LIMITS.mailbox.maxH * scaleH;

  nodes.push(svgEl('rect', {
    x: slotX, y: slotY, width: slotWpx, height: slotHpx, rx: 3,
    fill: '#ffffff', stroke: '#5b665e', 'stroke-width': 1.5, 'stroke-dasharray': '5 3'
  }));

  const itemWpx = Math.min(265, W * scaleW);
  const itemHpx = Math.min(92, Math.max(4, H * scaleH));
  const fitsSlotProfile = W <= LIMITS.mailbox.maxW && H <= LIMITS.mailbox.maxH;
  const strokeCol = fitsSlotProfile && L <= LIMITS.mailbox.maxL ? '#2f5746' : '#a63429';
  const fillCol = fitsSlotProfile && L <= LIMITS.mailbox.maxL ? '#e6eee9' : '#faeae8';

  nodes.push(svgEl('rect', {
    x: slotX, y: slotY, width: itemWpx, height: itemHpx, rx: 3,
    fill: fillCol, 'fill-opacity': 0.85, stroke: strokeCol, 'stroke-width': 2
  }));

  nodes.push(svgEl('text', {
    x: slotX, y: slotY + Math.max(slotHpx, itemHpx) + 18,
    fill: strokeCol, 'font-size': 11.5, 'font-weight': 600
  }, `W ${formatDim(W)} × H ${formatDim(H)} cm`));

  // Length bar (max 38 cm mailbox vs 100 cm medium)
  const lenBarY = 166;
  const maxBarW = 240;
  const lenCap = L <= LIMITS.mailbox.maxL ? 38 : L <= LIMITS.medium.maxL ? 100 : 176;
  const lenFillW = Math.min(maxBarW, (L / lenCap) * maxBarW);
  nodes.push(svgEl('text', { x: slotX, y: lenBarY - 6, fill: '#5b665e', 'font-size': 11 },
    `L ${formatDim(L)} / ${lenCap} cm`));
  nodes.push(svgEl('rect', {
    x: slotX, y: lenBarY, width: maxBarW, height: 8, rx: 4, fill: '#e2e0d5'
  }));
  nodes.push(svgEl('rect', {
    x: slotX, y: lenBarY, width: Math.max(4, lenFillW), height: 8, rx: 4,
    fill: L <= LIMITS.large.maxL ? '#2f5746' : '#a63429'
  }));

  // Divider
  nodes.push(svgEl('line', { x1: 306, y1: 18, x2: 306, y2: 188, stroke: '#e2e0d5', 'stroke-width': 1 }));

  // Right panel: Weight tier milestones (20g, 50g, 350g, 2kg, 10kg, 23kg)
  const rx = 326;
  const rw = 290;
  nodes.push(svgEl('text', { x: rx, y: 22, fill: '#5b665e', 'font-size': 11.5, 'font-weight': 600 },
    `Weight: ${formatWeight(res.config.weightG)}`));

  const stops = [
    { g: 20, label: '20g' },
    { g: 50, label: '50g' },
    { g: 350, label: '350g' },
    { g: 2000, label: '2kg' },
    { g: 10000, label: '10kg' },
    { g: 23000, label: '23kg' }
  ];
  const barY = 74;
  nodes.push(svgEl('rect', { x: rx, y: barY, width: rw, height: 10, rx: 5, fill: '#e2e0d5' }));

  // Piecewise linear mapping across the 6 stops so small gram tiers stay readable
  const weightToFrac = g => {
    const bounds = [0, 20, 50, 350, 2000, 10000, 23000];
    const segs = bounds.length - 1;
    if (g >= 23000) return 1;
    for (let i = 0; i < segs; i++) {
      if (g <= bounds[i + 1]) {
        const local = (g - bounds[i]) / (bounds[i + 1] - bounds[i]);
        return (i + local) / segs;
      }
    }
    return 1;
  };

  const markerFrac = Math.min(1, weightToFrac(res.config.weightG));
  const markerX = rx + markerFrac * rw;
  const wtColor = res.config.weightG > LIMITS.large.maxG ? '#a63429' : '#2f5746';
  nodes.push(svgEl('rect', { x: rx, y: barY, width: Math.max(4, markerFrac * rw), height: 10, rx: 5, fill: wtColor }));

  stops.forEach((s, idx) => {
    const sx = rx + ((idx + 1) / stops.length) * rw;
    nodes.push(svgEl('line', { x1: sx, y1: barY - 4, x2: sx, y2: barY + 14, stroke: '#9d998b', 'stroke-width': 1 }));
    nodes.push(svgEl('text', {
      x: sx, y: barY + 30, 'text-anchor': 'middle', fill: '#5b665e', 'font-size': 10.5
    }, s.label));
  });

  nodes.push(svgEl('circle', {
    cx: markerX, cy: barY + 5, r: 7,
    fill: '#fffef9', stroke: wtColor, 'stroke-width': 2.8
  }));

  // Tier summary chips inside SVG bottom-right
  const rates = RATES[res.config.tariffYear];
  const tiers = [
    { name: 'Brief', val: formatEuro(rates.letter20, 'en') + '+', active: res.reason === 'mailbox_letter' },
    { name: 'Bus+', val: formatEuro(rates.mailboxParcel[res.config.channel], 'en'), active: res.tier === 'mailboxParcel' },
    { name: '0–10kg', val: formatEuro(rates.mediumParcel[res.config.channel], 'en'), active: res.tier === 'mediumParcel' },
    { name: '10–23kg', val: formatEuro(rates.largeParcel[res.config.channel], 'en'), active: res.tier === 'largeParcel' }
  ];
  tiers.forEach((item, i) => {
    const cx = rx + i * 74;
    const cy = 138;
    nodes.push(svgEl('rect', {
      x: cx, y: cy, width: 68, height: 42, rx: 7,
      fill: item.active ? '#2f5746' : '#fffef9',
      stroke: item.active ? '#2f5746' : '#e2e0d5',
      'stroke-width': 1.2
    }));
    nodes.push(svgEl('text', {
      x: cx + 34, y: cy + 16, 'text-anchor': 'middle',
      fill: item.active ? '#e6eee9' : '#5b665e', 'font-size': 10, 'font-weight': 600
    }, item.name));
    nodes.push(svgEl('text', {
      x: cx + 34, y: cy + 32, 'text-anchor': 'middle',
      fill: item.active ? '#ffffff' : '#252f28', 'font-size': 11.5, 'font-weight': 700
    }, item.val));
  });

  svg.replaceChildren(...nodes);
}

function tierLabel(tier, t) {
  const map = {
    letter20: t.tierLetter20,
    letter50: t.tierLetter50,
    letter350: t.tierLetter350,
    letter2000: t.tierLetter2000,
    mailboxParcel: t.tierMailboxParcel,
    mediumParcel: t.tierMediumParcel,
    largeParcel: t.tierLargeParcel,
    over: t.tierOver
  };
  return map[tier] || t.tierOver;
}

function channelLabel(channel, t) {
  const map = {
    online_home: t.channelOnlineHome,
    online_point: t.channelOnlinePoint,
    counter: t.channelCounter
  };
  return map[channel] || t.channelOnlineHome;
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateShipment(state);
  state = res.config;

  const statusMap = {
    mailbox: t.statusMailbox,
    medium: t.statusMedium,
    large: t.statusLarge,
    over: t.statusOver
  };
  const pill = el('statusPill');
  pill.dataset.status = res.status;
  pill.textContent = statusMap[res.status];

  el('priceValue').textContent = formatEuro(res.price, code);
  el('tierTitle').textContent = tierLabel(res.tier, t);

  let subText = '';
  if (res.stamps > 0) subText = t.subStamps.replace('{n}', String(res.stamps));
  else if (res.reason === 'mailbox_letter') subText = t.subLetter;
  else if (res.tier === 'mailboxParcel') subText = t.subMailboxParcel;
  else if (res.tier === 'mediumParcel') subText = t.subMedium;
  else if (res.tier === 'largeParcel') subText = t.subLarge;
  else subText = t.subOver;
  el('tierSub').textContent = subText;

  const reasonMap = {
    mailbox_letter: t.reasonMailboxLetter,
    mailbox_parcel: t.reasonMailboxParcel,
    medium_dims: t.reasonMediumDims,
    medium_weight: t.reasonMediumWeight,
    large_dims: t.reasonLargeDims,
    large_weight: t.reasonLargeWeight,
    over_dims: t.reasonOverDims,
    over_weight: t.reasonOverWeight,
    over_both: t.reasonOverBoth
  };
  el('reasonLine').textContent = reasonMap[res.reason] || '';

  const minWarn = el('minWarn');
  if (res.belowMinMailbox && res.status === 'mailbox') {
    minWarn.hidden = false;
    minWarn.textContent = t.minSizeWarn;
  } else {
    minWarn.hidden = true;
  }

  const tipBanner = el('tipBanner');
  if (res.tip) {
    tipBanner.hidden = false;
    const tpl = res.tip.kind === 'weight' ? t.tipWeight : res.tip.kind === 'height' ? t.tipHeight : t.tipDim;
    const sav = code === 'nl' ? res.tip.savings.toFixed(2).replace('.', ',') : res.tip.savings.toFixed(2);
    tipBanner.textContent = tpl
      .replace('{excess}', String(res.tip.excess))
      .replace('{unit}', res.tip.unit)
      .replace('{savings}', sav);
  } else {
    tipBanner.hidden = true;
  }

  // Sync numeric inputs
  const syncInput = (id, val) => {
    const node = el(id);
    if (document.activeElement !== node) node.value = String(val);
  };
  syncInput('lenInput', state.lengthCm);
  syncInput('widInput', state.widthCm);
  syncInput('heiInput', state.heightCm);
  syncInput('wtInput', state.weightG);
  el('wtRange').value = String(Math.min(25000, state.weightG));
  el('wtEquiv').textContent = t.weightEquiv.replace('{kg}', (state.weightG / 1000).toFixed(2));

  // Sync active toggle buttons
  for (const btn of document.querySelectorAll('[data-item-type]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.itemType === state.itemType));
  }
  for (const btn of document.querySelectorAll('[data-channel]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.channel === state.channel));
  }
  for (const btn of document.querySelectorAll('[data-year]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.year === state.tariffYear));
  }
  for (const btn of document.querySelectorAll('[data-preset]')) {
    const p = PRESETS[btn.dataset.preset];
    const matched = p && p.lengthCm === state.lengthCm && p.widthCm === state.widthCm &&
      p.heightCm === state.heightCm && p.weightG === state.weightG && p.itemType === state.itemType;
    btn.setAttribute('aria-pressed', String(Boolean(matched)));
  }

  // Breakdown cells
  el('bdSorted').textContent = `${formatDim(res.sorted.L)} × ${formatDim(res.sorted.W)} × ${formatDim(res.sorted.H)} cm`;
  el('bdWeight').textContent = formatWeight(state.weightG);
  el('bdMailbox').textContent = res.alternatives.mailboxParcel !== null
    ? formatEuro(res.alternatives.mailboxParcel, code)
    : t.notEligible;
  el('bdParcel').textContent = res.alternatives.mediumParcel !== null
    ? formatEuro(res.alternatives.mediumParcel, code)
    : (res.alternatives.largeParcel !== null ? formatEuro(res.alternatives.largeParcel, code) : t.notEligible);

  renderDiagram(res);
}

function updateState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  saveState();
  render();
}

// Dimension steppers & inputs
function bindDim(inputId, downId, upId, key, step) {
  el(downId).onclick = () => updateState({ [key]: +(state[key] - step).toFixed(1) });
  el(upId).onclick = () => updateState({ [key]: +(state[key] + step).toFixed(1) });
  el(inputId).oninput = () => {
    const v = Number(el(inputId).value);
    if (Number.isFinite(v) && v > 0) updateState({ [key]: v });
  };
  el(inputId).onblur = () => { el(inputId).value = String(state[key]); };
}

bindDim('lenInput', 'lenDown', 'lenUp', 'lengthCm', 1);
bindDim('widInput', 'widDown', 'widUp', 'widthCm', 1);
bindDim('heiInput', 'heiDown', 'heiUp', 'heightCm', 0.2);

el('wtDown').onclick = () => updateState({ weightG: state.weightG - 50 });
el('wtUp').onclick = () => updateState({ weightG: state.weightG + 50 });
el('wtInput').oninput = () => {
  const v = Number(el('wtInput').value);
  if (Number.isFinite(v) && v >= 1) updateState({ weightG: v });
};
el('wtInput').onblur = () => { el('wtInput').value = String(state.weightG); };
el('wtRange').oninput = () => updateState({ weightG: Number(el('wtRange').value) });

for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => {
    const p = PRESETS[btn.dataset.preset];
    if (p) updateState(p);
  };
}
for (const btn of document.querySelectorAll('[data-item-type]')) {
  btn.onclick = () => updateState({ itemType: btn.dataset.itemType });
}
for (const btn of document.querySelectorAll('[data-channel]')) {
  btn.onclick = () => updateState({ channel: btn.dataset.channel });
}
for (const btn of document.querySelectorAll('[data-year]')) {
  btn.onclick = () => updateState({ tariffYear: btn.dataset.year });
}

el('copySummary').onclick = async () => {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateShipment(state);
  const dims = `${formatDim(res.sorted.L)} × ${formatDim(res.sorted.W)} × ${formatDim(res.sorted.H)}`;
  const text = t.summaryTemplate
    .replace('{year}', state.tariffYear)
    .replace('{dims}', dims)
    .replace('{weight}', String(state.weightG))
    .replace('{tier}', tierLabel(res.tier, t))
    .replace('{price}', formatEuro(res.price, code))
    .replace('{channel}', channelLabel(state.channel, t));
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
      return;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.copied : t.copyFallback);
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

// Global keyboard shortcut '?' to open Help when not typing in an input
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

// Global error boundary fallback
window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
