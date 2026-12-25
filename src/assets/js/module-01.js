import {
  DEFAULTS,
  RANGES,
  bridge,
  displayOutputs,
  roundTo,
} from "./module-01-bridge.js";

const MINUS = "\u2212";

function $(sel, root = document) {
  return root.querySelector(sel);
}

function $all(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

function formatPct(value, digits = 2) {
  const n = roundTo(value, digits);
  const abs = Math.abs(n).toFixed(digits);
  return `${n < 0 ? MINUS : ""}${abs}%`;
}

function formatNum(value, digits = 2) {
  const n = roundTo(value, digits);
  const abs = Math.abs(n).toFixed(digits);
  return `${n < 0 ? MINUS : ""}${abs}`;
}

function formatMoneyM(value) {
  const n = roundTo(value, 0);
  const abs = Math.abs(n).toLocaleString("en-US");
  return `${n < 0 ? MINUS : ""}$${abs}M`;
}

function formatTicket(value) {
  const n = roundTo(value, 2);
  const abs = Math.abs(n).toFixed(2);
  return `${n < 0 ? MINUS : ""}$${abs}M`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function readInputs() {
  const inputs = { ...DEFAULTS };
  for (const key of Object.keys(RANGES)) {
    if (key === "refiShockBp") continue;
    const field = document.getElementById(`calc-${key}`);
    if (field) inputs[key] = Number(field.value);
  }
  const shockBp = document.getElementById("calc-refiShockBp");
  inputs.refiShock = shockBp ? Number(shockBp.value) / 100 : 0;
  inputs.avgNetAssets = DEFAULTS.avgNetAssets;
  return inputs;
}

function writeField(key, value) {
  const number = document.getElementById(`calc-${key}`);
  const range = document.getElementById(`calc-${key}-range`);
  if (number) number.value = String(value);
  if (range) range.value = String(value);
}

function serializeState(inputs, basis) {
  const params = new URLSearchParams();
  params.set("basis", basis);
  for (const key of ["nier", "fee", "cof", "opex", "fin", "creditLoss", "leverage", "ticket", "refiShare"]) {
    if (inputs[key] !== DEFAULTS[key]) params.set(key, String(inputs[key]));
  }
  const shockBp = roundTo(inputs.refiShock * 100, 0);
  if (shockBp !== 0) params.set("refiShockBp", String(shockBp));
  const next = `${location.pathname}${params.toString() ? `?${params}` : ""}${location.hash}`;
  history.replaceState(null, "", next);
}

function applyQuery() {
  const params = new URLSearchParams(location.search);
  for (const key of Object.keys(RANGES)) {
    if (!params.has(key) && !(key === "refiShockBp" && params.has("refiShock"))) continue;
    const raw = params.get(key) ?? (key === "refiShockBp" ? String(Number(params.get("refiShock")) * 100) : null);
    if (raw == null) continue;
    const range = RANGES[key];
    const value = clamp(Number(raw), range.min, range.max);
    writeField(key, value);
  }
  return params.get("basis") === "gross" ? "gross" : "net";
}

function updateDefaultsHints(inputs) {
  $all("[data-default-for]").forEach((el) => {
    const key = el.getAttribute("data-default-for");
    const current = key === "refiShockBp" ? roundTo(inputs.refiShock * 100, 0) : inputs[key];
    const reported = key === "refiShockBp" ? 0 : DEFAULTS[key];
    el.hidden = current === reported;
  });
}

let liveTimer = 0;

function announce(text) {
  const live = $("#calc-live");
  if (!live) return;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    live.textContent = text;
  }, 500);
}

