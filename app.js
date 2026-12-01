const STORAGE_KEY = "streckenliste.v1";
const PREFS_KEY = "streckenliste.prefs";

const SPECIES = [
  { name: "Rehwild", classes: ["Bock", "Ricke", "Schmalreh", "Kitz"] },
  { name: "Rotwild", classes: ["Hirsch", "Alttier", "Schmaltier", "Kalb", "Spießer"] },
  { name: "Damwild", classes: ["Hirsch", "Alttier", "Schmaltier", "Kalb", "Spießer"] },
  { name: "Sikawild", classes: ["Hirsch", "Alttier", "Schmaltier", "Kalb", "Spießer"] },
  { name: "Schwarzwild", classes: ["Keiler", "Bache", "Überläufer", "Frischling"] },
  { name: "Muffelwild", classes: ["Widder", "Schaf", "Lamm"] },
  { name: "Gamswild", classes: ["Bock", "Geiß", "Kitz"] },
  { name: "Feldhase", classes: [] },
  { name: "Wildkaninchen", classes: [] },
  { name: "Fuchs", classes: ["Rüde", "Fähe"] },
  { name: "Dachs", classes: [] },
  { name: "Steinmarder", classes: [] },
  { name: "Baummarder", classes: [] },
  { name: "Iltis", classes: [] },
  { name: "Waschbär", classes: [] },
  { name: "Marderhund", classes: [] },
  { name: "Nutria", classes: [] },
  { name: "Fasan", classes: ["Hahn", "Henne"] },
  { name: "Rebhuhn", classes: [] },
  { name: "Stockente", classes: ["Erpel", "Ente"] },
  { name: "Ringeltaube", classes: [] },
  { name: "Waldschnepfe", classes: [] },
  { name: "Graugans", classes: [] },
  { name: "Kanadagans", classes: [] },
  { name: "Nilgans", classes: [] },
];

const state = {
  entries: loadEntries(),
  editingId: null,
  filter: {
    q: "",
    wildart: "",
    revier: "",
    season: currentSeason(),
    sort: "datum-desc",
  },
};

const form = document.querySelector("#entry-form");
const wildartSelect = document.querySelector("#wildart");
const klasseSelect = document.querySelector("#klasse");
const klasseLabel = document.querySelector("#klasse-label");
const gridPad = document.querySelector("#grid-pad");
const customWildartLabel = document.querySelector("#custom-wildart-label");
const customKlasseLabel = document.querySelector("#custom-klasse-label");
const customWildart = document.querySelector("#custom-wildart");
const customKlasse = document.querySelector("#custom-klasse");
const datumInput = document.querySelector("#datum");
const gewichtInput = document.querySelector("#gewicht");
const revierInput = document.querySelector("#revier");
const erlegerInput = document.querySelector("#erleger");
const bemerkungInput = document.querySelector("#bemerkung");
const formTitle = document.querySelector("#form-title");
const saveBtn = document.querySelector("#save-btn");
const cancelBtn = document.querySelector("#cancel-btn");
const statusEl = document.querySelector("#status");

let statusTimer = 0;

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data.filter(isEntry) : [];
  } catch {
    return [];
  }
}

function loadPrefs() {
  try {
    const data = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
}

function savePrefs() {
  localStorage.setItem(PREFS_KEY, JSON.stringify({
    revier: revierInput.value.trim(),
    erleger: erlegerInput.value.trim(),
  }));
}

function isEntry(item) {
  return item && typeof item.id === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.datum) && typeof item.wildart === "string" && item.wildart.trim();
}

