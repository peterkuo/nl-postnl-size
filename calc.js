'use strict';

const LIMITS = Object.freeze({
  mailbox: Object.freeze({ maxL: 38.0, maxW: 26.5, maxH: 3.2, minL: 14.0, minW: 9.0, maxG: 2000 }),
  medium: Object.freeze({ maxL: 100.0, maxW: 50.0, maxH: 50.0, maxG: 10000 }),
  large: Object.freeze({ maxL: 176.0, maxW: 78.0, maxH: 58.0, maxG: 23000 })
});

// PostNL domestic (NL) consumer tariff schedules (2025 & 2026 reference constants).
const RATES = Object.freeze({
  '2026': Object.freeze({
    letter20: 1.40,
    letter50: 2.80,
    letter350: 4.35,
    letter2000: 5.50,
    mailboxParcel: Object.freeze({ online_home: 4.55, online_point: 4.55, counter: 5.85 }),
    mediumParcel: Object.freeze({ online_home: 7.45, online_point: 6.95, counter: 8.75 }),
    largeParcel: Object.freeze({ online_home: 17.45, online_point: 16.95, counter: 18.75 })
  }),
  '2025': Object.freeze({
    letter20: 1.21,
    letter50: 2.42,
    letter350: 3.92,
    letter2000: 5.15,
    mailboxParcel: Object.freeze({ online_home: 4.25, online_point: 4.25, counter: 5.25 }),
    mediumParcel: Object.freeze({ online_home: 6.95, online_point: 6.45, counter: 8.25 }),
    largeParcel: Object.freeze({ online_home: 14.50, online_point: 14.00, counter: 15.80 })
  })
});

const PRESETS = Object.freeze({
  c5: Object.freeze({ lengthCm: 22.9, widthCm: 16.2, heightCm: 0.5, weightG: 18, itemType: 'documents' }),
  c4: Object.freeze({ lengthCm: 32.4, widthCm: 22.9, heightCm: 1.5, weightG: 120, itemType: 'documents' }),
  mailbox: Object.freeze({ lengthCm: 35.0, widthCm: 25.0, heightCm: 3.0, weightG: 450, itemType: 'goods' }),
  medium: Object.freeze({ lengthCm: 40.0, widthCm: 30.0, heightCm: 20.0, weightG: 2500, itemType: 'goods' }),
  large: Object.freeze({ lengthCm: 110.0, widthCm: 40.0, heightCm: 30.0, weightG: 12000, itemType: 'goods' })
});