function renderCalculator(basis) {
  const inputs = readInputs();
  const raw = bridge(inputs);
  const out = displayOutputs(raw);
  const stressed = inputs.creditLoss > 0 || inputs.refiShare * inputs.refiShock > 0;
  const negative = out.net < 0;

  const nisEl = $("#out-nis");
  const netEl = $("#out-net");
  const sreEl = $("#out-sre");
  const roeEl = $("#out-roe");
  const ticketEl = $("#out-ticket");
  const beEl = $("#out-be");
  const sreLabel = $("#out-sre-label");
  const waterfall = $("#out-waterfall");
  const badge = $("#neg-badge");

  if (nisEl) nisEl.textContent = formatPct(out.nis);
  if (netEl) {
    netEl.textContent = `${formatPct(out.net)} · ${formatNum(out.net * 100, 0)} bp`;
    netEl.classList.toggle("neg", negative);
  }
  if (sreEl) {
    sreEl.textContent = formatMoneyM(out.sreAnnual);
    sreEl.classList.toggle("neg", out.sreAnnual < 0);
  }
  if (roeEl) {
    roeEl.textContent = formatPct(out.roe, 1);
    roeEl.classList.toggle("neg", out.roe < 0);
  }
  if (ticketEl) ticketEl.textContent = `${formatTicket(out.ticketAnnual)} a year`;
  if (beEl) beEl.textContent = formatPct(out.breakEvenCof);
  if (sreLabel) sreLabel.textContent = stressed ? "SRE after illustrative losses" : "Annual SRE";
  if (badge) badge.hidden = !negative;
  if (waterfall) {
    waterfall.textContent = `${formatNum(inputs.nier)} + ${formatNum(inputs.fee)} ${MINUS} ${formatNum(inputs.cof)} = ${formatNum(out.nis)} ${MINUS} ${formatNum(inputs.opex)} ${MINUS} ${formatNum(inputs.fin)}${inputs.creditLoss ? ` ${MINUS} ${formatNum(inputs.creditLoss)}` : ""}${inputs.refiShare && inputs.refiShock ? ` ${MINUS} ${formatNum((inputs.refiShare / 100) * inputs.refiShock)}` : ""} = ${formatNum(out.net)}`;
  }

  const grossNote = $("#gross-note");
  if (grossNote) grossNote.hidden = basis !== "gross";
  const assets = $("#calc-assets");
  const reserves = $("#calc-reserves");
  if (assets) assets.textContent = basis === "gross" ? "$423.7B GROSS" : "$322.5B NET";
  if (reserves) reserves.textContent = basis === "gross" ? "$393.3B GROSS" : "$298.1B NET";

  updateDefaultsHints(inputs);
  serializeState(inputs, basis);
  announce(`Net spread ${formatPct(out.net)}. ${stressed ? "SRE after illustrative losses" : "Annual SRE"} ${formatMoneyM(out.sreAnnual)}. Return ${formatPct(out.roe, 1)}.`);
}

function bindPaired(key) {
  const number = document.getElementById(`calc-${key}`);
  const range = document.getElementById(`calc-${key}-range`);
  const spec = RANGES[key];
  if (!number || !range || !spec) return;

  const sync = (from) => {
    const value = Number(from.value);
    number.value = String(value);
    range.value = String(value);
    renderCalculator(document.body.dataset.calcBasis || "net");
  };

  range.addEventListener("input", () => sync(range));
  number.addEventListener("input", () => {
    range.value = number.value;
    renderCalculator(document.body.dataset.calcBasis || "net");
  });
  number.addEventListener("blur", () => {
    const clamped = clamp(Number(number.value), spec.min, spec.max);
    if (Number(number.value) !== clamped) {
      number.value = String(clamped);
      const msg = $(`#clamp-${key}`);
      if (msg) msg.textContent = `Clamped to ${spec.min} to ${spec.max}.`;
    }
    sync(number);
  });
  number.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const dir = event.key === "ArrowUp" ? 1 : -1;
    const step = spec.step * (event.shiftKey ? 10 : 1);
    number.value = String(clamp(roundTo(Number(number.value) + dir * step, 4), spec.min, spec.max));
    sync(number);
  });
}

function initCalculator() {
  if (!$("#spread-calc")) return;
  const basis = applyQuery();
  document.body.dataset.calcBasis = basis;
  $all("button[data-calc-basis]").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.calcBasis === basis ? "true" : "false");
    btn.addEventListener("click", () => {
      document.body.dataset.calcBasis = btn.dataset.calcBasis;
      $all("button[data-calc-basis]").forEach((other) => {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      renderCalculator(btn.dataset.calcBasis);
    });
  });

  Object.keys(RANGES).forEach(bindPaired);

  $all("[data-leverage-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      writeField("leverage", Number(btn.dataset.leveragePreset));
      renderCalculator(document.body.dataset.calcBasis || "net");
    });
  });

  $("#calc-reset")?.addEventListener("click", () => {
    writeField("nier", DEFAULTS.nier);
    writeField("fee", DEFAULTS.fee);
    writeField("cof", DEFAULTS.cof);
    writeField("opex", DEFAULTS.opex);
    writeField("fin", DEFAULTS.fin);
    writeField("creditLoss", DEFAULTS.creditLoss);
    writeField("leverage", DEFAULTS.leverage);
    writeField("ticket", DEFAULTS.ticket);
    writeField("refiShare", DEFAULTS.refiShare);
    writeField("refiShockBp", 0);
    $all("[id^='clamp-']").forEach((el) => {
      el.textContent = "";
    });
    renderCalculator(document.body.dataset.calcBasis || "net");
  });

  renderCalculator(basis);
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

