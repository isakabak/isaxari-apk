const STORAGE_KEY = "isaxari_tablet_v1";

const defaultData = {
  hives: [
    { code: "Kovan #01", apiary: "Saray Mah.", frames: 18, weight: 38.2, status: "Sağlıklı", temp: 34.9, hum: 58 },
    { code: "Kovan #02", apiary: "Saray Mah.", frames: 20, weight: 42.1, status: "Hasada Hazır", temp: 34.5, hum: 56 },
    { code: "Kovan #03", apiary: "Gülnar Yayla", frames: 16, weight: 36.8, status: "Sağlıklı", temp: 35.1, hum: 60 },
    { code: "Kovan #04", apiary: "Saray Mah.", frames: 10, weight: 28.5, status: "Takip", temp: 32.8, hum: 62 }
  ],
  inspections: [
    { hiveCode: "Kovan #04", queenSeen: true, brood: "İyi", treatment: "Kat eklendi", note: "Ana arı görüldü, polen girişi düzenli.", date: "Bugün" }
  ],
  harvests: [
    { date: "2026-08-14", group: "Kovan #01-#04", honeyType: "Çiçek Balı", kg: 52.4 }
  ]
};

let state = loadState();
let currentTab = "panel";
let searchQuery = "";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(defaultData);
  } catch {
    return structuredClone(defaultData);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const tabMeta = {
  panel: ["Arılık Paneli", "Genel durum, ağırlık ve son kontroller"],
  kovanlar: ["Kovanlar ve Arılıklar", "Kovan ekleme, çerçeve ve durum takibi"],
  kontroller: ["Kovan Kontrolleri", "Ana arı, yavru, tedavi ve saha notları"],
  sensorler: ["Sensörler ve Telemetri", "Kantar, iç sıcaklık ve nem özeti"],
  hasat: ["Bal Hasadı ve Verim", "Sezon hasat kayıtları ve toplam verim"]
};

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".tab-view").forEach((v) => v.classList.toggle("active", v.id === `tab-${tab}`));
  const [title, sub] = tabMeta[tab];
  document.getElementById("pageTitle").textContent = title;
  document.getElementById("pageSubtitle").textContent = sub;
  render();
}

function filteredHives() {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return state.hives;
  return state.hives.filter((h) => `${h.code} ${h.apiary} ${h.status}`.toLowerCase().includes(q));
}

