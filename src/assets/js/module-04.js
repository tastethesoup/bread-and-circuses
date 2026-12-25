import {
  DEFAULTS,
  RANGES,
  computeAal,
  displayAal,
  roundTo,
} from "./module-04-aal.js";

const MINUS = "\u2212";

function $(sel, root = document) {
  return root.querySelector(sel);
}

function $all(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

function formatMoney(value, digits = 2) {
  const n = roundTo(value, digits);
  return `${n < 0 ? MINUS : ""}$${Math.abs(n).toFixed(digits)}M`;
}

function formatPct(value) {
  const n = roundTo(value, 1);
  return `${n < 0 ? MINUS : ""}${Math.abs(n).toFixed(1)}%`;
}

function formatBp(value) {
  const n = roundTo(value, 2);
  return `${n < 0 ? MINUS : ""}${Math.abs(n).toFixed(2)} bp`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function readInputs() {
  return {
    s: Number($("#aal-s")?.value ?? DEFAULTS.s),
    f: Number($("#aal-f")?.value ?? DEFAULTS.f),
    b: Number($("#aal-b")?.value ?? DEFAULTS.b),
    r: Number($("#aal-r")?.value ?? DEFAULTS.r),
    t: Number($("#aal-t")?.value ?? DEFAULTS.t),
  };
}

function writeInputs(values) {
  for (const key of Object.keys(DEFAULTS)) {
    const number = $(`#aal-${key}`);
    const range = $(`#aal-${key}-range`);
    if (number) number.value = String(values[key]);
    if (range) range.value = String(values[key]);
  }
}

function serialize(inputs) {
  const params = new URLSearchParams();
  params.set("s", String(inputs.s));
  params.set("f", String(inputs.f));
  params.set("b", String(inputs.b));
  params.set("r", String(inputs.r));
  params.set("t", String(inputs.t));
  history.replaceState(null, "", `${location.pathname}?${params}${location.hash}`);
}

function applyQuery() {
  const params = new URLSearchParams(location.search);
  const next = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (!params.has(key)) continue;
    const spec = RANGES[key];
    next[key] = clamp(Number(params.get(key)), spec.min, spec.max);
  }
  writeInputs(next);
}

let liveTimer = 0;
let lastValid = { ...DEFAULTS };

function summarySentence(raw, shown) {
  if (raw.blocked) {
    return "These inputs imply a negative last-out margin. Lower the first-out margin or share.";
  }
  let yearsBit = "";
  if (raw.equalMargins) yearsBit = " Years n/a.";
  else if (raw.reverseSkim) yearsBit = "";
  else if (shown.years != null) yearsBit = ` equal to ${shown.years.toFixed(1)} years of skim.`;
  return `At ${readInputs().r}% of par, first-out recovers ${formatPct(shown.foPct)} and last-out recovers ${formatPct(shown.loPct)}. The AAL moves ${formatMoney(shown.transfer, 1)} from last-out to first-out,${yearsBit || "."}`;
}

function render() {
  const inputs = readInputs();
  const raw = computeAal(inputs);
  const shown = displayAal(raw);
  const notice = $("#aal-notice");
  const summary = $("#aal-summary");
  const yearsEl = $("#aal-years");

  if (raw.blocked) {
    if (notice) notice.textContent = "These inputs imply a negative last-out margin. Lower the first-out margin or share.";
    if (summary) summary.textContent = notice.textContent;
    return;
  }

  lastValid = { ...inputs };
  serialize(inputs);

  $("#aal-l") && ($("#aal-l").textContent = formatBp(shown.l));
  $("#aal-skim") && ($("#aal-skim").textContent = formatMoney(shown.skim));
  $("#aal-fo") && ($("#aal-fo").textContent = `${formatMoney(shown.FO)} / ${formatPct(shown.foPct)}`);
  $("#aal-lo") && ($("#aal-lo").textContent = `${formatMoney(shown.LO)} / ${formatPct(shown.loPct)}`);
  $("#aal-transfer") && ($("#aal-transfer").textContent = formatMoney(shown.transfer));
  $("#aal-remainder") && ($("#aal-remainder").textContent = formatMoney(shown.remainder));

  if (yearsEl) {
    if (raw.reverseSkim) yearsEl.textContent = "hidden";
    else if (raw.equalMargins) yearsEl.textContent = "n/a";
    else yearsEl.textContent = shown.years == null ? "n/a" : shown.years.toFixed(1);
  }

  const messages = [];
  if (raw.equalMargins) messages.push("Both classes earn the blended margin.");
  if (raw.reverseSkim) messages.push("Reverse skim: last-out subsidizes first-out");
  if (raw.highLastOut) messages.push("Last-out margin is unusually high for these inputs. Check the split.");
  if (raw.foImpaired) messages.push("First-out is impaired. Last-out recovers 0.0%.");
  if (raw.overPar) messages.push("Both recover 100.0%. Remainder is shown separately.");
  if (notice) notice.textContent = messages.join(" ");

  const ratable = $("button[data-recovery-mode='ratable']")?.getAttribute("aria-pressed") === "true";
  let foPct = shown.foPct;
  let loPct = shown.loPct;
  if (ratable) {
    const ratablePct = inputs.r > 100 ? 100 : Math.min(inputs.r, 100);
    const ratableFO = (raw.F * Math.min(raw.D, raw.T)) / raw.T;
    const ratableLO = (raw.L * Math.min(raw.D, raw.T)) / raw.T;
    foPct = ratablePct;
    loPct = ratablePct;
    if ($("#aal-fo")) $("#aal-fo").textContent = `${formatMoney(ratableFO)} / ${formatPct(ratablePct)}`;
    if ($("#aal-lo")) $("#aal-lo").textContent = `${formatMoney(ratableLO)} / ${formatPct(ratablePct)}`;
    if ($("#aal-transfer")) $("#aal-transfer").textContent = formatMoney(0);
    if ($("#aal-years")) $("#aal-years").textContent = "n/a";
    if (notice) notice.textContent = "Ratable sharing: each class recovers the same percent of its claim.";
  }

  const sentence = ratable
    ? `At ${inputs.r}% of par under ratable sharing, first-out recovers ${formatPct(foPct)} and last-out recovers ${formatPct(loPct)}.`
    : summarySentence(raw, shown);
  if (summary) summary.textContent = sentence;
  const live = $("#aal-live");
  if (live) {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      live.textContent = sentence;
    }, 500);
  }

  const foBar = $("#aal-fo-bar");
  const loBar = $("#aal-lo-bar");
  if (foBar) foBar.style.width = `${Math.min(foPct, 100)}%`;
  if (loBar) loBar.style.width = `${Math.min(loPct, 100)}%`;
}

