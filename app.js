const APP_VERSION = "2.5.0";
const UPDATE_CHECK_URL = "https://isaxteknoloji.com/version.json";

const USERS_KEY = "isaxari_users_v1";
const SESSION_KEY = "isaxari_session_v1";
const THEME_KEY = "isaxari_theme";

const DEFAULT_USERS = [
  { username: "isaxari", displayName: "İsa Kabak", password: "" }
];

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
      queenYear: 2024,
      queenNote: "Ana Arı: Var",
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
      queenYear: 2025,
      queenNote: "Ana Arı: Var",
      temp: "34.8°C",
      humidity: "%62",
      pollen: "Çok İyi",
      updatedAt: "Bugün"
    }
  ],
  controls: [],
  feedings: [],
  harvests: [],
  reminders: []
};

/* Tema */
const themeToggleBtn = document.getElementById("themeToggleBtn");
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-theme", isDark);
  if (themeToggleBtn) {
    themeToggleBtn.textContent = isDark ? "☀️ Açık Tema" : "🌙 Koyu Tema";
  }
  localStorage.setItem(THEME_KEY, theme);
}
applyTheme(localStorage.getItem(THEME_KEY) || "light");
if (themeToggleBtn) {
  themeToggleBtn.onclick = () => {
    applyTheme(document.body.classList.contains("dark-theme") ? "light" : "dark");
  };
}

