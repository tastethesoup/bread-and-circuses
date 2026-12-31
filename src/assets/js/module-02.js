import {
  CASES,
  DEFAULTS,
  RANGES,
  balance,
  gpuValue,
  messages,
  roundTo,
  run,
} from "./module-02-spv.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $all = (sel, root = document) => [...root.querySelectorAll(sel)];

const SCENARIO_LABELS = {
  performing: "Contract performs",
  gpu_stress: "Prices fall, no default",
  offtaker_default: "Offtaker defaults",
  operator_ch11: "Operator files Chapter 11",
};

const PERCENT_KEYS = new Set([
  "advance_rate",
  "spv_rate",
  "sponsor_rate",
  "decline_rate",
  "distress_discount",
  "operator_drag",
  "rvg_pct",
]);

function money(value) {
  const n = roundTo(value, 2);
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M`;
}

function ratio(value) {
  return Number.isFinite(value) ? `${roundTo(value, 2).toFixed(2)}x` : "n/a";
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

let state = { ...DEFAULTS };

function showValue(key) {
  return PERCENT_KEYS.has(key) ? +(state[key] * 100).toFixed(4) : state[key];
}

function maxFor(key) {
  if (key === "event_year") return state.loan_term;
  return RANGES[key]?.max;
}

function writeInputs() {
  $all('input[name="spv-scenario"]').forEach((el) => {
    el.checked = el.value === state.scenario;
  });
  const method = $("#spv-dep_method");
  if (method) method.value = state.dep_method;
  for (const key of Object.keys(RANGES)) {
    const number = $(`#spv-${key}`);
    const range = $(`#spv-${key}-range`);
    const shown = showValue(key);
    if (number) {
      number.value = String(shown);
      number.max = String(PERCENT_KEYS.has(key) ? maxFor(key) * 100 : maxFor(key));
    }
    if (range) {
      range.value = String(shown);
      range.max = String(PERCENT_KEYS.has(key) ? maxFor(key) * 100 : maxFor(key));
    }
    const hint = $(`#spv-hint-${key}`);
    if (hint) {
      const spec = RANGES[key];
      const min = PERCENT_KEYS.has(key) ? spec.min * 100 : spec.min;
      const max = PERCENT_KEYS.has(key) ? maxFor(key) * 100 : maxFor(key);
      hint.textContent = `${min} to ${max}`;
    }
  }
  const decline = $("#spv-decline_rate");
  const declineRange = $("#spv-decline_rate-range");
  const life = $("#spv-useful_life");
  const lifeRange = $("#spv-useful_life-range");
  const drag = $("#spv-operator_drag");
  const dragRange = $("#spv-operator_drag-range");
  if (decline) decline.disabled = state.dep_method !== "declining";
  if (declineRange) declineRange.disabled = state.dep_method !== "declining";
  if (life) life.disabled = state.dep_method !== "straight";
  if (lifeRange) lifeRange.disabled = state.dep_method !== "straight";
  if (drag) drag.disabled = state.scenario !== "operator_ch11";
  if (dragRange) dragRange.disabled = state.scenario !== "operator_ch11";
}

function chartWidth(id) {
  const el = document.getElementById(id);
  return Math.min(640, Math.max(300, el?.clientWidth || 640));
}

