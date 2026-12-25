/** SPV / synthetic-IG residual-value loss waterfall. ILLUSTRATIVE. USD millions. */

export const DEFAULTS = Object.freeze({
  gpu_cost: 5000,
  advance_rate: 0.8,
  loan_term: 6,
  spv_rate: 0.074,
  sponsor_rate: 0.15,
  dep_method: "declining",
  decline_rate: 0.3,
  useful_life: 6,
  offtake_term: 6,
  offtake_cf: 1000,
  rvg_cap: 600,
  rvg_pct: 0.725,
  scenario: "performing",
  event_year: 3,
  distress_discount: 0.25,
  operator_drag: 0.05,
});

export const SCENARIOS = ["performing", "gpu_stress", "offtaker_default", "operator_ch11"];

export const RANGES = {
  gpu_cost: { min: 100, max: 50000, step: 100 },
  advance_rate: { min: 0.1, max: 1, step: 0.01 },
  loan_term: { min: 1, max: 10, step: 1 },
  spv_rate: { min: 0, max: 0.2, step: 0.001 },
  sponsor_rate: { min: 0, max: 0.3, step: 0.001 },
  offtake_term: { min: 1, max: 10, step: 1 },
  offtake_cf: { min: 0, max: 20000, step: 10 },
  event_year: { min: 1, max: 10, step: 1 },
  decline_rate: { min: 0, max: 0.9, step: 0.01 },
  useful_life: { min: 1, max: 15, step: 1 },
  distress_discount: { min: 0, max: 0.9, step: 0.01 },
  operator_drag: { min: 0, max: 0.1, step: 0.01 },
  rvg_pct: { min: 0, max: 1, step: 0.005 },
  rvg_cap: { min: 0, max: 50000, step: 10 },
};