function render() {
  const hives = filteredHives();
  const totalKg = state.harvests.reduce((sum, h) => sum + Number(h.kg || 0), 0);
  const avgWeight = state.hives.length
    ? (state.hives.reduce((s, h) => s + Number(h.weight || 0), 0) / state.hives.length).toFixed(1)
    : "0.0";
  const readyCount = state.hives.filter((h) => h.status === "Hasada Hazır").length;

  document.getElementById("kpiGrid").innerHTML = `
    <div class="card"><div class="muted">Aktif Kovan</div><strong>${state.hives.length}</strong></div>
    <div class="card"><div class="muted">Ort. Ağırlık</div><strong>${avgWeight} kg</strong></div>
    <div class="card"><div class="muted">Hasada Hazır</div><strong>${readyCount}</strong></div>
    <div class="card"><div class="muted">Toplam Hasat</div><strong>${totalKg.toFixed(1)} kg</strong></div>
  `;

  document.getElementById("panelHiveList").innerHTML = hives.slice(0, 4).map((h) => `
    <div class="item-row">
      <div><strong>${h.code}</strong><div class="muted">${h.apiary} • ${h.weight} kg</div></div>
      <span class="badge ${h.status !== "Sağlıklı" ? "warn" : ""}">${h.status}</span>
    </div>
  `).join("") || `<div class="muted">Kayıt bulunamadı.</div>`;

  document.getElementById("panelLogList").innerHTML = state.inspections.slice(0, 4).map((i) => `
    <div class="item-row">
      <div><strong>${i.hiveCode}</strong><div class="muted">${i.note || i.treatment || "Kontrol yapıldı"}</div></div>
      <span class="badge">${i.queenSeen ? "Ana Var" : "Ana Yok"}</span>
    </div>
  `).join("") || `<div class="muted">Henüz kontrol yok.</div>`;

  document.getElementById("hiveGrid").innerHTML = hives.map((h) => `
    <div class="card">
      <div class="item-row" style="border:0;padding:0 0 8px">
        <strong>${h.code}</strong>
        <span class="badge ${h.status !== "Sağlıklı" ? "warn" : ""}">${h.status}</span>
      </div>
      <div class="muted">${h.apiary} • ${h.frames} Çerçeve • ${h.weight} kg</div>
      <div class="muted">Sıcaklık: ${h.temp ?? 34.5} °C • Nem: %${h.hum ?? 58}</div>
    </div>
  `).join("");

  const select = document.getElementById("inspectHiveSelect");
  select.innerHTML = state.hives.map((h) => `<option value="${h.code}">${h.code}</option>`).join("");

  document.getElementById("inspectionList").innerHTML = state.inspections.map((i) => `
    <div class="item-row">
      <div>
        <strong>${i.hiveCode}</strong> • ${i.date}
        <div class="muted">Yavru: ${i.brood || "-"} • ${i.treatment || "-"}</div>
        <div class="muted">${i.note || ""}</div>
      </div>
      <span class="badge">${i.queenSeen ? "Ana Görüldü" : "Kontrol"}</span>
    </div>
  `).join("");

  document.getElementById("sensorGrid").innerHTML = state.hives.map((h) => `
    <div class="card">
      <strong>${h.code}</strong>
      <div class="muted">Kantar: ${h.weight} kg</div>
      <div class="muted">İç Sıcaklık: ${h.temp ?? 34.5} °C</div>
      <div class="muted">Nem: %${h.hum ?? 58}</div>
    </div>
  `).join("");

  document.getElementById("harvestList").innerHTML = state.harvests.map((h) => `
    <div class="item-row">
      <div><strong>${h.group}</strong> • ${h.honeyType}<div class="muted">${h.date}</div></div>
      <span class="badge">${Number(h.kg).toFixed(1)} kg</span>
    </div>
  `).join("");
}

document.getElementById("navList").addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-btn");
  if (btn) switchTab(btn.dataset.tab);
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  render();
});

document.getElementById("quickInspectBtn").addEventListener("click", () => switchTab("kontroller"));

document.getElementById("hiveForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.hives.unshift({
    code: fd.get("code").trim(),
    apiary: fd.get("apiary").trim(),
    frames: Number(fd.get("frames")),
    weight: Number(fd.get("weight")),
    status: fd.get("status"),
    temp: 34.6,
    hum: 58
  });
  saveState();
  e.target.reset();
  render();
});

document.getElementById("inspectForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.inspections.unshift({
    hiveCode: fd.get("hiveCode"),
    queenSeen: fd.get("queenSeen") === "on",
    brood: fd.get("brood").trim(),
    treatment: fd.get("treatment").trim(),
    note: fd.get("note").trim(),
    date: new Date().toLocaleDateString("tr-TR")
  });
  saveState();
  e.target.reset();
  render();
});

document.getElementById("harvestForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  state.harvests.unshift({
    date: fd.get("date"),
    group: fd.get("group").trim(),
    honeyType: fd.get("honeyType").trim(),
    kg: Number(fd.get("kg"))
  });
  saveState();
  e.target.reset();
  render();
});

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `isaxari-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});

document.getElementById("importJsonInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (Array.isArray(parsed.hives)) {
      state = {
        hives: parsed.hives,
        inspections: Array.isArray(parsed.inspections) ? parsed.inspections : [],
        harvests: Array.isArray(parsed.harvests) ? parsed.harvests : []
      };
      saveState();
      render();
    }
  } catch {
    alert("Geçersiz JSON yedek dosyası.");
  }
});

render();