function waterfallSvg(o) {
  const W = chartWidth("spv-waterfall");
  const H = 230;
  const L = 2;
  const w = W - 4;
  const y = 52;
  const h = 64;
  const b = o.balance_t;
  const cap = $("#spv-waterfall-cap");
  if (b === 0) {
    if (cap) cap.textContent = "No debt is outstanding at the event year.";
    return `<svg viewBox="0 0 ${W} 60" role="img" aria-label="No debt outstanding"><text x="${L}" y="36" font-family="Newsreader, Georgia, serif" font-size="16" fill="#5f594c">Loan repaid. Nothing to recover.</text></svg>`;
  }
  const performing = o.stressed_proceeds === null;
  const parts = performing
    ? [["Contract still paying", b, "#1F6E6C"]]
    : [
        ["Sale proceeds", Math.min(b, o.stressed_proceeds), "#1F6E6C"],
        ["Guarantee", o.rvg_payment, "url(#m02-dots)"],
        ["Lender loss", o.lender_loss, "url(#m02-hatch)"],
      ];
  let x = L;
  const bars = parts
    .filter(([, v]) => v > 0.005)
    .map(([label, v, fill]) => {
      const pw = (v / b) * w;
      const s = `<rect x="${x}" y="${y}" width="${pw}" height="${h}" fill="${fill}" stroke="${label === "Lender loss" ? "#8B2635" : "#1F6E6C"}" stroke-width="2"/>`;
      x += pw;
      return s;
    })
    .join("");
  const legend = parts
    .map(
      ([label, v, fill], i) =>
        `<rect x="${L}" y="${136 + i * 28}" width="18" height="18" fill="${fill}" stroke="${label === "Lender loss" ? "#8B2635" : "#1F6E6C"}"/><text x="${L + 28}" y="${151 + i * 28}" font-family="Newsreader, Georgia, serif" font-size="16" fill="#1b1914">${label}</text><text x="${L + w}" y="${151 + i * 28}" text-anchor="end" font-family="Courier Prime, monospace" font-size="16" fill="#1b1914">${money(v)}</text>`,
    )
    .join("");
  if (cap) {
    cap.textContent = performing
      ? "Debt outstanding at the event year. The contract is performing, so there is no loss waterfall."
      : `How the ${money(b)} claim is met at the event year.`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${parts.map(([l, v]) => `${l} ${money(v)}`).join("; ")}">
    <defs>
      <pattern id="m02-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#EDE0DF"/><line x1="0" y1="0" x2="0" y2="8" stroke="#8B2635" stroke-width="2.4" stroke-opacity=".5"/></pattern>
      <pattern id="m02-dots" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#DBE6E3"/><circle cx="4" cy="4" r="1.6" fill="#1F6E6C"/></pattern>
    </defs>
    <text x="${L}" y="34" font-family="Newsreader, Georgia, serif" font-size="16" font-weight="600" fill="#1b1914">Debt outstanding, year ${o.t}</text>
    <text x="${L + w}" y="34" text-anchor="end" font-family="Courier Prime, monospace" font-size="16" fill="#1b1914">${money(b)}</text>
    ${bars}${legend}</svg>`;
}

function pathsSvg() {
  const W = chartWidth("spv-paths");
  const H = 280;
  const L = 64;
  const R = 16;
  const T = 16;
  const B = 36;
  const n = state.loan_term;
  const top = Math.max(state.gpu_cost, balance(state, 0), 1);
  const X = (t) => L + (t / n) * (W - L - R);
  const Y = (v) => T + (1 - v / top) * (H - T - B);
  const line = (fn) => Array.from({ length: n + 1 }, (_, t) => `${X(t)},${Y(fn(state, t))}`).join(" ");
  const grid = [0, 0.5, 1]
    .map(
      (k) =>
        `<line x1="${L}" x2="${W - R}" y1="${Y(top * k)}" y2="${Y(top * k)}" stroke="#cfc7b3"/><text x="${L - 8}" y="${Y(top * k) + 5}" text-anchor="end" font-family="Courier Prime, monospace" font-size="14" fill="#5f594c">${Math.round(top * k).toLocaleString("en-US")}</text>`,
    )
    .join("");
  const ticks = Array.from(
    { length: n + 1 },
    (_, t) =>
      `<text x="${X(t)}" y="${H - 10}" text-anchor="middle" font-family="Courier Prime, monospace" font-size="14" fill="#5f594c">${t}</text>`,
  ).join("");
  const e = state.event_year;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Debt ${money(balance(state, e))} against GPU value ${money(gpuValue(state, e))} in year ${e}">${grid}${ticks}
    <line x1="${X(e)}" x2="${X(e)}" y1="${T}" y2="${H - B}" stroke="#8B2635" stroke-width="2"/>
    <polyline points="${line(balance)}" fill="none" stroke="#332f27" stroke-width="3.5"/>
    <polyline points="${line(gpuValue)}" fill="none" stroke="#1F6E6C" stroke-width="3.5" stroke-dasharray="8 6"/>
    <circle cx="${X(e)}" cy="${Y(balance(state, e))}" r="5" fill="#332f27"/><circle cx="${X(e)}" cy="${Y(gpuValue(state, e))}" r="5" fill="#1F6E6C"/></svg>`;
}

function render() {
  const o = run(state);
  const tiles = [
    ["Opening debt", money(o.debt0)],
    ["Annual debt service", money(o.annual_debt_service)],
    ["Contract DSCR", ratio(o.dscr_contract)],
    ["LTV at event year", ratio(o.ltv_t)],
    ["Spread gap", `${roundTo(o.spread_gap_bp, 0)} bp`],
    ["First-year interest saving", money(o.annual_interest_saving_yr1)],
    ["Debt at event year", money(o.balance_t)],
    ["GPU value at event year", money(o.gpu_value_t)],
    ["Guarantee payment", money(o.rvg_payment)],
    ["Lender recovery", money(o.lender_recovery)],
    ["Recovery rate", o.recovery_rate === null ? "n/a" : `${(o.recovery_rate * 100).toFixed(1)}%`],
    ["Lender loss", money(o.lender_loss)],
  ];
  if (o.offtake_gap_years > 0) {
    tiles.push(["Offtake gap", `${o.offtake_gap_years} yr`], ["Balance at offtake end", money(o.balance_at_offtake_end)]);
  }
  const tileRoot = $("#spv-tiles");
  if (tileRoot) {
    tileRoot.innerHTML = tiles.map(([k, v]) => `<div class="calc-kpi"><p>${k}</p><p class="key-fig" style="font-size:22px">${v}</p></div>`).join("");
  }
  const msg = $("#spv-messages");
  if (msg) msg.innerHTML = messages(state, o).map((m) => `<p class="fracture">${m}</p>`).join("");
  const water = $("#spv-waterfall");
  if (water) water.innerHTML = waterfallSvg(o);
  const paths = $("#spv-paths");
  if (paths) paths.innerHTML = pathsSvg();
  const live = $("#spv-live");
  if (live) {
    live.textContent = `Year ${o.t}: debt ${money(o.balance_t)}, GPU value ${money(o.gpu_value_t)}, guarantee ${money(o.rvg_payment)}, loss ${money(o.lender_loss)}.`;
  }
}

function update(next, preset = "") {
  state = { ...state, ...next };
  state.event_year = Math.min(state.event_year, state.loan_term);
  const select = $("#spv-preset");
  if (select) select.value = preset;
  writeInputs();
  render();
}

function readField(key, raw) {
  const spec = RANGES[key];
  let v = Number(raw);
  if (!Number.isFinite(v)) return null;
  if (PERCENT_KEYS.has(key)) v = v / 100;
  v = clamp(v, spec.min, maxFor(key));
  if (spec.step === 1 && !PERCENT_KEYS.has(key)) v = Math.round(v);
  return v;
}

function bindField(key) {
  const number = $(`#spv-${key}`);
  const range = $(`#spv-${key}-range`);
  const apply = (raw) => {
    const v = readField(key, raw);
    if (v == null) {
      writeInputs();
      return;
    }
    update({ [key]: v });
  };
  number?.addEventListener("change", () => apply(number.value));
  number?.addEventListener("blur", () => apply(number.value));
  range?.addEventListener("input", () => apply(range.value));
}

function initCalculator() {
  if (!$("#spv-calculator")) return;
  const preset = $("#spv-preset");
  if (preset) {
    preset.insertAdjacentHTML(
      "beforeend",
      CASES.map(([id, label]) => `<option value="${id}">${id}: ${label}</option>`).join(""),
    );
  }
  Object.keys(RANGES).forEach(bindField);
  $all('input[name="spv-scenario"]').forEach((el) => {
    el.addEventListener("change", () => update({ scenario: el.value }));
  });
  $("#spv-dep_method")?.addEventListener("change", (e) => update({ dep_method: e.target.value }));
  preset?.addEventListener("change", (e) => {
    const found = CASES.find(([id]) => id === e.target.value);
    if (found) update({ ...DEFAULTS, ...found[2] }, found[0]);
  });
  $("#spv-reset")?.addEventListener("click", () => update({ ...DEFAULTS }, "V1"));
  window.addEventListener("resize", render);
  update({}, "V1");
}

function initVideos() {
  $all(".video-slot").forEach((slot) => {
    const video = $("video", slot);
    if (!video) return;
    const markMissing = () => {
      slot.classList.add("is-missing");
      const poster = video.getAttribute("poster");
      const fallback = $(".video-fallback", slot);
      if (poster && fallback && !$(".video-poster", fallback)) {
        const img = document.createElement("img");
        img.className = "video-poster";
        img.src = poster;
        img.alt = "Chapter poster frame. Video file is not yet available.";
        fallback.prepend(img);
      }
    };
    video.addEventListener("error", markMissing);
    const source = $("source", video);
    if (source) source.addEventListener("error", markMissing);
    fetch(source?.src || video.currentSrc, { method: "HEAD" })
      .then((res) => {
        if (!res.ok) markMissing();
      })
      .catch(markMissing);
  });
}

function initToggles() {
  $all("[data-m02-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const group = btn.dataset.m02Toggle;
      $all(`[data-m02-toggle="${group}"]`).forEach((other) => {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      $all(`[data-m02-panel="${group}"]`).forEach((panel) => {
        panel.hidden = panel.dataset.m02Value !== btn.dataset.m02Value;
      });
    });
  });
}

function initProblems() {
  $("#toggle-solutions")?.addEventListener("click", () => {
    const items = $all(".worked-solution");
    const open = items.some((el) => !el.open);
    items.forEach((el) => {
      el.open = open;
    });
  });
}

function initPrint() {
  $("#print-brief")?.addEventListener("click", () => window.print());
}

initVideos();
initToggles();
initCalculator();
initProblems();
initPrint();