function newId() {
  try {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
    // file:// gilt nicht überall als sicherer Kontext
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function seasonOf(iso) {
  const [year, month] = iso.split("-").map(Number);
  const start = month >= 4 ? year : year - 1;
  return `${start}/${String(start + 1).slice(-2)}`;
}

function currentSeason() {
  return seasonOf(todayISO());
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function formatKg(value, withUnit) {
  if (value === null || value === undefined || value === "") return "—";
  const text = Number(value).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return withUnit === false ? text : `${text} kg`;
}

function parseWeight(raw) {
  const text = raw.trim();
  if (!text) return null;
  const n = Number(text.replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 500) return undefined;
  return Math.round(n * 10) / 10;
}

function setStatus(message) {
  statusEl.textContent = message;
  statusEl.classList.add("show");
  window.clearTimeout(statusTimer);
  statusTimer = window.setTimeout(() => statusEl.classList.remove("show"), 3200);
}

function fillSpeciesSelect() {
  wildartSelect.replaceChildren();
  const placeholder = new Option("Wildart wählen", "");
  placeholder.disabled = true;
  placeholder.selected = true;
  wildartSelect.append(placeholder);
  for (const species of SPECIES) wildartSelect.append(new Option(species.name, species.name));
  wildartSelect.append(new Option("Sonstige", "Sonstige"));
}

function fillClassSelect(name) {
  const species = SPECIES.find((item) => item.name === name);
  klasseSelect.replaceChildren();
  klasseSelect.append(new Option("keine Angabe", ""));
  for (const klasse of species?.classes ?? []) klasseSelect.append(new Option(klasse, klasse));
}

function onSpeciesChange() {
  const name = wildartSelect.value;
  const species = SPECIES.find((item) => item.name === name);
  const sonstige = name === "Sonstige";
  const showClass = Boolean(species && species.classes.length);
  customWildartLabel.hidden = !sonstige;
  customKlasseLabel.hidden = !sonstige;
  klasseLabel.hidden = !showClass;
  gridPad.hidden = showClass || sonstige;
  customWildart.required = sonstige;
  if (species) fillClassSelect(name);
}

function selectedWildart() {
  if (wildartSelect.value === "Sonstige") return customWildart.value.trim();
  return wildartSelect.value.trim();
}

function selectedKlasse() {
  if (wildartSelect.value === "Sonstige") return customKlasse.value.trim();
  return klasseSelect.value.trim();
}

function freshForm() {
  state.editingId = null;
  form.reset();
  const prefs = loadPrefs();
  datumInput.value = todayISO();
  wildartSelect.value = "";
  onSpeciesChange();
  revierInput.value = prefs.revier || "";
  erlegerInput.value = prefs.erleger || "";
  formTitle.textContent = "Neuer Eintrag";
  saveBtn.textContent = "Eintrag hinzufügen";
  cancelBtn.hidden = true;
  render();
}

function leaveEditor() {
  state.editingId = null;
  gewichtInput.value = "";
  bemerkungInput.value = "";
  formTitle.textContent = "Neuer Eintrag";
  saveBtn.textContent = "Eintrag hinzufügen";
  cancelBtn.hidden = true;
}

function filteredEntries() {
  const q = state.filter.q.trim().toLocaleLowerCase("de");
  return state.entries.filter((entry) => {
    if (state.filter.wildart && entry.wildart !== state.filter.wildart) return false;
    if (state.filter.revier && entry.revier !== state.filter.revier) return false;
    if (state.filter.season && seasonOf(entry.datum) !== state.filter.season) return false;
    if (!q) return true;
    const hay = [entry.wildart, entry.klasse, entry.revier, entry.erleger, entry.bemerkung, formatDate(entry.datum)]
      .join(" ")
      .toLocaleLowerCase("de");
    return hay.includes(q);
  }).sort(compareEntries);
}

function compareEntries(a, b) {
  switch (state.filter.sort) {
    case "datum-asc":
      return a.datum.localeCompare(b.datum) || a.id.localeCompare(b.id);
    case "wildart":
      return a.wildart.localeCompare(b.wildart, "de") || b.datum.localeCompare(a.datum);
    case "gewicht-desc":
      return (b.gewichtKg ?? -1) - (a.gewichtKg ?? -1) || b.datum.localeCompare(a.datum);
    default:
      return b.datum.localeCompare(a.datum) || b.id.localeCompare(a.id);
  }
}

function uniqueValues(key) {
  return [...new Set(state.entries.map((entry) => entry[key]).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "de"));
}

function seasonOptions() {
  const seasons = new Set(state.entries.map((entry) => seasonOf(entry.datum)));
  seasons.add(currentSeason());
  return [...seasons].sort((a, b) => Number(b.slice(0, 4)) - Number(a.slice(0, 4)));
}

function fillFilterSelect(select, options, current, allLabel) {
  const previous = current;
  select.replaceChildren();
  select.append(new Option(allLabel, ""));
  for (const option of options) select.append(new Option(option, option));
  select.value = options.includes(previous) || previous === "" ? previous : "";
  return select.value;
}

function syncFilterControls() {
  state.filter.wildart = fillFilterSelect(
    document.querySelector("#filter-wildart"),
    uniqueValues("wildart"),
    state.filter.wildart,
    "Alle Wildarten",
  );
  state.filter.revier = fillFilterSelect(
    document.querySelector("#filter-revier"),
    uniqueValues("revier"),
    state.filter.revier,
    "Alle Reviere",
  );
  const seasons = seasonOptions();
  const seasonSelect = document.querySelector("#filter-season");
  const previous = state.filter.season;
  seasonSelect.replaceChildren();
  seasonSelect.append(new Option("Alle Jagdjahre", ""));
  for (const season of seasons) seasonSelect.append(new Option(season, season));
  seasonSelect.value = previous === "" || seasons.includes(previous) ? previous : currentSeason();
  state.filter.season = seasonSelect.value;

  const revierList = document.querySelector("#revier-list");
  const erlegerList = document.querySelector("#erleger-list");
  revierList.replaceChildren();
  erlegerList.replaceChildren();
  for (const revier of uniqueValues("revier")) revierList.append(new Option(revier));
  for (const erleger of uniqueValues("erleger")) erlegerList.append(new Option(erleger));
}

function renderStats(entries) {
  const weightValues = entries.map((entry) => entry.gewichtKg).filter((value) => typeof value === "number");
  const weight = Math.round(weightValues.reduce((sum, value) => sum + value, 0) * 10) / 10;
  const missing = entries.length - weightValues.length;
  document.querySelector("#stat-count").textContent = String(entries.length);
  document.querySelector("#stat-weight").textContent = formatKg(weight);
  const scope = state.filter.season ? `Jagdjahr ${state.filter.season}` : "Alle Jagdjahre";
  const total = state.entries.length;
  document.querySelector("#stat-scope").textContent = entries.length === total
    ? scope
    : `${entries.length} von ${total} · ${scope}`;
  document.querySelector("#stat-weight-hint").textContent = missing
    ? `aufgebrochen · ${missing} ohne Gewicht`
    : "aufgebrochen";

  const groups = new Map();
  for (const entry of entries) {
    const group = groups.get(entry.wildart) || { count: 0, weight: 0, weighed: 0 };
    group.count += 1;
    if (typeof entry.gewichtKg === "number") {
      group.weight += entry.gewichtKg;
      group.weighed += 1;
    }
    groups.set(entry.wildart, group);
  }
  const list = document.querySelector("#breakdown");
  list.replaceChildren();
  const rows = [...groups.entries()].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0], "de"));
  if (!rows.length) {
    const text = state.entries.length ? "Keine Treffer im Filter" : "Noch nichts erfasst";
    list.append(el("li", {}, [el("span", { class: "muted" }, [text])]));
    return;
  }
  for (const [name, group] of rows) {
    list.append(el("li", {}, [
      el("span", {}, [name]),
      el("strong", {}, [String(group.count)]),
      el("em", {}, [group.weighed ? formatKg(group.weight) : "ohne Gewicht"]),
    ]));
  }
}