function setPressed(group, active) {
  $all(group).forEach((btn) => {
    btn.setAttribute("aria-pressed", btn === active ? "true" : "false");
  });
}

function initBalanceSheet() {
  const panel = $("#v11");
  if (!panel) return;
  $all("[data-bs-basis]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gross = btn.dataset.bsBasis === "gross";
      panel.classList.toggle("is-gross", gross);
      setPressed("[data-bs-basis]", btn);
      $all(".gross-only", panel).forEach((el) => {
        el.style.display = gross ? "" : "none";
      });
    });
  });
  $all(".gross-only", panel).forEach((el) => {
    el.style.display = "none";
  });

  const tip = $("#v11-tooltip");
  $all("[data-tip]", panel).forEach((block) => {
    const show = () => {
      if (tip) tip.textContent = block.getAttribute("data-tip");
    };
    block.addEventListener("mouseenter", show);
    block.addEventListener("focus", show);
  });
}

const FABN_QUOTES = {
  1: "Arrow 1: Athene Global Funding issues senior secured notes of a series to institutional noteholders. Program limit $45,000,000,000. Offering memorandum May 18, 2026 (S9). The trust is not a subsidiary or affiliate of AAIA or Athene Holding.",
  2: "Arrow 2: Noteholders pay cash to the Delaware trust. Series 2026-1: $90,000,000 of 4.710% notes due November 11, 2030 (S10). Companion Series 2026-2 is due December 11, 2030 (S11). Noteholders have no put right.",
  3: "Arrow 3: The trust uses net proceeds to purchase a funding agreement from AAIA. Series 2026-1 is Funding Agreement No. 93 (S10). Noteholders have no direct right of action against AAIA.",
  4: "Arrow 4: AAIA invests the cash in its general account under its investment policies. Return path: AAIA pays funding-agreement interest and principal to the trust; the trust pays the noteholders.",
};

function initFabn() {
  const drawer = $("#clause-drawer");
  const body = $("#clause-drawer-body");
  $all("[data-fabn-arrow]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!drawer || !body) return;
      body.textContent = FABN_QUOTES[btn.dataset.fabnArrow] || "";
      drawer.classList.add("is-open");
      drawer.hidden = false;
      $("#clause-drawer-close")?.focus();
    });
  });
  const closeDrawer = () => {
    drawer?.classList.remove("is-open");
    if (drawer) drawer.hidden = true;
  };
  $("#clause-drawer-close")?.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDrawer();
  });
}

const PRIORITY = {
  secured: "Secured creditors, including FHLB, are paid first to the extent of collateral. Iowa Code § 507C.41 is cited with § 507C.42 in the offering memorandum (S9). FHLB: $34B pledged against $30B borrowed (S12).",
  class1: "Class 1: costs of administration. Iowa Code § 507C.42, as presented in S9. Each class is fully junior to the one before it.",
  class2: "Class 2: policyholders and funding agreements, pari passu, with guaranty associations, separate-account insufficiency, and unearned premium. Iowa Code §§ 507C.42 and 508.31A as presented in S9. Counsel's opinion depends on analysis that \"has received little or no administrative or judicial consideration.\"",
  general: "General creditors follow Class 2. Tax gross-up amounts may rank only here (S9).",
  holding: "Athene Holding noteholders sit outside the AAIA estate. Their claim depends on what AAIA sends upstream. Ratings: Baa1 / A- / BBB+.",
};

function initPriority() {
  const detail = $("#priority-detail");
  $all("[data-priority]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (detail) detail.textContent = PRIORITY[btn.dataset.priority] || "";
      $all("[data-priority]").forEach((other) => other.classList.toggle("is-active", other === btn));
    });
  });
}

