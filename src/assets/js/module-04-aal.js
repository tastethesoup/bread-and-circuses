/** AAL Skim and Post-Trigger Waterfall. T and money in $M. Margins in bp. Shares in percent. */

export const DEFAULTS = {
  s: 40,
  f: 325,
  b: 550,
  r: 60,
  t: 200,
};

export const RANGES = {
  s: { min: 5, max: 95, step: 1 },
  f: { min: 0, max: 1000, step: 5 },
  b: { min: 100, max: 1000, step: 5 },
  r: { min: 0, max: 120, step: 1 },
  t: { min: 10, max: 5000, step: 10 },
};

export function roundTo(value, digits) {
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function computeAal(i) {
  const T = i.t;
  const s = i.s / 100;
  const F = T * s;
  const L = T - F;
  const l = L === 0 ? null : (T * i.b - F * i.f) / L;
  const skim = (F * (i.b - i.f)) / 10000;
  const V = T * (i.r / 100);
  const D = Math.min(V, T);
  const FO = Math.min(F, D);
  const LO = D - FO;
  const remainder = Math.max(V - T, 0);
  const ratableFO = T === 0 ? 0 : (F * D) / T;
  const transfer = FO - ratableFO;
  const years = skim > 0 ? transfer / skim : null;
  const foPct = F === 0 ? 0 : (FO / F) * 100;
  const loPct = L === 0 ? 0 : (LO / L) * 100;

  return {
    T,
    F,
    L,
    l,
    skim,
    V,
    D,
    FO,
    LO,
    remainder,
    ratableFO,
    transfer,
    years,
    foPct,
    loPct,
    blocked: l != null && l < 0,
    reverseSkim: i.f > i.b,
    equalMargins: i.f === i.b,
    highLastOut: l != null && l > 2000,
    foImpaired: i.r < i.s,
    overPar: i.r > 100,
  };
}

export function displayAal(raw) {
  return {
    l: raw.l == null ? null : roundTo(raw.l, 2),
    skim: roundTo(raw.skim, 2),
    FO: roundTo(raw.FO, 2),
    foPct: roundTo(raw.foPct, 1),
    LO: roundTo(raw.LO, 2),
    loPct: roundTo(raw.loPct, 1),
    transfer: roundTo(raw.transfer, 2),
    years: raw.years == null ? null : roundTo(raw.years, 1),
    remainder: roundTo(raw.remainder, 2),
  };
}

export const TEST_VECTORS = [
  { id: 1, t: 200, s: 40, f: 325, b: 550, r: 60, l: 700, skim: 1.8, FO: 80, foPct: 100, LO: 40, loPct: 33.3, transfer: 32, years: 17.8 },
  { id: 2, t: 500, s: 25, f: 325, b: 550, r: 60, l: 625, skim: 2.81, FO: 125, foPct: 100, LO: 175, loPct: 46.7, transfer: 50, years: 17.8 },
  { id: 3, t: 200, s: 20, f: 325, b: 550, r: 60, l: 606.25, skim: 0.9, FO: 40, foPct: 100, LO: 80, loPct: 50, transfer: 16, years: 17.8 },
  { id: 4, t: 200, s: 60, f: 325, b: 550, r: 60, l: 887.5, skim: 2.7, FO: 120, foPct: 100, LO: 0, loPct: 0, transfer: 48, years: 17.8 },
  { id: 5, t: 200, s: 40, f: 325, b: 550, r: 45, l: 700, skim: 1.8, FO: 80, foPct: 100, LO: 10, loPct: 8.3, transfer: 44, years: 24.4 },
  { id: 6, t: 200, s: 40, f: 325, b: 550, r: 30, l: 700, skim: 1.8, FO: 60, foPct: 75, LO: 0, loPct: 0, transfer: 36, years: 20 },
  { id: 7, t: 200, s: 40, f: 325, b: 550, r: 110, l: 700, skim: 1.8, FO: 80, foPct: 100, LO: 120, loPct: 100, transfer: 0, years: 0, remainder: 20 },
  { id: 8, t: 200, s: 40, f: 550, b: 550, r: 60, l: 550, skim: 0, FO: 80, foPct: 100, LO: 40, loPct: 33.3, transfer: 32, years: null },
  { id: 9, t: 200, s: 40, f: 600, b: 550, r: 60, l: 516.67, skim: -0.4, FO: 80, foPct: 100, LO: 40, loPct: 33.3, transfer: 32, years: "hidden" },
];

export function runVector(vector) {
  return displayAal(computeAal(vector));
}