function renderTable(entries) {
  const empty = document.querySelector("#empty");
  const wrap = document.querySelector("#table-wrap");
  const body = document.querySelector("#rows");
  body.replaceChildren();
  if (!entries.length) {
    wrap.hidden = true;
    empty.hidden = false;
    empty.textContent = state.entries.length
      ? "Keine Einträge für diesen Filter."
      : "Noch keine Strecke. Der erste Eintrag kommt links dazu.";
    return;
  }
  wrap.hidden = false;
  empty.hidden = true;
  for (const entry of entries) {
    const row = document.createElement("tr");
    if (entry.id === state.editingId) row.className = "is-editing";
    row.append(
      cell(formatDate(entry.datum)),
      cell(entry.wildart),
      cell(entry.klasse || "—"),
      cell(formatKg(entry.gewichtKg), "num"),
      cell(entry.revier || "—"),
      cell(entry.erleger || "—"),
      cell(entry.bemerkung || "—", "note"),
    );
    const actions = document.createElement("td");
    actions.className = "row-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Ändern";
    editBtn.addEventListener("click", () => startEdit(entry.id));
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "danger";
    deleteBtn.textContent = "Löschen";
    deleteBtn.addEventListener("click", () => removeEntry(entry.id));
    actions.append(editBtn, deleteBtn);
    row.append(actions);
    body.append(row);
  }
}