function clampNum(value, min, max, fallback, decimals = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.min(max, Math.max(min, num));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

function normalizeConfig(raw = {}) {
  return {
    schemaVersion: 1,
    lengthCm: clampNum(raw.lengthCm, 1, 250, 35.0, 1),
    widthCm: clampNum(raw.widthCm, 1, 150, 25.0, 1),
    heightCm: clampNum(raw.heightCm, 0.1, 150, 3.0, 1),
    weightG: Math.round(clampNum(raw.weightG, 1, 30000, 450, 0)),
    itemType: raw.itemType === 'documents' ? 'documents' : 'goods',
    channel: ['online_home', 'online_point', 'counter'].includes(raw.channel) ? raw.channel : 'online_home',
    tariffYear: raw.tariffYear === '2025' ? '2025' : '2026'
  };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function evaluateShipment(rawConfig) {
  const config = normalizeConfig(rawConfig);
  const rates = RATES[config.tariffYear];
  const sorted = [config.lengthCm, config.widthCm, config.heightCm].sort((a, b) => b - a);
  const [L, W, H] = sorted;
  const g = config.weightG;

  const belowMinMailbox = L < LIMITS.mailbox.minL || W < LIMITS.mailbox.minW;
  const fitsMailboxDims = L <= LIMITS.mailbox.maxL && W <= LIMITS.mailbox.maxW && H <= LIMITS.mailbox.maxH;
  const fitsMailbox = fitsMailboxDims && g <= LIMITS.mailbox.maxG;

  const fitsMediumDims = L <= LIMITS.medium.maxL && W <= LIMITS.medium.maxW && H <= LIMITS.medium.maxH;
  const fitsMedium = fitsMediumDims && g <= LIMITS.medium.maxG;

  const fitsLargeDims = L <= LIMITS.large.maxL && W <= LIMITS.large.maxW && H <= LIMITS.large.maxH;
  const fitsLarge = fitsLargeDims && g <= LIMITS.large.maxG;

  const mailboxPrice = rates.mailboxParcel[config.channel];
  const mediumPrice = rates.mediumParcel[config.channel];
  const largePrice = rates.largeParcel[config.channel];

  let letterRate = null;
  let letterTier = null;
  let stamps = 0;
  if (fitsMailbox && config.itemType === 'documents') {
    if (g <= 20) {
      letterRate = rates.letter20;
      letterTier = 'letter20';
      stamps = 1;
    } else if (g <= 50) {
      letterRate = rates.letter50;
      letterTier = 'letter50';
      stamps = 2;
    } else if (g <= 350) {
      letterRate = rates.letter350;
      letterTier = 'letter350';
    } else {
      letterRate = rates.letter2000;
      letterTier = 'letter2000';
    }
  }

  let tier = 'over';
  let status = 'over';
  let price = null;
  let reason = 'over_both';
  let maxDims = LIMITS.large;
  let maxWeightG = LIMITS.large.maxG;

  if (fitsMailbox) {
    status = 'mailbox';
    maxDims = LIMITS.mailbox;
    maxWeightG = LIMITS.mailbox.maxG;
    if (config.itemType === 'documents') {
      tier = letterTier;
      price = letterRate;
      reason = 'mailbox_letter';
    } else {
      tier = 'mailboxParcel';
      price = mailboxPrice;
      reason = 'mailbox_parcel';
    }
  } else if (fitsMedium) {
    tier = 'mediumParcel';
    status = 'medium';
    price = mediumPrice;
    maxDims = LIMITS.medium;
    maxWeightG = LIMITS.medium.maxG;
    reason = !fitsMailboxDims ? 'medium_dims' : 'medium_weight';
  } else if (fitsLarge) {
    tier = 'largeParcel';
    status = 'large';
    price = largePrice;
    maxDims = LIMITS.large;
    maxWeightG = LIMITS.large.maxG;
    reason = !fitsMediumDims ? 'large_dims' : 'large_weight';
  } else {
    tier = 'over';
    status = 'over';
    price = null;
    if (!fitsLargeDims && g > LIMITS.large.maxG) reason = 'over_both';
    else if (!fitsLargeDims) reason = 'over_dims';
    else reason = 'over_weight';
  }

  // Compute nearest helpful threshold optimization hint (if close to saving money)
  let tip = null;
  if (tier === 'letter50' && g <= 30) {
    tip = { kind: 'weight', excess: g - 20, unit: 'g', targetTier: 'letter20', savings: +(price - rates.letter20).toFixed(2) };
  } else if (tier === 'letter350' && g <= 75) {
    tip = { kind: 'weight', excess: g - 50, unit: 'g', targetTier: 'letter50', savings: +(price - rates.letter50).toFixed(2) };
  } else if (tier === 'letter2000' && g <= 420) {
    tip = { kind: 'weight', excess: g - 350, unit: 'g', targetTier: 'letter350', savings: +(price - rates.letter350).toFixed(2) };
  } else if (tier === 'mediumParcel' && g <= LIMITS.mailbox.maxG && L <= LIMITS.mailbox.maxL && W <= LIMITS.mailbox.maxW && H > LIMITS.mailbox.maxH && H <= 5.0) {
    const targetPrice = config.itemType === 'documents'
      ? (g <= 20 ? rates.letter20 : g <= 50 ? rates.letter50 : g <= 350 ? rates.letter350 : rates.letter2000)
      : mailboxPrice;
    tip = { kind: 'height', excess: round1(H - LIMITS.mailbox.maxH), unit: 'cm', targetTier: 'mailbox', savings: +(price - targetPrice).toFixed(2) };
  } else if (tier === 'largeParcel') {
    const overW = g > LIMITS.medium.maxG ? g - LIMITS.medium.maxG : 0;
    const overL = L > LIMITS.medium.maxL ? round1(L - LIMITS.medium.maxL) : 0;
    const overWdim = W > LIMITS.medium.maxW ? round1(W - LIMITS.medium.maxW) : 0;
    const overHdim = H > LIMITS.medium.maxH ? round1(H - LIMITS.medium.maxH) : 0;
    const maxDimOver = Math.max(overL, overWdim, overHdim);
    if (overW > 0 && overW <= 1500 && maxDimOver === 0) {
      tip = { kind: 'weight', excess: overW, unit: 'g', targetTier: 'mediumParcel', savings: +(price - mediumPrice).toFixed(2) };
    } else if (overW === 0 && maxDimOver > 0 && maxDimOver <= 15) {
      tip = { kind: 'dim', excess: maxDimOver, unit: 'cm', targetTier: 'mediumParcel', savings: +(price - mediumPrice).toFixed(2) };
    }
  }

  return {
    config,
    sorted: { L, W, H },
    belowMinMailbox,
    fitsMailboxDims,
    fitsMailbox,
    fitsMediumDims,
    fitsMedium,
    fitsLargeDims,
    fitsLarge,
    tier,
    status,
    price,
    stamps,
    reason,
    tip,
    maxDims,
    maxWeightG,
    alternatives: {
      mailboxLetter: fitsMailbox && config.itemType === 'documents' ? letterRate : null,
      mailboxParcel: fitsMailbox ? mailboxPrice : null,
      mediumParcel: fitsMedium ? mediumPrice : null,
      largeParcel: fitsLarge ? largePrice : null
    }
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LIMITS,
    RATES,
    PRESETS,
    normalizeConfig,
    evaluateShipment
  };
}
