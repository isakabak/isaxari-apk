const STORAGE_KEY = "isaxari_saha_v1";

const DEFAULT_DATA = {
  hives: [
    {
      id: "k1",
      name: "Kovan #01",
      breed: "Kafkas Irkı",
      frames: 10,
      location: "Saray Mah.",
      weight: 38.2,
      status: "Sağlıklı",
      queen: "Ana Arı: Var (Sarı Boyalı, 2024)",
      temp: "34.5°C",
      humidity: "%58",
      pollen: "İyi",
      updatedAt: "Bugün"
    },
    {
      id: "k2",
      name: "Kovan #02",
      breed: "Anadolu Irkı",
      frames: 10,
      location: "Saray Mah.",
      weight: 42.1,
      status: "Hasada Hazır",
      queen: "Ana Arı: Var (Boyalı)",
      temp: "34.8°C",
      humidity: "%62",
      pollen: "Çok İyi",
      updatedAt: "Bugün"
    },
    {
      id: "k3",
      name: "Kovan #03",
      breed: "Karniyol Irkı",
      frames: 9,
      location: "Gülnar Yayla",
      weight: 36.8,
      status: "Sağlıklı",
      queen: "Ana Arı: Var",
      temp: "34.1°C",
      humidity: "%59",
      pollen: "Normal",
      updatedAt: "Dün"
    },
    {
      id: "k4",
      name: "Kovan #04",
      breed: "Kafkas Irkı",
      frames: 7,
      location: "Saray Mah.",
      weight: 28.5,
      status: "Takip",
      queen: "Ana Arı: Kontrol Edilecek",
      temp: "33.9°C",
      humidity: "%55",
      pollen: "Zayıf",
      updatedAt: "2 gün önce"
    }
  ],
  controls: [
    {
      id: "c1",
      hiveId: "k4",
      hiveName: "Kovan #04",
      date: "2026-12-23",
      note: "Ana arı görüldü, polen girişi düzenli.",
      queenStatus: "Ana Var"
    }
  ],
  harvests: [
    {
      id: "h1",
      hiveId: "k2",
      hiveName: "Kovan #02",
      date: "2026-08-18",
      amount: 52.4,
      note: "Süzme çiçek balı"
    }
  ]
};

let state = loadState();
let activeTab = "panel";
let searchQuery = "";

const tabContent = document.getElementById("tabContent");
const searchInput = document.getElementById("searchInput");
const navList = document.getElementById("navList");
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalForm = document.getElementById("modalForm");
const closeModalBtn = document.getElementById("closeModalBtn");

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(DEFAULT_DATA);
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function updateStats() {
  const activeCount = state.hives.length;
  const avgWeight = activeCount
    ? state.hives.reduce((s, h) => s + Number(h.weight || 0), 0) / activeCount
    : 0;
  const readyCount = state.hives.filter((h) => h.status === "Hasada Hazır").length;
  const totalHarvest = state.harvests.reduce((s, x) => s + Number(x.amount || 0), 0);

  document.getElementById("statActiveHives").textContent = activeCount;
  document.getElementById("statAvgWeight").textContent = `${avgWeight.toFixed(1)} kg`;
  document.getElementById("statReadyHarvest").textContent = readyCount;
  document.getElementById("statTotalHarvest").textContent = `${totalHarvest.toFixed(1)} kg`;
}

function getBadgeClass(status) {
  if (status === "Hasada Hazır") return "badge-ready";
  if (status === "Takip") return "badge-watch";
  return "badge-healthy";
}

function filteredHives() {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return state.hives;
  return state.hives.filter((h) =>
    `${h.name} ${h.breed} ${h.location} ${h.status} ${h.queen}`.toLowerCase().includes(q)
  );
}