function bind(key) {
  const number = $(`#aal-${key}`);
  const range = $(`#aal-${key}-range`);
  const spec = RANGES[key];
  if (!number || !range) return;
  const sync = (from) => {
    number.value = from.value;
    range.value = from.value;
    range.setAttribute("aria-valuetext", `${key} ${from.value}`);
    render();
  };
  range.addEventListener("input", () => sync(range));
  number.addEventListener("input", () => {
    range.value = number.value;
    render();
  });
  number.addEventListener("blur", () => {
    const value = Number(number.value);
    if (!Number.isFinite(value)) {
      writeInputs(lastValid);
      render();
      return;
    }
    number.value = String(clamp(value, spec.min, spec.max));
    sync(number);
  });
}

function initCalculator() {
  if (!$("#aal-calculator")) return;
  applyQuery();
  Object.keys(RANGES).forEach(bind);
  const restoreAalMode = () => {
    $all("[data-recovery-mode]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.recoveryMode === "aal" ? "true" : "false");
    });
  };
  $("#aal-reset")?.addEventListener("click", () => {
    writeInputs(DEFAULTS);
    restoreAalMode();
    render();
  });
  $("#aal-preset-module")?.addEventListener("click", () => {
    writeInputs(DEFAULTS);
    restoreAalMode();
    render();
  });
  $("#aal-preset-500")?.addEventListener("click", () => {
    writeInputs({ ...DEFAULTS, s: 25, t: 500 });
    render();
  });
  $("#aal-copy")?.addEventListener("click", async () => {
    serialize(readInputs());
    try {
      await navigator.clipboard.writeText(location.href);
      const notice = $("#aal-notice");
      if (notice) notice.textContent = "Link copied.";
    } catch {
      const notice = $("#aal-notice");
      if (notice) notice.textContent = "Copy the URL from the address bar to share this scenario.";
    }
  });
  $all("[data-recovery-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $all("[data-recovery-mode]").forEach((other) => {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      render();
    });
  });
  render();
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

function initStructure() {
  $all("[data-structure]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $all("[data-structure]").forEach((other) => {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      const traditional = $("#structure-traditional");
      const unitranche = $("#structure-unitranche");
      if (traditional) traditional.hidden = btn.dataset.structure !== "traditional";
      if (unitranche) unitranche.hidden = btn.dataset.structure !== "unitranche";
    });
  });
}

function initWaterfall() {
  $all("[data-waterfall]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $all("[data-waterfall]").forEach((other) => {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      const ordinary = $("#waterfall-ordinary");
      const post = $("#waterfall-post");
      if (ordinary) ordinary.hidden = btn.dataset.waterfall !== "ordinary";
      if (post) post.hidden = btn.dataset.waterfall !== "post";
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
initStructure();
initWaterfall();
initCalculator();
initProblems();
initPrint();