function cell(text, className) {
  const td = document.createElement("td");
  if (className) td.className = className;
  td.textContent = text;
  return td;
}

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  for (const child of children) node.append(child);
  return node;
}

function render() {
  syncFilterControls();
  const entries = filteredEntries();
  renderStats(entries);
  renderTable(entries);
}

function startEdit(id) {
  const entry = state.entries.find((item) => item.id === id);
  if (!entry) return;
  state.editingId = id;
  datumInput.value = entry.datum;
  const preset = SPECIES.some((species) => species.name === entry.wildart);
  wildartSelect.value = preset ? entry.wildart : "Sonstige";
  onSpeciesChange();
  if (preset) klasseSelect.value = entry.klasse || "";
  else {
    customWildart.value = entry.wildart;
    customKlasse.value = entry.klasse || "";
  }
  gewichtInput.value = typeof entry.gewichtKg === "number"
    ? String(entry.gewichtKg).replace(".", ",")
    : "";
  revierInput.value = entry.revier || "";
  erlegerInput.value = entry.erleger || "";
  bemerkungInput.value = entry.bemerkung || "";
  formTitle.textContent = "Eintrag ändern";
  saveBtn.textContent = "Änderungen speichern";
  cancelBtn.hidden = false;
  render();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function removeEntry(id) {
  const entry = state.entries.find((item) => item.id === id);
  if (!entry) return;
  const label = `${formatDate(entry.datum)}, ${entry.wildart}`;
  if (!window.confirm(`Eintrag löschen?\n${label}`)) return;
  state.entries = state.entries.filter((item) => item.id !== id);
  if (state.editingId === id) freshForm();
  persist();
  render();
  setStatus("Eintrag gelöscht.");
}

function onSubmit(event) {
  event.preventDefault();
  const datum = datumInput.value;
  const wildart = selectedWildart();
  if (!datum || !wildart) {
    setStatus(wildartSelect.value === "Sonstige" ? "Bitte eine Bezeichnung angeben." : "Datum und Wildart sind Pflicht.");
    (wildart ? datumInput : wildartSelect.value === "Sonstige" ? customWildart : wildartSelect).focus();
    return;
  }
  const gewichtKg = parseWeight(gewichtInput.value);
  if (gewichtKg === undefined) {
    setStatus("Gewicht als Zahl zwischen 0 und 500 angeben, zum Beispiel 18,5.");
    gewichtInput.focus();
    return;
  }
  const entry = {
    id: state.editingId || newId(),
    datum,
    wildart,
    klasse: selectedKlasse(),
    gewichtKg,
    revier: revierInput.value.trim(),
    erleger: erlegerInput.value.trim(),
    bemerkung: bemerkungInput.value.trim(),
  };
  if (state.editingId) {
    state.entries = state.entries.map((item) => item.id === entry.id ? entry : item);
  } else {
    state.entries.push(entry);
  }
  const wasEdit = Boolean(state.editingId);
  persist();
  savePrefs();
  const season = seasonOf(datum);
  if (state.filter.season && state.filter.season !== season) state.filter.season = season;
  if (!filteredEntries().some((item) => item.id === entry.id)) {
    state.filter.q = "";
    state.filter.wildart = "";
    state.filter.revier = "";
    document.querySelector("#filter-q").value = "";
  }
  leaveEditor();
  render();
  setStatus(wasEdit ? "Änderung gespeichert." : `Gespeichert. Jagdjahr ${season}.`);
}

function csvField(value) {
  const text = value == null ? "" : String(value);
  if (/[;"\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function stamp() {
  return todayISO();
}

function exportJson() {
  download(
    `streckenliste-${stamp()}.json`,
    JSON.stringify(state.entries, null, 2),
    "application/json",
  );
  setStatus("JSON exportiert.");
}

function exportCsv() {
  const header = ["Datum", "Jagdjahr", "Wildart", "Klasse", "Gewicht_kg", "Revier", "Erleger", "Bemerkung"];
  const lines = [header.join(";")];
  const sorted = [...state.entries].sort((a, b) => a.datum.localeCompare(b.datum) || a.wildart.localeCompare(b.wildart, "de"));
  for (const entry of sorted) {
    lines.push([
      formatDate(entry.datum),
      seasonOf(entry.datum),
      entry.wildart,
      entry.klasse || "",
      typeof entry.gewichtKg === "number" ? String(entry.gewichtKg).replace(".", ",") : "",
      entry.revier || "",
      entry.erleger || "",
      entry.bemerkung || "",
    ].map(csvField).join(";"));
  }
  download(`streckenliste-${stamp()}.csv`, `\uFEFF${lines.join("\r\n")}`, "text/csv;charset=utf-8");
  setStatus("CSV exportiert.");
}

function importJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const list = Array.isArray(parsed) ? parsed : parsed?.eintraege;
      if (!Array.isArray(list)) throw new Error("format");
      const known = new Set(state.entries.map((entry) => entry.id));
      let added = 0;
      let skipped = 0;
      for (const item of list) {
        const entry = normalizeImported(item);
        if (!entry) {
          skipped += 1;
          continue;
        }
        if (known.has(entry.id)) {
          skipped += 1;
          continue;
        }
        known.add(entry.id);
        state.entries.push(entry);
        added += 1;
      }
      if (!added) {
        setStatus(skipped ? "Nichts Neues importiert." : "Die Datei enthält keine Einträge.");
        return;
      }
      persist();
      render();
      setStatus(`${added} Einträge importiert${skipped ? `, ${skipped} übersprungen` : ""}.`);
    } catch {
      setStatus("Diese Datei ist keine Streckenliste im JSON-Format.");
    }
  };
  reader.readAsText(file);
}