export function roundTo(value, digits) {
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const debt0 = (x) => x.advance_rate * x.gpu_cost;

export function debtService(x) {
  const d = debt0(x);
  return x.spv_rate === 0 ? d / x.loan_term : (d * x.spv_rate) / (1 - (1 + x.spv_rate) ** -x.loan_term);
}

export function balance(x, t) {
  const d = debt0(x);
  if (t <= 0) return d;
  if (t >= x.loan_term) return 0;
  const p = debtService(x);
  if (x.spv_rate === 0) return d - p * t;
  const g = (1 + x.spv_rate) ** t;
  return d * g - (p * (g - 1)) / x.spv_rate;
}

export function gpuValue(x, t) {
  if (x.dep_method === "declining") return x.gpu_cost * (1 - x.decline_rate) ** t;
  if (x.dep_method === "straight") return x.gpu_cost * Math.max(0, 1 - t / x.useful_life);
  throw new Error(`Unknown dep_method: ${x.dep_method}`);
}

export function run(input) {
  const x = { ...DEFAULTS, ...input };
  if (!SCENARIOS.includes(x.scenario)) throw new Error(`Unknown scenario: ${x.scenario}`);
  const t = x.event_year;
  const d = debt0(x);
  const p = debtService(x);
  const b = balance(x, t);
  const v = gpuValue(x, t);
  const out = {
    debt0: d,
    annual_debt_service: p,
    t,
    balance_t: b,
    gpu_value_t: v,
    ltv_t: v > 0 ? b / v : Infinity,
    dscr_contract: t <= x.offtake_term ? x.offtake_cf / p : 0,
    spread_gap_bp: (x.sponsor_rate - x.spv_rate) * 10000,
    annual_interest_saving_yr1: (x.sponsor_rate - x.spv_rate) * d,
    stressed_proceeds: null,
    rvg_payment: 0,
    lender_recovery: b,
    lender_loss: 0,
    recovery_rate: b > 0 ? 1 : null,
    rvg_triggered: false,
    rvg_pays: false,
    offtake_gap_years: Math.max(0, x.loan_term - x.offtake_term),
    balance_at_offtake_end: x.offtake_term < x.loan_term ? balance(x, x.offtake_term) : 0,
  };
  if (x.scenario === "performing") return out;

  const haircut = x.distress_discount + (x.scenario === "operator_ch11" ? x.operator_drag : 0);
  const proceeds = v * (1 - haircut);
  const isDefault = x.scenario === "offtaker_default" || x.scenario === "operator_ch11";
  out.stressed_proceeds = proceeds;
  out.rvg_triggered = isDefault && b - proceeds > 0;
  if (out.rvg_triggered) out.rvg_payment = Math.min(x.rvg_cap, Math.max(0, x.rvg_pct * b - proceeds));
  out.rvg_pays = out.rvg_payment > 0;
  out.lender_recovery = Math.min(b, proceeds + out.rvg_payment);
  out.lender_loss = b - out.lender_recovery;
  out.recovery_rate = b > 0 ? out.lender_recovery / b : null;
  return out;
}

export function messages(input, o) {
  const x = { ...DEFAULTS, ...input };
  const m = [];
  if (o.balance_t === 0) m.push("The loan is fully repaid.");
  if (x.scenario === "performing" && o.balance_t > o.gpu_value_t) {
    m.push("Lenders are under-secured, but no loss occurs while the contract pays.");
  }
  if (x.scenario === "gpu_stress") {
    m.push("Liquidation mark. The guarantee does not pay without a default, and nothing forces a sale while the contract performs.");
  }
  if (x.scenario === "operator_ch11") {
    m.push("Assumes the operator is also the lessee named in the guarantee. If it is not, its filing does not trigger payment.");
  }
  if (o.rvg_triggered && !o.rvg_pays) {
    m.push("The default trigger is met, but sale proceeds already exceed the guaranteed percentage of the debt. The guarantee pays nothing.");
  }
  if (o.rvg_triggered && x.rvg_pct * o.balance_t - o.stressed_proceeds > x.rvg_cap) {
    m.push("The cap binds. Lenders absorb the amount above it.");
  }
  if (o.offtake_gap_years > 0) {
    m.push("The contract ends before the loan. The remaining balance depends on a new contract or on resale value.");
  }
  if (x.scenario === "performing" && x.event_year > x.offtake_term) {
    m.push('The contract has ended by this year. Read the zero loss as "no event assumed", not as contract support.');
  }
  return m;
}

export const CASES = [
  ["V1", "Performing, year 3", {}],
  ["V2", "Prices fall, no default, year 3", { scenario: "gpu_stress" }],
  ["V3", "Offtaker default, year 3", { scenario: "offtaker_default" }],
  ["V4", "Operator Chapter 11, year 3", { scenario: "operator_ch11" }],
  ["V5", "Offtaker default, year 5", { scenario: "offtaker_default", event_year: 5 }],
  ["V6", "Offtaker default, cap 200", { scenario: "offtaker_default", rvg_cap: 200 }],
  ["V7", "Offtake term 4, performing", { offtake_term: 4 }],
  ["V8", "Straight-line, offtaker default", { scenario: "offtaker_default", dep_method: "straight" }],
  ["V9", "90% advance, default in year 2", { scenario: "offtaker_default", advance_rate: 0.9, event_year: 2 }],
  ["V10", "Offtaker default, 85% guarantee", { scenario: "offtaker_default", rvg_pct: 0.85 }],
  ["V11", "Offtaker default at maturity", { scenario: "offtaker_default", event_year: 6 }],
];

export const TEST_VECTORS = [
  {
    id: "V1",
    inputs: {},
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: null,
    rvg_payment: 0,
    lender_recovery: 2213.36,
    lender_loss: 0,
    recovery_rate: 1,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V2",
    inputs: { scenario: "gpu_stress" },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 1286.25,
    rvg_payment: 0,
    lender_recovery: 1286.25,
    lender_loss: 927.11,
    recovery_rate: 0.58,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V3",
    inputs: { scenario: "offtaker_default" },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 1286.25,
    rvg_payment: 318.43,
    lender_recovery: 1604.68,
    lender_loss: 608.67,
    recovery_rate: 0.72,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V4",
    inputs: { scenario: "operator_ch11" },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 1200.5,
    rvg_payment: 404.18,
    lender_recovery: 1604.68,
    lender_loss: 608.67,
    recovery_rate: 0.72,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V5",
    inputs: { scenario: "offtaker_default", event_year: 5 },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 791.04,
    gpu_value_t: 840.35,
    ltv_t: 0.94,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 630.26,
    rvg_payment: 0,
    lender_recovery: 630.26,
    lender_loss: 160.77,
    recovery_rate: 0.8,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V6",
    inputs: { scenario: "offtaker_default", rvg_cap: 200 },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 1286.25,
    rvg_payment: 200,
    lender_recovery: 1486.25,
    lender_loss: 727.11,
    recovery_rate: 0.67,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V7",
    inputs: { offtake_term: 4 },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: null,
    rvg_payment: 0,
    lender_recovery: 2213.36,
    lender_loss: 0,
    recovery_rate: 1,
    offtake_gap_years: 2,
    balance_at_offtake_end: 1527.57,
  },
  {
    id: "V8",
    inputs: { scenario: "offtaker_default", dep_method: "straight" },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 2500,
    ltv_t: 0.89,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 1875,
    rvg_payment: 0,
    lender_recovery: 1875,
    lender_loss: 338.36,
    recovery_rate: 0.85,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V9",
    inputs: { scenario: "offtaker_default", advance_rate: 0.9, event_year: 2 },
    debt0: 4500,
    annual_debt_service: 955.77,
    balance_t: 3208.37,
    gpu_value_t: 2450,
    ltv_t: 1.31,
    dscr_contract: 1.05,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 342,
    stressed_proceeds: 1837.5,
    rvg_payment: 488.57,
    lender_recovery: 2326.07,
    lender_loss: 882.3,
    recovery_rate: 0.72,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V10",
    inputs: { scenario: "offtaker_default", rvg_pct: 0.85 },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 2213.36,
    gpu_value_t: 1715,
    ltv_t: 1.29,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 1286.25,
    rvg_payment: 595.1,
    lender_recovery: 1881.35,
    lender_loss: 332,
    recovery_rate: 0.85,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
  {
    id: "V11",
    inputs: { scenario: "offtaker_default", event_year: 6 },
    debt0: 4000,
    annual_debt_service: 849.57,
    balance_t: 0,
    gpu_value_t: 588.24,
    ltv_t: 0,
    dscr_contract: 1.18,
    spread_gap_bp: 760,
    annual_interest_saving_yr1: 304,
    stressed_proceeds: 441.18,
    rvg_payment: 0,
    lender_recovery: 0,
    lender_loss: 0,
    recovery_rate: null,
    offtake_gap_years: 0,
    balance_at_offtake_end: 0,
  },
];

export function runVector(vector) {
  return run({ ...DEFAULTS, ...vector.inputs });
}