function renderPanel() {
  const hives = filteredHives();
  tabContent.innerHTML = `
    <div class="hives-grid">
      ${hives
        .map(
          (h) => `
        <article class="hive-card">
          <div class="hive-card-top">
            <div>
              <div class="hive-name">${h.name}</div>
              <div class="hive-sub">${h.breed} • ${h.frames} Çerçeve • ${h.location}</div>
            </div>
            <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
              <span class="badge ${getBadgeClass(h.status)}">${h.status}</span>
              <div class="icon-actions">
                <button class="mini-btn" data-action="edit" data-id="${h.id}" type="button" title="Düzenle">✏️ Düzenle</button>
                <button class="mini-btn danger" data-action="delete" data-id="${h.id}" type="button" title="Sil">🗑️ Sil</button>
              </div>
            </div>
          </div>

          <div class="hive-weight-row">
            <span class="hive-weight-icon">🍯</span>
            <span class="hive-weight">${Number(h.weight).toFixed(1)} kg</span>
            <span class="hive-date">Son ölçüm: ${h.updatedAt}</span>
          </div>

          <div class="hive-meta">
            <div>👑 ${h.queen}</div>
            <div>🌡️ ${h.temp} • 💧 Nem: ${h.humidity} • 🌼 Polen: ${h.pollen}</div>
          </div>

          <div class="card-actions">
            <button class="action-btn" data-action="control" data-id="${h.id}" type="button">+ Kontrol</button>
            <button class="action-btn ${h.status === "Hasada Hazır" ? "highlight" : ""}" data-action="harvest" data-id="${h.id}" type="button">🍯 Hasat Et</button>
            <button class="action-btn" data-action="note" data-id="${h.id}" type="button">📝 Not Ekle</button>
          </div>
        </article>
      `
        )
        .join("")}
    </div>
  `;
}

function renderHivesTab() {
  const hives = filteredHives();
  tabContent.innerHTML = `
    <div class="section-card">
      <div class="section-header">
        <div class="section-title">Kovanlar ve Arılıklar (${hives.length})</div>
        <button class="primary-btn" id="addHiveBtn" type="button">+ Yeni Kovan Ekle</button>
      </div>
      <div class="item-list">
        ${hives
          .map(
            (h) => `
          <div class="list-row">
            <div>
              <strong>${h.name}</strong> — ${h.breed}, ${h.frames} Çerçeve (${h.location})<br />
              <small>${h.queen} • ${Number(h.weight).toFixed(1)} kg</small>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="badge ${getBadgeClass(h.status)}">${h.status}</span>
              <button class="mini-btn" data-action="edit" data-id="${h.id}" type="button">✏️ Düzenle</button>
              <button class="mini-btn danger" data-action="delete" data-id="${h.id}" type="button">🗑️ Sil</button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;
  document.getElementById("addHiveBtn").onclick = openAddHiveModal;
}

function renderControlsTab() {
  const q = searchQuery.trim().toLowerCase();
  const list = state.controls.filter((c) =>
    `${c.hiveName} ${c.note} ${c.queenStatus}`.toLowerCase().includes(q)
  );
  tabContent.innerHTML = `
    <div class="section-card">
      <div class="section-header">
        <div class="section-title">Son Kontrol Kayıtları (${list.length})</div>
        <button class="primary-btn" id="newControlInsideBtn" type="button">+ Kontrol Ekle</button>
      </div>
      <div class="item-list">
        ${
          list.length
            ? list
                .map(
                  (c) => `
            <div class="list-row">
              <div>
                <strong>${c.hiveName}</strong> (${c.date})<br />
                <span>${c.note}</span>
              </div>
              <span class="badge badge-healthy">${c.queenStatus}</span>
            </div>
          `
                )
                .join("")
            : "<p>Henüz kontrol kaydı yok.</p>"
        }
      </div>
    </div>
  `;
  document.getElementById("newControlInsideBtn").onclick = () => openControlModal();
}