function initPrivateCredit() {
  const panel = $("#v14");
  if (!panel) return;
  const arc = $("#pc-arc");
  const counts = $("#pc-counts");
  const excludes = $("#pc-excludes");
  const bridge = $("#pc-bridge");
  const narrow = $("#pc-narrow-break");

  const states = {
    broad: {
      share: 0.61,
      counts: "Counts: non-agency residential and commercial mortgage loans, Rule 144A credit, and private corporate and asset-backed credit.",
      excludes: "Excludes: government debt, explicitly or implicitly guaranteed debt, and publicly registered securities.",
    },
    narrow: {
      share: 0.19,
      counts: "Narrow definition, about 19% of net invested assets, $61B net. Gross narrow book $81B: private corporates and government 8%, private ABS 11%, private CLO, CMBS and RMBS 0.2%. 96% investment grade, average BBB+.",
      excludes: "The industry definition leaves out mortgage loans and Rule 144A credit that the broad definition includes.",
    },
    bridge: {
      share: 0.61,
      counts: "Derived 42-point bridge: 19% narrow + 25.6% CML/RML + about 16% residual including Rule 144A = about 61%.",
      excludes: "Assumes all mortgage loans meet the broad definition and none meet the narrow one. Athene does not publish this bridge.",
    },
  };

  function apply(mode) {
    const state = states[mode];
    if (arc) {
      const circ = 2 * Math.PI * 78;
      arc.setAttribute("stroke-dasharray", `${circ * state.share} ${circ}`);
    }
    if (counts) counts.textContent = state.counts;
    if (excludes) excludes.textContent = state.excludes;
    if (bridge) bridge.hidden = mode !== "bridge";
    if (narrow) narrow.hidden = mode !== "narrow";
  }

  $all("[data-pc-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setPressed("[data-pc-mode]", btn);
      apply(btn.dataset.pcMode);
    });
  });
  apply("broad");
}

function wal(units) {
  return units.reduce((sum, value, idx) => sum + (value / 100) * (idx + 1), 0);
}

function peak(units) {
  return Math.max(...units);
}

function renderLadder(units) {
  units.forEach((value, idx) => {
    const bar = $(`#ladder-bar-${idx + 1}`);
    const label = $(`#ladder-label-${idx + 1}`);
    if (bar) {
      const height = (value / 60) * 180;
      bar.setAttribute("height", String(height));
      bar.setAttribute("y", String(220 - height));
      bar.setAttribute("fill", value >= 50 ? "#8B2635" : "#1F6E6C");
    }
    if (label) label.textContent = String(value);
  });
  const walEl = $("#ladder-wal");
  const peakEl = $("#ladder-peak");
  if (walEl) walEl.textContent = `${wal(units).toFixed(1)} yr`;
  if (peakEl) peakEl.textContent = String(peak(units));
}

function readLadder() {
  return [1, 2, 3, 4, 5].map((year) => Number($(`#ladder-y${year}`)?.value || 0));
}

function writeLadder(units) {
  units.forEach((value, idx) => {
    const input = $(`#ladder-y${idx + 1}`);
    if (input) input.value = String(value);
  });
  renderLadder(units);
}

function redistribute(changedIndex, nextValue) {
  const units = readLadder();
  const clamped = clamp(Math.round(nextValue), 0, 100);
  const others = units.map((value, idx) => (idx === changedIndex ? 0 : value));
  const remain = 100 - clamped;
  const otherSum = others.reduce((a, b) => a + b, 0);
  const next = units.slice();
  next[changedIndex] = clamped;
  if (otherSum === 0) {
    const each = Math.floor(remain / 4);
    let leftover = remain - each * 4;
    for (let i = 0; i < 5; i += 1) {
      if (i === changedIndex) continue;
      next[i] = each + (leftover > 0 ? 1 : 0);
      leftover -= 1;
    }
  } else {
    let allocated = 0;
    const idxs = [0, 1, 2, 3, 4].filter((i) => i !== changedIndex);
    idxs.forEach((i, n) => {
      if (n === idxs.length - 1) next[i] = remain - allocated;
      else {
        next[i] = Math.round((others[i] / otherSum) * remain);
        allocated += next[i];
      }
    });
  }
  writeLadder(next);
}

function initLadder() {
  if (!$("#ladder-y1")) return;
  writeLadder([20, 20, 20, 20, 20]);
  $all("[data-ladder-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const units = btn.dataset.ladderPreset === "bunched" ? [10, 15, 50, 15, 10] : [20, 20, 20, 20, 20];
      writeLadder(units);
    });
  });
  [1, 2, 3, 4, 5].forEach((year, idx) => {
    $(`#ladder-y${year}`)?.addEventListener("input", (event) => {
      redistribute(idx, Number(event.target.value));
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

  $all("[data-check]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.check);
      const expect = Number(btn.dataset.expect);
      const tol = Number(btn.dataset.tol || "0.05");
      const result = document.getElementById(`${btn.dataset.check}-result`);
      if (!input || !result) return;
      const got = Number(String(input.value).replace(/[^0-9.+-]/g, ""));
      result.textContent = Math.abs(got - expect) <= tol ? "Matches the worked figure." : "Does not yet match. Recheck the basis and the arithmetic.";
    });
  });
}

function initPrint() {
  $("#print-brief")?.addEventListener("click", () => window.print());
}

initVideos();
initBalanceSheet();
initFabn();
initPriority();
initPrivateCredit();
initLadder();
initCalculator();
initProblems();
initPrint();
