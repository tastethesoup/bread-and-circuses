/** Insurance Spread & FABN Leverage Bridge. Rates in percent. Dollars in $ millions. */

export const AVG_NET_ASSETS = 318291;

export const DEFAULTS = {
  nier: 5.38,
  fee: 0.05,
  cof: 4.05,
  opex: 0.13,
  fin: 0.19,
  creditLoss: 0,
  leverage: 14.8,
  ticket: 500,
  refiShare: 0,
  refiShock: 0,
  avgNetAssets: AVG_NET_ASSETS,
};

export const RANGES = {
  nier: { min: 3, max: 8, step: 0.01 },
  fee: { min: 0, max: 0.2, step: 0.01 },
  cof: { min: 2, max: 7, step: 0.01 },
  opex: { min: 0, max: 0.5, step: 0.01 },
  fin: { min: 0, max: 0.5, step: 0.01 },
  creditLoss: { min: 0, max: 2, step: 0.01 },
  leverage: { min: 8, max: 20, step: 0.1 },
  ticket: { min: 100, max: 2000, step: 50 },
  refiShare: { min: 0, max: 100, step: 1 },
  refiShockBp: { min: 0, max: 300, step: 5 },
};

export function bridge(i) {
  const nis = i.nier + i.fee - i.cof;
  const net = nis - i.opex - i.fin - i.creditLoss - (i.refiShare / 100) * i.refiShock;
  return {
    nis,
    net,
    sreAnnual: (i.avgNetAssets * net) / 100,
    roe: net * i.leverage,
    ticketAnnual: (i.ticket * net) / 100,
    breakEvenCof: i.cof + net,
  };
}

export function roundTo(value, digits) {
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function displayOutputs(raw) {
  return {
    nis: roundTo(raw.nis, 2),
    net: roundTo(raw.net, 2),
    sreAnnual: roundTo(raw.sreAnnual, 0),
    roe: roundTo(raw.roe, 1),
    ticketAnnual: roundTo(raw.ticketAnnual, 2),
    breakEvenCof: roundTo(raw.breakEvenCof, 2),
  };
}

export const TEST_VECTORS = [
  { id: "A", override: {}, nis: 1.38, net: 1.06, sreAnnual: 3374, roe: 15.7, ticketAnnual: 5.3, breakEvenCof: 5.11 },
  { id: "B", override: { cof: 4.15 }, nis: 1.28, net: 0.96, sreAnnual: 3056, roe: 14.2, ticketAnnual: 4.8, breakEvenCof: 5.11 },
  { id: "C", override: { nier: 5.28 }, nis: 1.28, net: 0.96, sreAnnual: 3056, roe: 14.2, ticketAnnual: 4.8, breakEvenCof: 5.01 },
  { id: "D", override: { creditLoss: 0.25 }, nis: 1.38, net: 0.81, sreAnnual: 2578, roe: 12.0, ticketAnnual: 4.05, breakEvenCof: 4.86 },
  { id: "E", override: { leverage: 10.0 }, nis: 1.38, net: 1.06, sreAnnual: 3374, roe: 10.6, ticketAnnual: 5.3, breakEvenCof: 5.11 },
  { id: "F", override: { leverage: 11.3 }, nis: 1.38, net: 1.06, sreAnnual: 3374, roe: 12.0, ticketAnnual: 5.3, breakEvenCof: 5.11 },
  { id: "G", override: { cof: 4.7 }, nis: 0.73, net: 0.41, sreAnnual: 1305, roe: 6.1, ticketAnnual: 2.05, breakEvenCof: 5.11 },
  { id: "H", override: { refiShare: 5, refiShock: 1.0 }, nis: 1.38, net: 1.01, sreAnnual: 3215, roe: 14.9, ticketAnnual: 5.05, breakEvenCof: 5.06 },
  { id: "I", override: { refiShare: 100, refiShock: 1.0 }, nis: 1.38, net: 0.06, sreAnnual: 191, roe: 0.9, ticketAnnual: 0.3, breakEvenCof: 4.11 },
  { id: "J", override: { cof: 5.3 }, nis: 0.13, net: -0.19, sreAnnual: -605, roe: -2.8, ticketAnnual: -0.95, breakEvenCof: 5.11 },
];

export function runVector(vector) {
  const inputs = { ...DEFAULTS, ...vector.override };
  return displayOutputs(bridge(inputs));
}