function renderSensorsTab() {
  tabContent.innerHTML = `
    <div class="section-card">
      <div class="section-header">
        <div class="section-title">Sensör ve Çevre Verileri</div>
      </div>
      <div class="item-list">
        ${state.hives
          .map(
            (h) => `
          <div class="list-row">
            <div>
              <strong>${h.name}</strong> • ${h.location}<br />
              <small>Sıcaklık: ${h.temp} • Nem: ${h.humidity} • Polen: ${h.pollen}</small>
            </div>
            <strong>${Number(h.weight).toFixed(1)} kg</strong>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderHarvestTab() {
  tabContent.innerHTML = `
    <div class="section-card">
      <div class="section-header">
        <div class="section-title">Bal Hasadı Kayıtları</div>
        <button class="primary-btn" id="newHarvestInsideBtn" type="button">+ Hasat Ekle</button>
      </div>
      <div class="item-list">
        ${
          state.harvests.length
            ? state.harvests
                .map(
                  (x) => `
            <div class="list-row">
              <div>
                <strong>${x.hiveName}</strong> (${x.date})<br />
                <small>${x.note || "-"}</small>
              </div>
              <span class="badge badge-ready">${Number(x.amount).toFixed(1)} kg</span>
            </div>
          `
                )
                .join("")
            : "<p>Henüz hasat kaydı yok.</p>"
        }
      </div>
    </div>
  `;
  document.getElementById("newHarvestInsideBtn").onclick = () => openHarvestModal();
}

function render() {
  updateStats();
  if (activeTab === "panel") renderPanel();
  else if (activeTab === "kovanlar") renderHivesTab();
  else if (activeTab === "kontroller") renderControlsTab();
  else if (activeTab === "sensorler") renderSensorsTab();
  else if (activeTab === "hasat") renderHarvestTab();
}

/* Modal İşlemleri */
function showModal(title, html, onSubmit) {
  modalTitle.textContent = title;
  modalForm.innerHTML = html;
  modalBackdrop.classList.remove("hidden");
  modalForm.onsubmit = (e) => {
    e.preventDefault();
    onSubmit(new FormData(modalForm));
    saveState();
    modalBackdrop.classList.add("hidden");
    render();
  };
}

function hiveOptions(selectedId) {
  return state.hives
    .map(
      (h) =>
        `<option value="${h.id}" ${h.id === selectedId ? "selected" : ""}>${h.name}</option>`
    )
    .join("");
}

function openControlModal(hiveId = "") {
  showModal(
    "Kontrol Kaydet",
    `
      <div class="field">
        <label>Kovan</label>
        <select name="hiveId" required>${hiveOptions(hiveId)}</select>
      </div>
      <div class="field">
        <label>Ana Arı Durumu</label>
        <select name="queenStatus">
          <option value="Ana Var">Ana Var</option>
          <option value="Kontrol Edilecek">Kontrol Edilecek</option>
          <option value="Ana Yok">Ana Yok</option>
        </select>
      </div>
      <div class="field">
        <label>Yeni Ağırlık (kg)</label>
        <input name="weight" type="number" step="0.1" placeholder="Örn: 39.5" />
      </div>
      <div class="field">
        <label>Not</label>
        <textarea name="note" rows="3" required placeholder="Kovan durumu, polen, yem/şurup notu..."></textarea>
      </div>
      <button class="modal-submit" type="submit">Kaydet</button>
    `,
    (fd) => {
      const h = state.hives.find((x) => x.id === fd.get("hiveId"));
      if (!h) return;
      const w = fd.get("weight");
      if (w) h.weight = Number(w);
      h.updatedAt = "Bugün";
      state.controls.unshift({
        id: "c" + Date.now(),
        hiveId: h.id,
        hiveName: h.name,
        date: new Date().toISOString().slice(0, 10),
        queenStatus: fd.get("queenStatus"),
        note: fd.get("note")
      });
    }
  );
}

function openHarvestModal(hiveId = "") {
  showModal(
    "Bal Hasadı Kaydet",
    `
      <div class="field">
        <label>Kovan</label>
        <select name="hiveId" required>${hiveOptions(hiveId)}</select>
      </div>
      <div class="field">
        <label>Hasat Miktarı (kg)</label>
        <input name="amount" type="number" step="0.1" required placeholder="Örn: 14.5" />
      </div>
      <div class="field">
        <label>Not</label>
        <input name="note" type="text" placeholder="Örn: Süzme çiçek balı" />
      </div>
      <button class="modal-submit" type="submit">Hasadı Kaydet</button>
    `,
    (fd) => {
      const h = state.hives.find((x) => x.id === fd.get("hiveId"));
      if (!h) return;
      state.harvests.unshift({
        id: "h" + Date.now(),
        hiveId: h.id,
        hiveName: h.name,
        date: new Date().toISOString().slice(0, 10),
        amount: Number(fd.get("amount")),
        note: fd.get("note")
      });
      h.status = "Sağlıklı";
      h.updatedAt = "Bugün";
    }
  );
}

function openAddHiveModal() {
  showModal(
    "Yeni Kovan Ekle",
    `
      <div class="field">
        <label>Kovan Adı</label>
        <input name="name" required placeholder="Örn: Kovan #05" />
      </div>
      <div class="field">
        <label>Irk</label>
        <input name="breed" value="Anadolu Irkı" required />
      </div>
      <div class="field">
        <label>Çerçeve Sayısı</label>
        <input name="frames" type="number" value="10" required />
      </div>
      <div class="field">
        <label>Arılık / Konum</label>
        <input name="location" value="Saray Mah." required />
      </div>
      <div class="field">
        <label>Ağırlık (kg)</label>
        <input name="weight" type="number" step="0.1" value="30.0" required />
      </div>
      <div class="field">
        <label>Durum</label>
        <select name="status">
          <option value="Sağlıklı">Sağlıklı</option>
          <option value="Hasada Hazır">Hasada Hazır</option>
          <option value="Takip">Takip</option>
        </select>
      </div>
      <button class="modal-submit" type="submit">Kovanı Ekle</button>
    `,
    (fd) => {
      state.hives.push({
        id: "k" + Date.now(),
        name: fd.get("name"),
        breed: fd.get("breed"),
        frames: Number(fd.get("frames")),
        location: fd.get("location"),
        weight: Number(fd.get("weight")),
        status: fd.get("status"),
        queen: "Ana Arı: Var",
        temp: "34.0°C",
        humidity: "%58",
        pollen: "Normal",
        updatedAt: "Bugün"
      });
    }
  );
}

function openEditHiveModal(hiveId) {
  const h = state.hives.find((x) => x.id === hiveId);
  if (!h) return;

  showModal(
    `${h.name} — Düzenle`,
    `
      <div class="field">
        <label>Kovan Adı</label>
        <input name="name" value="${h.name}" required />
      </div>
      <div class="field">
        <label>Irk</label>
        <input name="breed" value="${h.breed}" required />
      </div>
      <div class="field">
        <label>Çerçeve Sayısı</label>
        <input name="frames" type="number" value="${h.frames}" required />
      </div>
      <div class="field">
        <label>Arılık / Konum</label>
        <input name="location" value="${h.location}" required />
      </div>
      <div class="field">
        <label>Ağırlık (kg)</label>
        <input name="weight" type="number" step="0.1" value="${h.weight}" required />
      </div>
      <div class="field">
        <label>Ana Arı Bilgisi</label>
        <input name="queen" value="${h.queen}" />
      </div>
      <div class="field">
        <label>Durum</label>
        <select name="status">
          <option value="Sağlıklı" ${h.status === "Sağlıklı" ? "selected" : ""}>Sağlıklı</option>
          <option value="Hasada Hazır" ${h.status === "Hasada Hazır" ? "selected" : ""}>Hasada Hazır</option>
          <option value="Takip" ${h.status === "Takip" ? "selected" : ""}>Takip</option>
        </select>
      </div>
      <button class="modal-submit" type="submit">Değişiklikleri Kaydet</button>
    `,
    (fd) => {
      h.name = fd.get("name");
      h.breed = fd.get("breed");
      h.frames = Number(fd.get("frames"));
      h.location = fd.get("location");
      h.weight = Number(fd.get("weight"));
      h.queen = fd.get("queen");
      h.status = fd.get("status");
      h.updatedAt = "Bugün";
    }
  );
}

function deleteHive(hiveId) {
  const h = state.hives.find((x) => x.id === hiveId);
  if (!h) return;
  if (!confirm(`"${h.name}" kovanını ve ona ait kontrol/hasat kayıtlarını silmek istediğine emin misin?`)) {
    return;
  }
  state.hives = state.hives.filter((x) => x.id !== hiveId);
  state.controls = state.controls.filter((c) => c.hiveId !== hiveId);
  state.harvests = state.harvests.filter((x) => x.hiveId !== hiveId);
  saveState();
  render();
}

/* Olay Dinleyicileri */
navList.addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-btn");
  if (!btn) return;
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  activeTab = btn.dataset.tab;
  render();
});

tabContent.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === "control" || action === "note") openControlModal(id);
  if (action === "harvest") openHarvestModal(id);
  if (action === "edit") openEditHiveModal(id);
  if (action === "delete") deleteHive(id);
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  render();
});

document.getElementById("openControlModalBtn").onclick = () => openControlModal();
closeModalBtn.onclick = () => modalBackdrop.classList.add("hidden");
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) modalBackdrop.classList.add("hidden");
});

/* JSON Yedek Al / Yükle */
document.getElementById("exportJsonBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `isaxari-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
};

document.getElementById("importJsonInput").onchange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (Array.isArray(parsed.hives)) {
        state = parsed;
        saveState();
        render();
        alert("Yedek başarıyla yüklendi.");
      }
    } catch {
      alert("Geçersiz JSON dosyası.");
    }
  };
  reader.readAsText(file);
};

render();