/* Kullanıcı Yönetimi */
function getUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) && list.length ? list : structuredClone(DEFAULT_USERS);
  } catch {
    return structuredClone(DEFAULT_USERS);
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getUserStorageKey(username) {
  return `isaxari_data_${username.toLowerCase()}`;
}

let currentUser = null;
let state = { hives: [], controls: [], feedings: [], harvests: [], reminders: [] };
let activeTab = "panel";
let searchQuery = "";

const authScreen = document.getElementById("authScreen");
const appShell = document.getElementById("appShell");
const loginTabBtn = document.getElementById("loginTabBtn");
const registerTabBtn = document.getElementById("registerTabBtn");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const loginError = document.getElementById("loginError");
const registerError = document.getElementById("registerError");

const tabContent = document.getElementById("tabContent");
const searchInput = document.getElementById("searchInput");
const navList = document.getElementById("navList");
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalForm = document.getElementById("modalForm");
const closeModalBtn = document.getElementById("closeModalBtn");

function loadUserData(username) {
  const key = getUserStorageKey(username);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return {
      hives: Array.isArray(parsed.hives) ? parsed.hives : [],
      controls: Array.isArray(parsed.controls) ? parsed.controls : [],
      feedings: Array.isArray(parsed.feedings) ? parsed.feedings : [],
      harvests: Array.isArray(parsed.harvests) ? parsed.harvests : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : []
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState() {
  if (!currentUser) return;
  try {
    localStorage.setItem(getUserStorageKey(currentUser.username), JSON.stringify(state));
  } catch (err) {
    alert("Cihaz depolama alanı doldu! Eski fotoğrafları silip JSON yedeği almanız önerilir.");
  }
}

/* Sürüm / Güncelleme Kontrolü */
async function checkForAppUpdate() {
  if (!navigator.onLine) return;
  try {
    const res = await fetch(UPDATE_CHECK_URL, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.version && data.version !== APP_VERSION && data.downloadUrl) {
      if (confirm(`İsaxArı'nın yeni sürümü (${data.version}) yayınlandı!\n\nYenilikler: ${data.notes || "Performans ve yeni özellikler."}\n\nİndirmek ister misin?`)) {
        window.open(data.downloadUrl, "_blank");
      }
    }
  } catch {
    // İnternet yoksa veya dosya henüz yüklenmediyse sessizce geç
  }
}

function startSession(user) {
  currentUser = user;
  localStorage.setItem(SESSION_KEY, user.username);
  state = loadUserData(user.username);
  document.getElementById("activeUserDisplayName").textContent = user.displayName;
  document.getElementById("activeUserHandle").textContent = `@${user.username} • v${APP_VERSION}`;
  authScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  render();
  checkForAppUpdate();
}

function logout() {
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
  appShell.classList.add("hidden");
  authScreen.classList.remove("hidden");
  loginForm.reset();
  loginError.classList.add("hidden");
}

/* Giriş / Kayıt Sekme Geçişi */
loginTabBtn.onclick = () => {
  loginTabBtn.classList.add("active");
  registerTabBtn.classList.remove("active");
  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");
  loginError.classList.add("hidden");
};

registerTabBtn.onclick = () => {
  registerTabBtn.classList.add("active");
  loginTabBtn.classList.remove("active");
  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  registerError.classList.add("hidden");
};

loginForm.onsubmit = (e) => {
  e.preventDefault();
  const username = document.getElementById("loginUsername").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;
  const users = getUsers();
  const found = users.find((u) => u.username.toLowerCase() === username && u.password === password);
  if (!found) {
    loginError.textContent = "Kullanıcı adı veya şifre hatalı.";
    loginError.classList.remove("hidden");
    return;
  }
  loginError.classList.add("hidden");
  startSession(found);
};

registerForm.onsubmit = (e) => {
  e.preventDefault();
  const displayName = document.getElementById("regDisplayName").value.trim();
  const username = document.getElementById("regUsername").value.trim().toLowerCase().replace(/\s+/g, "");
  const password = document.getElementById("regPassword").value;
  const users = getUsers();

  if (users.some((u) => u.username.toLowerCase() === username)) {
    registerError.textContent = "Bu kullanıcı adı zaten alınmış.";
    registerError.classList.remove("hidden");
    return;
  }

  const newUser = { username, displayName, password };
  users.push(newUser);
  saveUsers(users);
  registerError.classList.add("hidden");
  registerForm.reset();
  startSession(newUser);
};

document.getElementById("logoutBtn").onclick = logout;

/* Yardımcılar: Fotoğraf Sıkıştırma & Sesli Not */
function compressImage(file, maxWidth = 600, quality = 0.6) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function attachVoiceInput(btnId, textareaId) {
  const btn = document.getElementById(btnId);
  const ta = document.getElementById(textareaId);
  if (!btn || !ta) return;
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    btn.style.display = "none";
    return;
  }
  btn.onclick = () => {
    const rec = new SpeechRec();
    rec.lang = "tr-TR";
    rec.interimResults = false;
    btn.textContent = "🎙️ Dinleniyor...";
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      ta.value = (ta.value ? ta.value + " " : "") + text;
    };
    rec.onend = () => {
      btn.textContent = "🎤 Sesli Not";
    };
    rec.onerror = () => {
      btn.textContent = "🎤 Sesli Not";
    };
    rec.start();
  };
}

/* Ana Arı Yıllık Renk Kodu */
function getQueenColorInfo(year) {
  const y = Number(year);
  if (!y || Number.isNaN(y)) return { label: "Belirtilmedi", hex: "#94a3b8", bg: "rgba(148,163,184,0.18)" };
  const mod = y % 5;
  if (mod === 0) return { label: `${y} Mavi`, hex: "#2563eb", bg: "rgba(37,99,235,0.14)" };
  if (mod === 1) return { label: `${y} Beyaz`, hex: "#ffffff", bg: "rgba(226,232,240,0.4)" };
  if (mod === 2) return { label: `${y} Sarı`, hex: "#eab308", bg: "rgba(234,179,8,0.18)" };
  if (mod === 3) return { label: `${y} Kırmızı`, hex: "#dc2626", bg: "rgba(220,38,38,0.14)" };
  return { label: `${y} Yeşil`, hex: "#16a34a", bg: "rgba(22,163,74,0.16)" };
}

function getLastFeeding(hiveId) {
  return state.feedings.find((f) => f.hiveId === hiveId);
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
    `${h.name} ${h.breed} ${h.location} ${h.status} ${h.queenYear || ""} ${h.queenNote || ""}`
      .toLowerCase()
      .includes(q)
  );
}