function normalizeImported(item) {
  if (!item || typeof item !== "object") return null;
  const datum = typeof item.datum === "string" ? item.datum : "";
  const wildart = typeof item.wildart === "string" ? item.wildart.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !wildart) return null;
  let gewichtKg = null;
  if (typeof item.gewichtKg === "number" && Number.isFinite(item.gewichtKg)) gewichtKg = item.gewichtKg;
  else if (typeof item.gewichtKg === "string" && item.gewichtKg.trim()) {
    const parsed = parseWeight(item.gewichtKg);
    if (parsed === undefined) return null;
    gewichtKg = parsed;
  }
  return {
    id: typeof item.id === "string" && item.id ? item.id : newId(),
    datum,
    wildart,
    klasse: typeof item.klasse === "string" ? item.klasse.trim() : "",
    gewichtKg,
    revier: typeof item.revier === "string" ? item.revier.trim() : "",
    erleger: typeof item.erleger === "string" ? item.erleger.trim() : "",
    bemerkung: typeof item.bemerkung === "string" ? item.bemerkung.trim() : "",
  };
}

function bind() {
  wildartSelect.addEventListener("change", onSpeciesChange);
  form.addEventListener("submit", onSubmit);
  cancelBtn.addEventListener("click", freshForm);
  document.querySelector("#filter-q").addEventListener("input", (event) => {
    state.filter.q = event.target.value;
    const entries = filteredEntries();
    renderStats(entries);
    renderTable(entries);
  });
  for (const [id, key] of [
    ["#filter-wildart", "wildart"],
    ["#filter-revier", "revier"],
    ["#filter-season", "season"],
    ["#filter-sort", "sort"],
  ]) {
    document.querySelector(id).addEventListener("change", (event) => {
      state.filter[key] = event.target.value;
      const entries = filteredEntries();
      renderStats(entries);
      renderTable(entries);
    });
  }
  document.querySelector("#export-json").addEventListener("click", exportJson);
  document.querySelector("#export-csv").addEventListener("click", exportCsv);
  document.querySelector("#print-btn").addEventListener("click", () => window.print());
  const importInput = document.querySelector("#import-file");
  document.querySelector("#import-btn").addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    importInput.value = "";
    if (file) importJson(file);
  });
}

fillSpeciesSelect();
bind();
freshForm();