/* Render Fonksiyonları */
function renderPanel() {
  const hives = filteredHives();
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueReminders = (state.reminders || []).filter((r) => !r.done && r.date <= todayStr);

  const reminderBanner = dueReminders.length
    ? `<div class="section-card" style="margin-bottom:14px; border-left:4px solid #eab308;">
        <strong>⏰ Yaklaşan / Bugünkü Hatırlatıcılar (${dueReminders.length}):</strong>
        ${dueReminders
          .map(
            (r) =>
              `<div style="margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
                <span><strong>${r.hiveName}</strong> — ${r.title} (${r.date})</span>
                <button class="mini-btn" data-action="done-reminder" data-id="${r.id}" type="button">✅ Tamam</button>
              </div>`
          )
          .join("")}
      </div>`
    : "";

  tabContent.innerHTML = `
    ${reminderBanner}
    <div class="hives-grid">
      ${hives
        .map((h) => {
          const qc = getQueenColorInfo(h.queenYear || 2026);
          const lastFeed = getLastFeeding(h.id);
          return `
          <article class="hive-card">
            <div class="hive-card-top">
              <div>
                <div class="hive-name">${h.name}</div>
                <div class="hive-sub">${h.breed} • ${h.frames} Çerçeve • ${h.location}</div>
              </div>
              <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
                <span class="badge ${getBadgeClass(h.status)}">${h.status}</span>
                <div class="icon-actions">
                  <button class="mini-btn" data-action="qr" data-id="${h.id}" type="button">📱 QR</button>
                  <button class="mini-btn" data-action="edit" data-id="${h.id}" type="button">✏️ Düzenle</button>
                  <button class="mini-btn danger" data-action="delete" data-id="${h.id}" type="button">🗑️ Sil</button>
                </div>
              </div>
            </div>

            <div class="hive-weight-row">
              <span class="hive-weight-icon">🍯</span>
              <span class="hive-weight">${Number(h.weight).toFixed(1)} kg</span>
              <span class="hive-date">Son ölçüm: ${h.updatedAt || "Bugün"}</span>
            </div>

            <div class="hive-meta">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span>👑 ${h.queenNote || "Ana Arı: Var"}</span>
                <span class="queen-badge" style="background:${qc.bg}">
                  <span class="q-dot" style="background:${qc.hex}"></span>${qc.label}
                </span>
              </div>
              <div>🌡️ ${h.temp || "34.0°C"} • 💧 Nem: ${h.humidity || "%58"} • 🌼 Polen: ${h.pollen || "Normal"}</div>
              <div class="feed-note-line">🧪 Son Besleme/İlaç: ${lastFeed ? `${lastFeed.type} (${lastFeed.date})` : "Kayıt yok"}</div>
            </div>

            <div class="card-actions">
              <button class="action-btn" data-action="control" data-id="${h.id}" type="button">+ Kontrol</button>
              <button class="action-btn" data-action="feed" data-id="${h.id}" type="button">🧪 Besle/İlaç</button>
              <button class="action-btn" data-action="reminder" data-id="${h.id}" type="button">⏰ Hatırlat</button>
              <button class="action-btn ${h.status === "Hasada Hazır" ? "highlight" : ""}" data-action="harvest" data-id="${h.id}" type="button">🍯 Hasat</button>
              <button class="action-btn" data-action="ai" data-id="${h.id}" type="button">🤖 AI</button>
            </div>
          </article>
        `;
        })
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
          .map((h) => {
            const qc = getQueenColorInfo(h.queenYear || 2026);
            return `
            <div class="list-row">
              <div>
                <strong>${h.name}</strong> — ${h.breed}, ${h.frames} Çerçeve (${h.location})<br />
                <small>${h.queenNote || "Ana Arı: Var"} • <span class="q-dot" style="background:${qc.hex}"></span> ${qc.label} • ${Number(h.weight).toFixed(1)} kg</small>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="badge ${getBadgeClass(h.status)}">${h.status}</span>
                <button class="mini-btn" data-action="ai" data-id="${h.id}" type="button">🤖 AI</button>
                <button class="mini-btn" data-action="qr" data-id="${h.id}" type="button">📱 QR</button>
                <button class="mini-btn" data-action="edit" data-id="${h.id}" type="button">✏️ Düzenle</button>
                <button class="mini-btn danger" data-action="delete" data-id="${h.id}" type="button">🗑️ Sil</button>
              </div>
            </div>
          `;
          })
          .join("")}
      </div>
    </div>
  `;
  document.getElementById("addHiveBtn").onclick = openAddHiveModal;
}

function renderControlsTab() {
  const q = searchQuery.trim().toLowerCase();
  const list = state.controls.filter((c) =>
    `${c.hiveName} ${c.note} ${c.queenStatus} ${c.date}`.toLowerCase().includes(q)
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
                ${c.photo ? `<div style="margin-top:8px;"><img src="${c.photo}" alt="Kontrol fotoğrafı" style="max-width:160px; border-radius:8px; border:1px solid #cbd5e1;" /></div>` : ""}
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="badge badge-healthy">${c.queenStatus}</span>
                <button class="mini-btn" data-action="edit-control" data-id="${c.id}" type="button">✏️ Düzenle</button>
                <button class="mini-btn danger" data-action="delete-control" data-id="${c.id}" type="button">🗑️ Sil</button>
              </div>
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

function renderFeedingTab() {
  const q = searchQuery.trim().toLowerCase();
  const list = state.feedings.filter((f) =>
    `${f.hiveName} ${f.type} ${f.amount} ${f.note} ${f.date}`.toLowerCase().includes(q)
  );
  tabContent.innerHTML = `
    <div class="section-card">
      <div class="section-header">
        <div class="section-title">Besleme ve Varroa / İlaçlama Kayıtları (${list.length})</div>
        <button class="primary-btn" id="newFeedInsideBtn" type="button">+ Besleme / İlaç Ekle</button>
      </div>
      <div class="item-list">
        ${
          list.length
            ? list
                .map(
                  (f) => `
            <div class="list-row">
              <div>
                <strong>${f.hiveName}</strong> (${f.date}) — <strong>${f.type}</strong> (${f.amount || "-"})<br />
                <small>${f.note || "-"}</small>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <button class="mini-btn" data-action="edit-feed" data-id="${f.id}" type="button">✏️ Düzenle</button>
                <button class="mini-btn danger" data-action="delete-feed" data-id="${f.id}" type="button">🗑️ Sil</button>
              </div>
            </div>
          `
                )
                .join("")
            : "<p>Henüz besleme veya ilaçlama kaydı yok.</p>"
        }
      </div>
    </div>
  `;
  document.getElementById("newFeedInsideBtn").onclick = () => openFeedModal();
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
              <small>Sıcaklık: ${h.temp || "34.0°C"} • Nem: ${h.humidity || "%58"} • Polen: ${h.pollen || "Normal"}</small>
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
  const q = searchQuery.trim().toLowerCase();
  const list = state.harvests.filter((x) =>
    `${x.hiveName} ${x.note || ""} ${x.date}`.toLowerCase().includes(q)
  );
  tabContent.innerHTML = `
    <div class="section-card">
      <div class="section-header">
        <div class="section-title">Bal Hasadı Kayıtları (${list.length})</div>
        <button class="primary-btn" id="newHarvestInsideBtn" type="button">+ Hasat Ekle</button>
      </div>
      <div class="item-list">
        ${
          list.length
            ? list
                .map(
                  (x) => `
            <div class="list-row">
              <div>
                <strong>${x.hiveName}</strong> (${x.date})<br />
                <small>${x.note || "-"}</small>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="badge badge-ready">${Number(x.amount).toFixed(1)} kg</span>
                <button class="mini-btn" data-action="edit-harvest" data-id="${x.id}" type="button">✏️ Düzenle</button>
                <button class="mini-btn danger" data-action="delete-harvest" data-id="${x.id}" type="button">🗑️ Sil</button>
              </div>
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
  else if (activeTab === "besleme") renderFeedingTab();
  else if (activeTab === "sensorler") renderSensorsTab();
  else if (activeTab === "hasat") renderHarvestTab();
}

/* Modal İşlemleri */
function showModal(title, html, onSubmit) {
  modalTitle.textContent = title;
  modalForm.innerHTML = html;
  modalBackdrop.classList.remove("hidden");
  modalForm.onsubmit = async (e) => {
    e.preventDefault();
    if (onSubmit) await onSubmit(new FormData(modalForm));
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

function queenYearOptions(selectedYear = 2026) {
  return [2026, 2025, 2024, 2023, 2022]
    .map((y) => {
      const info = getQueenColorInfo(y);
      return `<option value="${y}" ${Number(selectedYear) === y ? "selected" : ""}>${info.label}</option>`;
    })
    .join("");
}

/* QR Kod Modal */
function openQrModal(hiveId) {
  const h = state.hives.find((x) => x.id === hiveId);
  if (!h) return;
  const payload = JSON.stringify({ app: "isaxari", id: h.id, name: h.name, loc: h.location });
  showModal(
    `${h.name} — QR Etiketi`,
    `
      <div style="text-align:center; padding:12px;">
        <div id="qrBox" style="display:inline-block; padding:12px; background:#fff; border-radius:8px;"></div>
        <p style="margin-top:10px; font-weight:bold;">${h.name} (${h.location})</p>
        <small>${h.breed} • ${h.frames} Çerçeve • Ana Yılı: ${h.queenYear || "-"}</small>
      </div>
      <button class="modal-submit" type="button" onclick="window.print()">🖨️ Etiketi Yazdır</button>
    `,
    () => {}
  );
  const qrBox = document.getElementById("qrBox");
  if (typeof QRCode !== "undefined" && qrBox) {
    new QRCode(qrBox, { text: payload, width: 180, height: 180 });
  } else if (qrBox) {
    qrBox.textContent = "QR kütüphanesi yüklenemedi (internet bağlantısını kontrol edin).";
  }
}

/* Hatırlatıcı Modal */
function openReminderModal(hiveId = "") {
  showModal(
    "Hatırlatıcı Ekle",
    `
      <div class="field"><label>Kovan</label><select name="hiveId" required>${hiveOptions(hiveId)}</select></div>
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
      <div class="field"><label>Hatırlatma</label><input name="title" type="text" required placeholder="Örn: Şurup ver / Ana kontrolü" /></div>
      <button class="modal-submit" type="submit">Hatırlatıcı Kaydet</button>
    `,
    (fd) => {
      const h = state.hives.find((x) => x.id === fd.get("hiveId"));
      if (!h) return;
      state.reminders.unshift({
        id: "r" + Date.now(),
        hiveId: h.id,
        hiveName: h.name,
        date: fd.get("date"),
        title: fd.get("title"),
        done: false
      });
    }
  );
}

function openControlModal(hiveId = "") {
  showModal(
    "Kontrol Kaydet",
    `
      <div class="field"><label>Kovan</label><select name="hiveId" required>${hiveOptions(hiveId)}</select></div>
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
      <div class="field"><label>Ana Arı Durumu</label><select name="queenStatus"><option value="Ana Var">Ana Var</option><option value="Kontrol Edilecek">Kontrol Edilecek</option><option value="Ana Yok">Ana Yok</option></select></div>
      <div class="field"><label>Yeni Ağırlık (kg)</label><input name="weight" type="number" step="0.1" placeholder="Örn: 39.5" /></div>
      <div class="field">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <label>Not</label>
          <button type="button" id="voiceNoteBtn" class="mini-btn">🎤 Sesli Not</button>
        </div>
        <textarea id="controlNoteTa" name="note" rows="3" required placeholder="Kovan durumu, polen, yavru durumu..."></textarea>
      </div>
      <div class="field"><label>Fotoğraf (Opsiyonel)</label><input name="photo" type="file" accept="image/*" capture="environment" /></div>
      <button class="modal-submit" type="submit">Kaydet</button>
    `,
    async (fd) => {
      const h = state.hives.find((x) => x.id === fd.get("hiveId"));
      if (!h) return;
      const w = fd.get("weight");
      if (w) h.weight = Number(w);
      h.updatedAt = "Bugün";

      let photoData = null;
      const file = fd.get("photo");
      if (file && file.size > 0) {
        photoData = await compressImage(file);
      }

      state.controls.unshift({
        id: "c" + Date.now(),
        hiveId: h.id,
        hiveName: h.name,
        date: fd.get("date"),
        queenStatus: fd.get("queenStatus"),
        note: fd.get("note"),
        photo: photoData
      });
    }
  );
  attachVoiceInput("voiceNoteBtn", "controlNoteTa");
}

function openEditControlModal(id) {
  const c = state.controls.find((x) => x.id === id);
  if (!c) return;
  showModal(
    "Kontrol Kaydını Düzenle",
    `
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${c.date}" required /></div>
      <div class="field"><label>Ana Arı Durumu</label><select name="queenStatus"><option value="Ana Var" ${c.queenStatus === "Ana Var" ? "selected" : ""}>Ana Var</option><option value="Kontrol Edilecek" ${c.queenStatus === "Kontrol Edilecek" ? "selected" : ""}>Kontrol Edilecek</option><option value="Ana Yok" ${c.queenStatus === "Ana Yok" ? "selected" : ""}>Ana Yok</option></select></div>
      <div class="field"><label>Not</label><textarea name="note" rows="3" required>${c.note}</textarea></div>
      <button class="modal-submit" type="submit">Güncelle</button>
    `,
    (fd) => {
      c.date = fd.get("date");
      c.queenStatus = fd.get("queenStatus");
      c.note = fd.get("note");
    }
  );
}

function deleteControl(id) {
  if (!confirm("Bu kontrol kaydını silmek istediğine emin misin?")) return;
  state.controls = state.controls.filter((x) => x.id !== id);
  saveState();
  render();
}

function openFeedModal(hiveId = "") {
  showModal(
    "Besleme / Varroa İlaçlama Kaydet",
    `
      <div class="field"><label>Kovan</label><select name="hiveId" required>${hiveOptions(hiveId)}</select></div>
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
      <div class="field"><label>İşlem Türü</label><select name="type"><option value="Şurup (1:1)">Şurup (1:1)</option><option value="Şurup (2:1)">Şurup (2:1)</option><option value="Fondan / Arı Keki">Fondan / Arı Keki</option><option value="Tamamlayıcı Arı Yemi">Tamamlayıcı Arı Yemi</option><option value="Varroa İlacı / Oksalik Asit">Varroa İlacı / Oksalik Asit</option></select></div>
      <div class="field"><label>Miktar</label><input name="amount" type="text" required placeholder="Örn: 1.5 L veya 500 g" /></div>
      <div class="field"><label>Not</label><textarea name="note" rows="2" placeholder="Uygulama notu..."></textarea></div>
      <button class="modal-submit" type="submit">Kaydet</button>
    `,
    (fd) => {
      const h = state.hives.find((x) => x.id === fd.get("hiveId"));
      if (!h) return;
      state.feedings.unshift({
        id: "f" + Date.now(),
        hiveId: h.id,
        hiveName: h.name,
        date: fd.get("date"),
        type: fd.get("type"),
        amount: fd.get("amount"),
        note: fd.get("note")
      });
      h.updatedAt = "Bugün";
    }
  );
}

function openEditFeedModal(id) {
  const f = state.feedings.find((x) => x.id === id);
  if (!f) return;
  showModal(
    "Besleme / İlaç Kaydını Düzenle",
    `
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${f.date}" required /></div>
      <div class="field"><label>İşlem Türü</label><input name="type" value="${f.type}" required /></div>
      <div class="field"><label>Miktar</label><input name="amount" value="${f.amount}" required /></div>
      <div class="field"><label>Not</label><textarea name="note" rows="2">${f.note || ""}</textarea></div>
      <button class="modal-submit" type="submit">Güncelle</button>
    `,
    (fd) => {
      f.date = fd.get("date");
      f.type = fd.get("type");
      f.amount = fd.get("amount");
      f.note = fd.get("note");
    }
  );
}

function deleteFeed(id) {
  if (!confirm("Bu besleme/ilaç kaydını silmek istediğine emin misin?")) return;
  state.feedings = state.feedings.filter((x) => x.id !== id);
  saveState();
  render();
}

function openHarvestModal(hiveId = "") {
  showModal(
    "Bal Hasadı Kaydet",
    `
      <div class="field"><label>Kovan</label><select name="hiveId" required>${hiveOptions(hiveId)}</select></div>
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
      <div class="field"><label>Hasat Miktarı (kg)</label><input name="amount" type="number" step="0.1" required placeholder="Örn: 14.5" /></div>
      <div class="field"><label>Not</label><input name="note" type="text" placeholder="Örn: Süzme çiçek balı" /></div>
      <button class="modal-submit" type="submit">Hasadı Kaydet</button>
    `,
    (fd) => {
      const h = state.hives.find((x) => x.id === fd.get("hiveId"));
      if (!h) return;
      state.harvests.unshift({
        id: "h" + Date.now(),
        hiveId: h.id,
        hiveName: h.name,
        date: fd.get("date"),
        amount: Number(fd.get("amount")),
        note: fd.get("note")
      });
      h.status = "Sağlıklı";
      h.updatedAt = "Bugün";
    }
  );
}

function openEditHarvestModal(id) {
  const x = state.harvests.find((h) => h.id === id);
  if (!x) return;
  showModal(
    "Hasat Kaydını Düzenle",
    `
      <div class="field"><label>Tarih</label><input name="date" type="date" value="${x.date}" required /></div>
      <div class="field"><label>Hasat Miktarı (kg)</label><input name="amount" type="number" step="0.1" value="${x.amount}" required /></div>
      <div class="field"><label>Not</label><input name="note" type="text" value="${x.note || ""}" /></div>
      <button class="modal-submit" type="submit">Güncelle</button>
    `,
    (fd) => {
      x.date = fd.get("date");
      x.amount = Number(fd.get("amount"));
      x.note = fd.get("note");
    }
  );
}

function deleteHarvest(id) {
  if (!confirm("Bu hasat kaydını silmek istediğine emin misin?")) return;
  state.harvests = state.harvests.filter((x) => x.id !== id);
  saveState();
  render();
}

function openAddHiveModal() {
  showModal(
    "Yeni Kovan Ekle",
    `
      <div class="field"><label>Kovan Adı</label><input name="name" required placeholder="Örn: Kovan #03" /></div>
      <div class="field"><label>Irk</label><input name="breed" value="Anadolu Irkı" required /></div>
      <div class="field"><label>Çerçeve Sayısı</label><input name="frames" type="number" value="10" required /></div>
      <div class="field"><label>Arılık / Konum</label><input name="location" value="Saray Mah." required /></div>
      <div class="field"><label>Ağırlık (kg)</label><input name="weight" type="number" step="0.1" value="30.0" required /></div>
      <div class="field"><label>Ana Arı Yılı</label><select name="queenYear">${queenYearOptions(2026)}</select></div>
      <div class="field"><label>Durum</label><select name="status"><option value="Sağlıklı">Sağlıklı</option><option value="Hasada Hazır">Hasada Hazır</option><option value="Takip">Takip</option></select></div>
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
        queenYear: Number(fd.get("queenYear")),
        queenNote: "Ana Arı: Var",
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
      <div class="field"><label>Kovan Adı</label><input name="name" value="${h.name}" required /></div>
      <div class="field"><label>Irk</label><input name="breed" value="${h.breed}" required /></div>
      <div class="field"><label>Çerçeve Sayısı</label><input name="frames" type="number" value="${h.frames}" required /></div>
      <div class="field"><label>Arılık / Konum</label><input name="location" value="${h.location}" required /></div>
      <div class="field"><label>Ağırlık (kg)</label><input name="weight" type="number" step="0.1" value="${h.weight}" required /></div>
      <div class="field"><label>Ana Arı Yılı</label><select name="queenYear">${queenYearOptions(h.queenYear || 2026)}</select></div>
      <div class="field"><label>Ana Arı Notu</label><input name="queenNote" value="${h.queenNote || "Ana Arı: Var"}" /></div>
      <div class="field"><label>Durum</label><select name="status"><option value="Sağlıklı" ${h.status === "Sağlıklı" ? "selected" : ""}>Sağlıklı</option><option value="Hasada Hazır" ${h.status === "Hasada Hazır" ? "selected" : ""}>Hasada Hazır</option><option value="Takip" ${h.status === "Takip" ? "selected" : ""}>Takip</option></select></div>
      <button class="modal-submit" type="submit">Değişiklikleri Kaydet</button>
    `,
    (fd) => {
      h.name = fd.get("name");
      h.breed = fd.get("breed");
      h.frames = Number(fd.get("frames"));
      h.location = fd.get("location");
      h.weight = Number(fd.get("weight"));
      h.queenYear = Number(fd.get("queenYear"));
      h.queenNote = fd.get("queenNote");
      h.status = fd.get("status");
      h.updatedAt = "Bugün";
    }
  );
}

function deleteHive(hiveId) {
  const h = state.hives.find((x) => x.id === hiveId);
  if (!h) return;
  if (!confirm(`"${h.name}" kovanını ve ona ait tüm kayıtları silmek istediğine emin misin?`)) return;
  state.hives = state.hives.filter((x) => x.id !== hiveId);
  state.controls = state.controls.filter((c) => c.hiveId !== hiveId);
  state.feedings = state.feedings.filter((f) => f.hiveId !== hiveId);
  state.harvests = state.harvests.filter((x) => x.hiveId !== hiveId);
  state.reminders = (state.reminders || []).filter((r) => r.hiveId !== hiveId);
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
  if (action === "ai") openAiModal(id);
  if (action === "qr") openQrModal(id);
  if (action === "reminder") openReminderModal(id);
  if (action === "done-reminder") {
    const r = (state.reminders || []).find((x) => x.id === id);
    if (r) { r.done = true; saveState(); render(); }
  }
  if (action === "control") openControlModal(id);
  if (action === "feed") openFeedModal(id);
  if (action === "harvest") openHarvestModal(id);
  if (action === "edit") openEditHiveModal(id);
  if (action === "delete") deleteHive(id);
  if (action === "edit-control") openEditControlModal(id);
  if (action === "delete-control") deleteControl(id);
  if (action === "edit-feed") openEditFeedModal(id);
  if (action === "delete-feed") deleteFeed(id);
  if (action === "edit-harvest") openEditHarvestModal(id);
  if (action === "delete-harvest") deleteHarvest(id);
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

/* Excel (CSV) Dışa Aktarma */
document.getElementById("exportCsvBtn").onclick = () => {
  const rows = [["Bölüm", "Kovan", "Tarih", "Irk / Tür", "Miktar / Ağırlık", "Konum / Durum", "Not"]];
  state.hives.forEach((h) => {
    rows.push(["Kovan", h.name, h.updatedAt || "", h.breed, `${h.weight} kg`, `${h.location} (${h.status})`, `Ana Yılı: ${h.queenYear || "-"}`]);
  });
  state.controls.forEach((c) => {
    rows.push(["Kontrol", c.hiveName, c.date, c.queenStatus, "", "", c.note]);
  });
  state.feedings.forEach((f) => {
    rows.push(["Besleme/İlaç", f.hiveName, f.date, f.type, f.amount, "", f.note || ""]);
  });
  state.harvests.forEach((x) => {
    rows.push(["Hasat", x.hiveName, x.date, "Bal Hasadı", `${x.amount} kg`, "", x.note || ""]);
  });
  const csvContent =
    "\uFEFF" +
    rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `isaxari-${currentUser ? currentUser.username : "rapor"}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
};

/* JSON Yedek Al / Yükle */
document.getElementById("exportJsonBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `isaxari-${currentUser ? currentUser.username : "yedek"}-${new Date().toISOString().slice(0, 10)}.json`;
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
        state = {
          hives: parsed.hives,
          controls: Array.isArray(parsed.controls) ? parsed.controls : [],
          feedings: Array.isArray(parsed.feedings) ? parsed.feedings : [],
          harvests: Array.isArray(parsed.harvests) ? parsed.harvests : [],
          reminders: Array.isArray(parsed.reminders) ? parsed.reminders : []
        };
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

/* Açılışta Oturum Kontrolü */
const savedUsername = localStorage.getItem(SESSION_KEY);
if (savedUsername) {
  const user = getUsers().find((u) => u.username.toLowerCase() === savedUsername.toLowerCase());
  if (user) {
    startSession(user);
  }
}

/* EVREN Yapay Zeka Asistanı */
const EVREN_API_URL = "https://evren-llmapi.ssyz.org.tr/v1/chat/completions";
const EVREN_MODEL = "qwen3-vl-30b";
const EVREN_KEY_STORAGE = "evren_api_key";

function getEvrenApiKey() {
  return localStorage.getItem(EVREN_KEY_STORAGE) || "";
}

function saveEvrenApiKey(key) {
  localStorage.setItem(EVREN_KEY_STORAGE, key.trim());
}

async function isaxAriYapayZekaSor(soru, kovanOzeti = "") {
  const apiKey = getEvrenApiKey();
  if (!apiKey) {
    throw new Error("Önce EVREN API anahtarını girmeniz gerekiyor.");
  }

  const sistemMesaji =
    "Sen Gülnar ve Anamur (Mersin) bölgesini bilen uzman bir arıcılık asistanısın. " +
    "Yanıtların kısa, doğrudan uygulanabilir ve Türkçe olsun.";

  const kullaniciMesaji = kovanOzeti
    ? `Kovan Bilgisi:\n${kovanOzeti}\n\nSoru/İstek: ${soru}`
    : soru;

  const response = await fetch(EVREN_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey
    },
    body: JSON.stringify({
      model: EVREN_MODEL,
      messages: [
        { role: "system", content: sistemMesaji },
        { role: "user", content: kullaniciMesaji }
      ],
      max_tokens: 1024,
      temperature: 0.5
    })
  });

  if (!response.ok) {
    const hataMetni = await response.text();
    throw new Error(`API Hatası (${response.status}): ${hataMetni}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/* Kovan Kartı İçin AI Asistan Penceresi (Modal) */
function escapeAttr(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function openAiModal(hiveId) {
  const h = state.hives.find((x) => x.id === hiveId);
  if (!h) return;

  const lastFeed = getLastFeeding(h.id);
  const savedKey = getEvrenApiKey();
  const kovanOzeti =
    `Ad: ${h.name}, Irk: ${h.breed}, Çerçeve: ${h.frames}, Konum: ${h.location}, ` +
    `Ağırlık: ${Number(h.weight).toFixed(1)} kg, Durum: ${h.status}, ` +
    `Ana Arı Yılı: ${h.queenYear || "-"}, ` +
    `Son Besleme/İlaç: ${lastFeed ? `${lastFeed.type} (${lastFeed.date})` : "Kayıt yok"}`;

  showModal(
    `${h.name} — 🤖 AI Asistan`,
    `
      <div class="field">
        <label>EVREN API Anahtarı</label>
        <input id="aiKeyInput" type="password" value="${escapeAttr(savedKey)}" placeholder="evren_llm_..." />
      </div>
      <div class="field">
        <label>Sorunuz</label>
        <textarea id="aiQuestionInput" rows="2" placeholder="Örn: Bu hafta nasıl bakım ve besleme yapmalıyım?">Bu kovana bu hafta nasıl bir bakım ve besleme yapmalıyım?</textarea>
      </div>
      <button type="button" id="askAiSubmitBtn" class="modal-submit">🤖 Yapay Zekaya Sor</button>
      <div id="aiResultBox" style="margin-top:12px; padding:10px; border-radius:8px; background:rgba(148,163,184,0.12); white-space:pre-wrap; min-height:48px;"></div>
    `,
    () => {}
  );

  const askBtn = document.getElementById("askAiSubmitBtn");
  const resultBox = document.getElementById("aiResultBox");
  askBtn.onclick = async () => {
    const keyVal = document.getElementById("aiKeyInput").value.trim();
    const qVal = document.getElementById("aiQuestionInput").value.trim();
    if (keyVal) saveEvrenApiKey(keyVal);
    if (!qVal) {
      resultBox.textContent = "Lütfen bir soru yazın.";
      return;
    }
    askBtn.disabled = true;
    resultBox.textContent = "Yapay zeka analiz ediyor...";
    try {
      const yanit = await isaxAriYapayZekaSor(qVal, kovanOzeti);
      resultBox.textContent = yanit;
    } catch (err) {
      resultBox.textContent = "Hata: " + err.message;
    } finally {
      askBtn.disabled = false;
    }
  };
}
