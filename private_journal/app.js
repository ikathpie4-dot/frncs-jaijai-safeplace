/* ================================================================
   CONFIG — Our Little Universe
   ================================================================ */
const CONFIG = {
  DISCORD_ID_1: "285061795029450754",
  DISCORD_ID_2: "591587857454465041",

  SITE_TITLE: "SAFE SPACE",
  FALLBACK_NAME_1: "Profile 1",
  FALLBACK_NAME_2: "Profile 2",
  FOOTER_TEXT: "SAFE SPACE — A little place that belongs to us.",

  POLL_MS: 15000,

  AUDIO_TRACK_URL: "Gigi Perez - Sailor Song (Lyrics).mp3",
  DEFAULT_VOLUME: 0.5,
  AUTOPLAY: true,
  AUDIO_TRACK_TITLE: "Sailor Song",
  AUDIO_TRACK_ARTIST: "Gigi Perez",
  AUTO_FETCH_LYRICS: true,
  AUTO_FETCH_METADATA: true,
  LRC_TEXT: ``
};

/* ---------------- HEADER & BRANDING ---------------- */
const resolvedNames = [CONFIG.FALLBACK_NAME_1, CONFIG.FALLBACK_NAME_2];

function syncPageTitleAndSubtitle() {
  const pairLabel = `${resolvedNames[0]} · ${resolvedNames[1]}`;
  const subtitleEl = document.getElementById("couple-subtitle");
  if (subtitleEl) subtitleEl.textContent = pairLabel;
  document.title = `${pairLabel} — ${CONFIG.SITE_TITLE}`;
}

(function initStaticCopy() {
  const footerEl = document.getElementById("site-footer");
  if (footerEl) footerEl.textContent = CONFIG.FOOTER_TEXT;
  syncPageTitleAndSubtitle();
})();

/* ---------------- UTILITIES ---------------- */
function showToast(message, isError = false) {
  const region = document.getElementById("toast-region");
  if (!region) return;
  const el = document.createElement("div");
  el.className = `toast${isError ? " error" : ""}`;
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function readAndOptimizeImage(file, maxDim = 1400) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      if (!file.type.startsWith("image/")) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.86));
        } catch (err) {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

/* ---------------- CLOUD SYNC BRIDGE (/api/journal/data -> Supabase) ---------------- */
async function cloudSave(key, value) {
  if (!window.location.protocol.startsWith("http")) return;
  try {
    const res = await fetch("/api/journal/data", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Could not sync to cloud.", true);
    }
  } catch (e) {
    showToast("Network error while syncing.", true);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function makeCoverSvgDataUrl(title, artist) {
  const safeTitle = escapeHtml((title || "Our Song").slice(0, 22));
  const safeArtist = escapeHtml((artist || "Our Little Universe").slice(0, 28));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="100%" height="100%" fill="#35213F"/><rect x="14" y="14" width="212" height="212" fill="none" stroke="#C7A9DF" stroke-opacity="0.45"/><text x="120" y="108" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#FAF5FC">${safeTitle}</text><text x="120" y="142" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#C7A9DF">${safeArtist}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* ---------------- RELATIONSHIP COUNTER (since Feb 20, 2026) ---------------- */
(function initRelationshipCounter() {
  const numEl = document.getElementById("days-count");
  const unitEl = document.getElementById("days-unit");
  const detailEl = document.getElementById("counter-detail");
  if (!numEl) return;

  function updateCounter() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(2026, 1, 20); // February 20, 2026
    const diffDays = Math.max(0, Math.round((today - start) / 86400000));
    numEl.textContent = String(diffDays);
    if (unitEl) unitEl.textContent = diffDays === 1 ? "day together" : "days together";
    if (detailEl) {
      const months = Math.floor(diffDays / 30);
      const rem = diffDays % 30;
      detailEl.textContent = months > 0
        ? `${months} ${months === 1 ? "month" : "months"} & ${rem} ${rem === 1 ? "day" : "days"} of our story.`
        : "Every quiet day since our beginning.";
    }
  }
  updateCounter();
})();

/* ---------------- DAILY MESSAGE (localStorage) ---------------- */
(function initDailyMessage() {
  const STORAGE_KEY = "universe_daily_note_v1";
  const textEl = document.getElementById("daily-message-text");
  const editBtn = document.getElementById("edit-daily-btn");
  const form = document.getElementById("daily-edit-form");
  const input = document.getElementById("daily-message-input");
  const cancelBtn = document.getElementById("cancel-daily-btn");
  if (!textEl || !editBtn || !form || !input) return;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) textEl.textContent = `“${saved}”`;
  } catch (e) { /* ignore */ }

  editBtn.addEventListener("click", () => {
    input.value = textEl.textContent.replace(/^[“"]|[”"]$/g, "").trim();
    form.hidden = false;
    input.focus();
  });

  cancelBtn.addEventListener("click", () => { form.hidden = true; });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    textEl.textContent = `“${val}”`;
    try { localStorage.setItem(STORAGE_KEY, val); } catch (err) { /* ignore */ }
    cloudSave("daily_note", val);
    form.hidden = true;
  });
})();

/* ---------------- HERO PHOTOGRAPH (localStorage) ---------------- */
(function initHeroPhoto() {
  const STORAGE_KEY = "universe_hero_photo_v1";
  const input = document.getElementById("hero-photo-input");
  const img = document.getElementById("hero-photo-img");
  const placeholder = document.getElementById("hero-photo-placeholder");
  const captionEl = document.getElementById("hero-photo-caption");
  const CAPTION_KEY = "universe_hero_caption_v1";
  if (!input || !img || !placeholder) return;

  const applyPhoto = (dataUrl) => {
    if (!dataUrl) return;
    img.src = dataUrl;
    img.hidden = false;
    placeholder.hidden = true;
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) applyPhoto(saved);
    const savedCap = localStorage.getItem(CAPTION_KEY);
    if (savedCap && captionEl) captionEl.textContent = savedCap;
  } catch (e) { /* ignore storage errors */ }

  if (captionEl) {
    captionEl.addEventListener("click", () => {
      const next = window.prompt("Edit photograph caption:", captionEl.textContent);
      if (next === null || !next.trim()) return;
      captionEl.textContent = next.trim();
      try { localStorage.setItem(CAPTION_KEY, next.trim()); } catch (e) { /* ignore */ }
      cloudSave("hero_caption", next.trim());
      showToast("Photograph caption updated.");
    });
  }

  input.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const result = await readAndOptimizeImage(file, 1400);
    input.value = "";
    if (!result) {
      showToast("Could not read that image.", true);
      return;
    }
    applyPhoto(result);
    try {
      localStorage.setItem(STORAGE_KEY, result);
    } catch (err) { /* ignore */ }
    cloudSave("hero_photo", result);
    showToast("Photograph updated & synced.");
  });
})();

/* ---------------- 02. OUR STORY — RELATIONSHIP TIMELINE (IndexedDB) ---------------- */
(function initStoryTimeline() {
  const DB_NAME = "safe_space_story_db";
  const STORE_NAME = "milestones";
  const FALLBACK_KEY = "safe_space_story_v1";

  const container = document.getElementById("story-timeline");
  const addBtn = document.getElementById("add-milestone-btn");
  const sortBtn = document.getElementById("story-sort-btn");
  const form = document.getElementById("story-form");
  const formHeading = document.getElementById("story-form-heading");
  const editIdInput = document.getElementById("story-edit-id");
  const typeInput = document.getElementById("story-type-input");
  const dateInput = document.getElementById("story-date-input");
  const titleInput = document.getElementById("story-title-input");
  const locationInput = document.getElementById("story-location-input");
  const photoInput = document.getElementById("story-photo-input");
  const descInput = document.getElementById("story-desc-input");
  const previewWrap = document.getElementById("story-photo-preview");
  const cancelBtn = document.getElementById("cancel-story-btn");

  if (!container || !form) return;

  let milestones = [];
  let oldestFirst = true;
  let draftPhoto = "";

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("No IndexedDB"));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadAll() {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      try {
        const raw = localStorage.getItem(FALLBACK_KEY);
        if (raw) return JSON.parse(raw);
      } catch (err) { /* ignore */ }
      return [];
    }
  }

  async function saveItem(item) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      try {
        const next = milestones.filter((x) => x.id !== item.id).concat(item);
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(next));
      } catch (err) { /* ignore */ }
    }
  }

  async function deleteItem(id) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      try {
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(milestones.filter((x) => x.id !== id)));
      } catch (err) { /* ignore */ }
    }
  }

  function formatDate(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }

  function renderPreview() {
    previewWrap.innerHTML = "";
    if (!draftPhoto) return;
    const chip = document.createElement("div");
    chip.className = "preview-chip";
    chip.innerHTML = `<img src="${draftPhoto}" alt=""><button type="button" title="Remove">&times;</button>`;
    chip.querySelector("button").addEventListener("click", () => {
      draftPhoto = "";
      renderPreview();
    });
    previewWrap.appendChild(chip);
  }

  function render() {
    const sorted = [...milestones].sort((a, b) => {
      const cmp = String(a.date || "").localeCompare(String(b.date || ""));
      return oldestFirst ? cmp : -cmp;
    });

    container.innerHTML = "";
    if (!sorted.length) {
      container.innerHTML = `
        <div class="journal-empty">
          Your story begins on February 20, 2026. Click “+ Add Milestone” above to record your real moments together.
        </div>
      `;
      return;
    }

    sorted.forEach((m, idx) => {
      const pageNum = String(idx + 1).padStart(2, "0");
      const el = document.createElement("article");
      el.className = `story-page${m.photo ? "" : " no-photo"}`;
      el.innerHTML = `
        <div class="story-page-copy">
          <div class="story-folio">
            <span>Page ${pageNum}</span>
            <span>· ${escapeHtml(formatDate(m.date))}</span>
            ${m.location ? `<span>· ${escapeHtml(m.location)}</span>` : ""}
            ${m.type ? `<span class="story-type-note">${escapeHtml(m.type)}</span>` : ""}
          </div>
          <h3 class="story-page-title">${escapeHtml(m.title)}</h3>
          <p class="story-page-desc">${escapeHtml(m.description)}</p>
          <div class="entry-actions">
            <button type="button" class="btn-link js-ms-edit">Edit</button>
            <button type="button" class="btn-link js-ms-del">Delete</button>
          </div>
        </div>
        ${m.photo ? `<figure class="story-page-photo"><img src="${m.photo}" alt="${escapeHtml(m.title)}"></figure>` : ""}
      `;

      el.querySelector(".js-ms-edit").addEventListener("click", () => {
        editIdInput.value = m.id;
        formHeading.textContent = "EDIT MILESTONE";
        typeInput.value = m.type || "";
        dateInput.value = m.date || "";
        titleInput.value = m.title || "";
        locationInput.value = m.location || "";
        descInput.value = m.description || "";
        draftPhoto = m.photo || "";
        renderPreview();
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      el.querySelector(".js-ms-del").addEventListener("click", async () => {
        if (!window.confirm(`Delete milestone "${m.title}"?`)) return;
        await deleteItem(m.id);
        milestones = milestones.filter((x) => x.id !== m.id);
        render();
      });

      container.appendChild(el);
    });
  }

  addBtn.addEventListener("click", () => {
    editIdInput.value = "";
    formHeading.textContent = "NEW TIMELINE MILESTONE";
    form.reset();
    dateInput.value = "2026-02-20";
    draftPhoto = "";
    renderPreview();
    form.hidden = !form.hidden;
  });

  cancelBtn.addEventListener("click", () => {
    form.hidden = true;
    form.reset();
    draftPhoto = "";
    renderPreview();
  });

  photoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      draftPhoto = String(reader.result || "");
      renderPreview();
    };
    reader.readAsDataURL(file);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = editIdInput.value || ("ms_" + Date.now());
    const item = {
      id,
      type: typeInput.value.trim(),
      date: dateInput.value,
      title: titleInput.value.trim(),
      location: locationInput.value.trim(),
      description: descInput.value.trim(),
      photo: draftPhoto
    };
    await saveItem(item);
    const idx = milestones.findIndex((x) => x.id === id);
    if (idx >= 0) milestones[idx] = item;
    else milestones.push(item);
    cloudSave("milestones", milestones);
    form.reset();
    draftPhoto = "";
    renderPreview();
    form.hidden = true;
    render();
    showToast("Milestone saved & synced.");
  });

  sortBtn.addEventListener("click", () => {
    oldestFirst = !oldestFirst;
    sortBtn.textContent = oldestFirst ? "Oldest first" : "Newest first";
    render();
  });

  window.hydrateMilestones = (list) => {
    if (!Array.isArray(list)) return;
    milestones = list;
    render();
  };

  loadAll().then((loaded) => {
    milestones = loaded;
    render();
  });
})();

/* ---------------- 03. JOURNAL — OUR MEMORIES (IndexedDB + Lightbox) ---------------- */
(function initJournal() {
  const DB_NAME = "safe_space_journal_db";
  const STORE_NAME = "entries";
  const FALLBACK_KEY = "safe_space_journal_v2";

  const container = document.getElementById("journal-entries");
  const addBtn = document.getElementById("add-memory-btn");
  const cancelBtn = document.getElementById("cancel-memory-btn");
  const form = document.getElementById("memory-form");
  const formHeading = document.getElementById("memory-form-heading");
  const editIdInput = document.getElementById("memory-edit-id");
  const titleInput = document.getElementById("memory-title-input");
  const dateInput = document.getElementById("memory-date-input");
  const locationInput = document.getElementById("memory-location-input");
  const albumInput = document.getElementById("memory-album-input");
  const songInput = document.getElementById("memory-song-input");
  const descInput = document.getElementById("memory-desc-input");
  const captionInput = document.getElementById("memory-caption-input");
  const fileInput = document.getElementById("memory-file-input");
  const previewWrap = document.getElementById("composer-media-preview");
  const searchInput = document.getElementById("journal-search");
  const albumPills = document.getElementById("album-pills");
  const sortBtn = document.getElementById("sort-toggle-btn");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbText = document.getElementById("lightbox-text");
  const lbMeta = document.getElementById("lightbox-meta");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  if (!container || !form) return;

  const DEFAULT_ENTRIES = [
    {
      id: "entry_1",
      title: "The night our story started",
      date: "2026-02-20",
      location: "Late Night Call",
      album: "Firsts",
      song: "Sailor Song — Gigi Perez",
      description: "Hours felt like minutes. We talked about everything and nothing, and somehow neither of us wanted to hang up.",
      caption: "the beginning of us",
      media: []
    },
    {
      id: "entry_2",
      title: "Ordinary evenings that feel like home",
      date: "2026-05-14",
      location: "Our Safe Space",
      album: "Everyday",
      song: "Anything You Send Me",
      description: "Sharing songs back and forth, laughing at inside jokes, and realizing how peaceful it feels just knowing you're there.",
      caption: "still my favorite company",
      media: []
    }
  ];

  let entries = [];
  let activeAlbum = "All";
  let sortNewestFirst = true;
  let searchQuery = "";
  let draftMedia = [];
  let lightboxItems = [];
  let lightboxIndex = 0;

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("No IndexedDB"));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadAllEntries() {
    try {
      const db = await openDb();
      const items = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      if (items.length) return items;
      for (const def of DEFAULT_ENTRIES) {
        await saveEntryToStore(def);
      }
      return [...DEFAULT_ENTRIES];
    } catch (e) {
      try {
        const raw = localStorage.getItem(FALLBACK_KEY);
        if (raw) return JSON.parse(raw);
      } catch (err) { /* ignore */ }
      return [...DEFAULT_ENTRIES];
    }
  }

  async function saveEntryToStore(entry) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      try {
        const next = entries.filter((x) => x.id !== entry.id).concat(entry);
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(next));
      } catch (err) { /* ignore */ }
    }
  }

  async function deleteEntryFromStore(id) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      try {
        const next = entries.filter((x) => x.id !== id);
        localStorage.setItem(FALLBACK_KEY, JSON.stringify(next));
      } catch (err) { /* ignore */ }
    }
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function renderDraftMedia() {
    previewWrap.innerHTML = "";
    draftMedia.forEach((m, idx) => {
      const chip = document.createElement("div");
      chip.className = "preview-chip";
      chip.innerHTML = m.type === "video"
        ? `<video src="${m.src}" muted></video><button type="button" title="Remove">&times;</button>`
        : `<img src="${m.src}" alt=""><button type="button" title="Remove">&times;</button>`;
      chip.querySelector("button").addEventListener("click", () => {
        draftMedia.splice(idx, 1);
        renderDraftMedia();
      });
      previewWrap.appendChild(chip);
    });
  }

  function openLightbox(items, idx) {
    if (!lightbox || !items.length) return;
    lightboxItems = items;
    lightboxIndex = idx;
    updateLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function updateLightbox() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;
    lbImg.src = item.src;
    lbText.textContent = item.caption || item.title || "";
    lbMeta.textContent = [item.date, item.location].filter(Boolean).join(" · ");
    lbPrev.style.display = lightboxItems.length > 1 ? "" : "none";
    lbNext.style.display = lightboxItems.length > 1 ? "" : "none";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => {
    lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
    updateLightbox();
  });
  if (lbNext) lbNext.addEventListener("click", () => {
    lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
    updateLightbox();
  });
  if (lightbox) {
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") lbPrev.click();
      if (e.key === "ArrowRight") lbNext.click();
    });
  }

  function loadSavedAlbums() {
    try {
      const raw = localStorage.getItem("safe_space_albums_v1");
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return ["Firsts", "Dates", "Everyday", "Trips"];
  }

  function renderAlbums() {
    const saved = loadSavedAlbums();
    const albums = ["All", ...new Set([...saved, ...entries.map((e) => e.album).filter(Boolean)])];
    if (!albums.includes(activeAlbum)) activeAlbum = "All";
    albumPills.innerHTML = "";
    const datalist = document.getElementById("album-suggestions");
    if (datalist) datalist.innerHTML = "";
    albums.forEach((album) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `album-pill${album === activeAlbum ? " active" : ""}`;
      btn.textContent = album;
      btn.addEventListener("click", () => {
        activeAlbum = album;
        renderAlbums();
        renderEntries();
      });
      albumPills.appendChild(btn);
      if (datalist && album !== "All") {
        const opt = document.createElement("option");
        opt.value = album;
        datalist.appendChild(opt);
      }
    });
  }

  const addAlbumBtn = document.getElementById("add-album-btn");
  if (addAlbumBtn) {
    addAlbumBtn.addEventListener("click", () => {
      const name = window.prompt("New album name:");
      if (!name || !name.trim()) return;
      const saved = loadSavedAlbums();
      if (!saved.includes(name.trim())) {
        saved.push(name.trim());
        try { localStorage.setItem("safe_space_albums_v1", JSON.stringify(saved)); } catch (e) { /* ignore */ }
      }
      activeAlbum = name.trim();
      renderAlbums();
      renderEntries();
      showToast(`Album "${name.trim()}" created.`);
    });
  }

  function renderEntries() {
    const q = searchQuery.toLowerCase();
    const filtered = entries
      .filter((e) => activeAlbum === "All" || e.album === activeAlbum)
      .filter((e) => {
        if (!q) return true;
        return [e.title, e.description, e.location, e.song, e.album, e.caption]
          .some((f) => String(f || "").toLowerCase().includes(q));
      })
      .sort((a, b) => {
        const cmp = String(a.date || "").localeCompare(String(b.date || ""));
        return sortNewestFirst ? -cmp : cmp;
      });

    container.innerHTML = "";
    if (!filtered.length) {
      container.innerHTML = `<div class="journal-empty">No memories match this filter yet.</div>`;
      return;
    }

    const allPhotos = [];
    filtered.forEach((entry) => {
      (entry.media || []).forEach((m) => {
        if (m.type !== "video") {
          allPhotos.push({
            src: m.src,
            title: entry.title,
            caption: entry.caption,
            date: formatDisplayDate(entry.date),
            location: entry.location
          });
        }
      });
    });

    let photoCounter = 0;

    filtered.forEach((entry, idx) => {
      const mediaList = entry.media || [];
      const hasMulti = mediaList.length > 1;
      const layoutKind = hasMulti || idx % 3 === 1
        ? "entry-scrapbook"
        : idx % 3 === 2
          ? "entry-polaroid"
          : `entry-editorial${idx % 2 === 1 ? " flip" : ""}`;

      const article = document.createElement("article");
      article.className = layoutKind;

      const metaHtml = `
        <div class="entry-meta-bar">
          <span>${escapeHtml(formatDisplayDate(entry.date))}</span>
          ${entry.location ? `<span>· ${escapeHtml(entry.location)}</span>` : ""}
          ${entry.album ? `<span class="entry-album-tag">${escapeHtml(entry.album)}</span>` : ""}
        </div>
      `;

      const copyHtml = `
        <div class="entry-copy">
          ${metaHtml}
          <h3 class="entry-title">${escapeHtml(entry.title)}</h3>
          <p class="entry-desc">${escapeHtml(entry.description)}</p>
          ${entry.song ? `<div class="entry-song">&#9834; ${escapeHtml(entry.song)}</div>` : ""}
          <div class="entry-actions">
            <button type="button" class="btn-link js-edit">Edit</button>
            <button type="button" class="btn-link js-delete">Delete</button>
          </div>
        </div>
      `;

      const mediaHtml = mediaList.length
        ? `<div class="entry-media">
            <div class="entry-media-grid">
              ${mediaList.map((m, mIdx) => {
                const tilt = mIdx % 2 === 0 ? "tilt-left" : "tilt-right";
                if (m.type === "video") {
                  return `<figure class="media-print ${tilt}"><video src="${m.src}" controls playsinline></video>${entry.caption && mIdx === 0 ? `<span class="handwritten">${escapeHtml(entry.caption)}</span>` : ""}</figure>`;
                }
                const pIdx = photoCounter++;
                return `<figure class="media-print ${tilt}"><img src="${m.src}" alt="${escapeHtml(entry.title)}" data-lb-idx="${pIdx}">${entry.caption && mIdx === 0 ? `<span class="handwritten">${escapeHtml(entry.caption)}</span>` : ""}</figure>`;
              }).join("")}
            </div>
          </div>`
        : `<div class="entry-media">
            <div class="media-print tilt-left">
              <div class="polaroid-photo"><span class="polaroid-empty">${escapeHtml(entry.caption || "written in memory")}</span></div>
              ${entry.caption ? `<span class="handwritten">${escapeHtml(entry.caption)}</span>` : ""}
            </div>
          </div>`;

      article.innerHTML = layoutKind === "entry-scrapbook"
        ? copyHtml + mediaHtml
        : mediaHtml + copyHtml;

      article.querySelectorAll("img[data-lb-idx]").forEach((img) => {
        img.addEventListener("click", () => openLightbox(allPhotos, Number(img.dataset.lbIdx)));
      });

      article.querySelector(".js-edit").addEventListener("click", () => {
        editIdInput.value = entry.id;
        formHeading.textContent = "EDIT JOURNAL ENTRY";
        titleInput.value = entry.title || "";
        dateInput.value = entry.date || "";
        locationInput.value = entry.location || "";
        albumInput.value = entry.album || "";
        songInput.value = entry.song || "";
        descInput.value = entry.description || "";
        captionInput.value = entry.caption || "";
        draftMedia = [...(entry.media || [])];
        renderDraftMedia();
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });

      article.querySelector(".js-delete").addEventListener("click", async () => {
        if (!window.confirm(`Delete "${entry.title}" from your journal?`)) return;
        await deleteEntryFromStore(entry.id);
        entries = entries.filter((x) => x.id !== entry.id);
        renderAlbums();
        renderEntries();
      });

      container.appendChild(article);
    });
  }

  addBtn.addEventListener("click", () => {
    editIdInput.value = "";
    formHeading.textContent = "NEW JOURNAL ENTRY";
    form.reset();
    dateInput.value = new Date().toISOString().slice(0, 10);
    draftMedia = [];
    renderDraftMedia();
    form.hidden = !form.hidden;
  });

  cancelBtn.addEventListener("click", () => {
    form.hidden = true;
    form.reset();
    draftMedia = [];
    renderDraftMedia();
  });

  fileInput.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(file);
      });
      draftMedia.push({
        type: file.type.startsWith("video/") ? "video" : "image",
        src: dataUrl
      });
    }
    fileInput.value = "";
    renderDraftMedia();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = editIdInput.value || ("entry_" + Date.now());
    const entry = {
      id,
      title: titleInput.value.trim(),
      date: dateInput.value,
      location: locationInput.value.trim(),
      album: albumInput.value.trim() || "Everyday",
      song: songInput.value.trim(),
      description: descInput.value.trim(),
      caption: captionInput.value.trim(),
      media: [...draftMedia]
    };
    await saveEntryToStore(entry);
    const existingIdx = entries.findIndex((x) => x.id === id);
    if (existingIdx >= 0) entries[existingIdx] = entry;
    else entries.unshift(entry);
    cloudSave("entries", entries);
    form.reset();
    draftMedia = [];
    renderDraftMedia();
    form.hidden = true;
    renderAlbums();
    renderEntries();
    showToast("Memory saved & synced.");
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderEntries();
  });

  sortBtn.addEventListener("click", () => {
    sortNewestFirst = !sortNewestFirst;
    sortBtn.textContent = sortNewestFirst ? "Newest first" : "Oldest first";
    renderEntries();
  });

  window.hydrateJournalEntries = (list) => {
    if (!Array.isArray(list)) return;
    entries = list;
    renderAlbums();
    renderEntries();
  };

  loadAllEntries().then((loaded) => {
    entries = loaded;
    renderAlbums();
    renderEntries();
  });
})();

/* ---------------- 05. LETTERS — LETTERS TO YOU & OPEN WHEN... ---------------- */
(function initLetters() {
  const LETTERS_KEY = "safe_space_letters_v2";
  const OPENWHEN_KEY = "safe_space_openwhen_v1";

  const grid = document.getElementById("letters-grid");
  const addBtn = document.getElementById("add-letter-btn");
  const cancelBtn = document.getElementById("cancel-letter-btn");
  const saveDraftBtn = document.getElementById("save-draft-btn");
  const form = document.getElementById("letter-form");
  const formHeading = document.getElementById("letter-form-heading");
  const editIdInput = document.getElementById("letter-edit-id");
  const toSelect = document.getElementById("letter-to-select");
  const labelInput = document.getElementById("letter-label-input");
  const scheduleInput = document.getElementById("letter-schedule-input");
  const openWhenSelect = document.getElementById("letter-openwhen-select");
  const bodyInput = document.getElementById("letter-body-input");
  const tabsWrap = document.getElementById("letters-tabs");
  const unreadBadge = document.getElementById("unread-badge");

  const openWhenGrid = document.getElementById("open-when-grid");
  const addOpenWhenBtn = document.getElementById("add-openwhen-btn");
  const openWhenForm = document.getElementById("openwhen-form");
  const openWhenInput = document.getElementById("openwhen-custom-input");
  const cancelOpenWhenBtn = document.getElementById("cancel-openwhen-btn");

  const envModal = document.getElementById("envelope-modal");
  const envBox = document.getElementById("envelope-box");
  const envClose = document.getElementById("env-close");
  const envFrom = document.getElementById("env-from");
  const envLabel = document.getElementById("env-label");
  const envOpenBtn = document.getElementById("env-open-btn");
  const revLetter = document.getElementById("revealed-letter");
  const revDate = document.getElementById("rev-date");
  const revStatus = document.getElementById("rev-status");
  const revPrompt = document.getElementById("rev-prompt");
  const revBody = document.getElementById("rev-body");
  const revSign = document.getElementById("rev-sign");
  const revMarkRead = document.getElementById("rev-mark-read");

  if (!grid || !form) return;

  const DEFAULT_OPEN_WHEN = [
    "Open when you miss me.",
    "Open when you're sad.",
    "Open when you cannot sleep.",
    "Open when you need reassurance.",
    "Open on our anniversary.",
    "Open when you need to remember how much I love you."
  ];

  const DEFAULT_LETTERS = [
    {
      id: "ltr_1",
      fromSlot: 1,
      toSlot: 2,
      label: "for whenever you open this",
      body: "No matter how busy the day gets, I always look forward to coming back to you. Thank you for being my favorite person.",
      date: "2026-11-29",
      deliverOn: "",
      openWhen: "",
      status: "sent",
      read: false
    },
    {
      id: "ltr_2",
      fromSlot: 2,
      toSlot: 1,
      label: "when the night feels too quiet",
      body: "Close your eyes, breathe, and remember you are deeply loved—even from afar. I'm always just one call away.",
      date: "2026-11-28",
      deliverOn: "",
      openWhen: "Open when you cannot sleep.",
      status: "sent",
      read: true
    }
  ];

  let currentEnvelopeLetter = null;

  function getSlot() {
    return typeof window.getCurrentSlot === "function" ? window.getCurrentSlot() : 1;
  }

  function nameFor(slot) {
    return (typeof window.getAccountName === "function" ? window.getAccountName(slot) : null) || resolvedNames[slot - 1] || `Profile ${slot}`;
  }

  function loadOpenWhen() {
    try {
      const raw = localStorage.getItem(OPENWHEN_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) { /* fallback */ }
    return [...DEFAULT_OPEN_WHEN];
  }

  function saveOpenWhen(list) {
    try { localStorage.setItem(OPENWHEN_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
    cloudSave("open_when", list);
  }

  function loadLetters() {
    try {
      const raw = localStorage.getItem(LETTERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) { /* fallback */ }
    return [...DEFAULT_LETTERS];
  }

  function saveLetters(list) {
    try { localStorage.setItem(LETTERS_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
    cloudSave("letters", list);
  }

  function isFutureDate(iso) {
    if (!iso) return false;
    const today = new Date().toISOString().slice(0, 10);
    return iso > today;
  }

  let activeTab = "inbox";

  function syncAccountLabels() {
    const cur = getSlot();
    const signedEl = document.getElementById("letters-signed-in-as");
    if (signedEl) signedEl.textContent = `Signed in as ${nameFor(cur)}`;
    if (toSelect) {
      toSelect.options[0].textContent = nameFor(2);
      toSelect.options[1].textContent = nameFor(1);
    }
  }

  function renderOpenWhenOptions() {
    const cats = loadOpenWhen();
    const current = openWhenSelect.value;
    openWhenSelect.innerHTML = `<option value="">Regular Letter (Inbox)</option>`;
    cats.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      openWhenSelect.appendChild(opt);
    });
    if (cats.includes(current)) openWhenSelect.value = current;
  }

  function openEnvelopeModal(letter) {
    currentEnvelopeLetter = letter;
    envBox.classList.remove("opening", "opened");
    revLetter.classList.remove("show");

    envFrom.textContent = `From ${nameFor(letter.fromSlot)} · To ${nameFor(letter.toSlot)}`;
    envLabel.textContent = letter.label || letter.openWhen || "for you";
    revDate.textContent = letter.deliverOn || letter.date || "";
    revStatus.textContent = letter.read ? "Read" : "Unread";
    if (letter.openWhen) {
      revPrompt.textContent = letter.openWhen;
      revPrompt.hidden = false;
    } else {
      revPrompt.hidden = true;
    }
    revBody.textContent = letter.body;
    revSign.textContent = `— ${nameFor(letter.fromSlot)}`;
    revMarkRead.textContent = letter.read ? "Marked as Read ✓" : "Mark as Read";
    revMarkRead.disabled = !!letter.read;

    envModal.classList.add("open");
    envModal.setAttribute("aria-hidden", "false");
  }

  function closeEnvelopeModal() {
    envModal.classList.remove("open");
    envModal.setAttribute("aria-hidden", "true");
    currentEnvelopeLetter = null;
  }

  envOpenBtn.addEventListener("click", () => {
    envBox.classList.add("opening");
    setTimeout(() => {
      envBox.classList.add("sliding-out");
    }, 380);
    setTimeout(() => {
      envBox.classList.add("opened");
      envBox.classList.remove("sliding-out");
      revLetter.classList.remove("closing");
      revLetter.classList.add("show");
    }, 640);
  });

  revMarkRead.addEventListener("click", () => {
    if (!currentEnvelopeLetter) return;
    const list = loadLetters().map((l) =>
      l.id === currentEnvelopeLetter.id ? { ...l, read: true } : l
    );
    saveLetters(list);
    currentEnvelopeLetter.read = true;
    revStatus.textContent = "Read";
    revMarkRead.textContent = "Marked as Read ✓";
    revMarkRead.disabled = true;
    renderAll();
  });

  function returnToEnvelopeAndClose() {
    if (revLetter.classList.contains("show")) {
      revLetter.classList.add("closing");
      setTimeout(() => {
        revLetter.classList.remove("show", "closing");
        envBox.classList.remove("opened");
        setTimeout(() => {
          envBox.classList.remove("opening");
        }, 40);
        setTimeout(closeEnvelopeModal, 420);
      }, 320);
    } else {
      closeEnvelopeModal();
    }
  }

  const revReturnBtn = document.getElementById("rev-return-btn");
  if (revReturnBtn) revReturnBtn.addEventListener("click", returnToEnvelopeAndClose);
  envClose.addEventListener("click", returnToEnvelopeAndClose);
  envModal.addEventListener("click", (e) => { if (e.target === envModal) returnToEnvelopeAndClose(); });

  function renderLetters() {
    syncAccountLabels();
    const cur = getSlot();
    const all = loadLetters();
    const receivedAvailable = all.filter(
      (l) => l.status === "sent" && l.toSlot === cur && !isFutureDate(l.deliverOn)
    );
    const unreadCount = receivedAvailable.filter((l) => !l.read).length;
    if (unreadBadge) unreadBadge.textContent = unreadCount > 0 ? `(${unreadCount})` : "";

    let visible = [];
    if (activeTab === "inbox") visible = receivedAvailable;
    else if (activeTab === "unread") visible = receivedAvailable.filter((l) => !l.read);
    else if (activeTab === "scheduled") visible = all.filter((l) => l.status === "sent" && isFutureDate(l.deliverOn) && (l.fromSlot === cur || l.toSlot === cur));
    else if (activeTab === "drafts") visible = all.filter((l) => l.status === "draft" && l.fromSlot === cur);
    else if (activeTab === "sent") visible = all.filter((l) => l.status === "sent" && l.fromSlot === cur);

    grid.innerHTML = "";
    if (!visible.length) {
      grid.innerHTML = `<div class="journal-empty">No letters in this folder yet.</div>`;
      return;
    }

    visible.forEach((item) => {
      const sealed = isFutureDate(item.deliverOn);
      const card = document.createElement("article");
      card.className = `envelope-card${!item.read && item.status === "sent" && !sealed ? " unread" : ""}`;

      const badgeClass = sealed ? "sealed" : !item.read && item.status === "sent" ? "unread" : "";
      const badgeLabel = item.status === "draft"
        ? "Draft"
        : sealed
          ? `Sealed until ${item.deliverOn}`
          : item.read ? "Read" : "Unread";

      card.innerHTML = `
        <div class="envelope-card-top">
          <span class="envelope-status ${badgeClass}">${escapeHtml(badgeLabel)}</span>
          <span class="letter-date">${escapeHtml(item.date || "")}</span>
        </div>
        <div class="envelope-card-label">“${escapeHtml(item.label || item.openWhen || "a note for you")}”</div>
        <div class="envelope-card-meta">From ${escapeHtml(nameFor(item.fromSlot))} &rarr; ${escapeHtml(nameFor(item.toSlot))}</div>
        <div class="envelope-card-actions">
          ${sealed
            ? `<span class="letter-date">Opens on ${escapeHtml(item.deliverOn)}</span>`
            : `<button type="button" class="btn-link js-open-letter">${item.status === "draft" ? "Continue Draft" : "Open Envelope"}</button>`}
          <div>
            ${item.fromSlot === cur ? `<button type="button" class="btn-link js-edit-letter">Edit</button>` : ""}
            ${item.fromSlot === cur || item.toSlot === cur ? `<button type="button" class="btn-link js-del-letter">Delete</button>` : ""}
          </div>
        </div>
      `;

      const openBtn = card.querySelector(".js-open-letter");
      if (openBtn) {
        openBtn.addEventListener("click", () => {
          if (item.status === "draft") openComposerForEdit(item);
          else openEnvelopeModal(item);
        });
      }

      const editBtn = card.querySelector(".js-edit-letter");
      if (editBtn) editBtn.addEventListener("click", () => openComposerForEdit(item));

      card.querySelector(".js-del-letter").addEventListener("click", () => {
        if (!window.confirm("Delete this letter?")) return;
        saveLetters(loadLetters().filter((l) => l.id !== item.id));
        renderAll();
      });

      grid.appendChild(card);
    });
  }

  function renderOpenWhenGrid() {
    const cats = loadOpenWhen();
    const sent = loadLetters().filter((l) => l.status === "sent");
    openWhenGrid.innerHTML = "";
    cats.forEach((prompt) => {
      const match = sent.find((l) => l.openWhen === prompt);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "open-when-card";
      card.innerHTML = `
        <span class="open-when-title">${escapeHtml(prompt)}</span>
        <span class="open-when-sub">${match ? `Open envelope · from ${escapeHtml(nameFor(match.fromSlot))}` : "Empty envelope · click to write"}</span>
      `;
      card.addEventListener("click", () => {
        if (match) {
          openEnvelopeModal(match);
        } else {
          editIdInput.value = "";
          formHeading.textContent = "WRITE AN “OPEN WHEN…” LETTER";
          form.reset();
          openWhenSelect.value = prompt;
          labelInput.value = prompt.toLowerCase();
          toSelect.value = String(getSlot() === 1 ? 2 : 1);
          form.hidden = false;
          form.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      openWhenGrid.appendChild(card);
    });
  }

  function openComposerForEdit(item) {
    editIdInput.value = item.id;
    formHeading.textContent = "EDIT LETTER";
    toSelect.value = String(item.toSlot || 2);
    labelInput.value = item.label || "";
    scheduleInput.value = item.deliverOn || "";
    openWhenSelect.value = item.openWhen || "";
    bodyInput.value = item.body || "";
    form.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function persistFromForm(status) {
    const id = editIdInput.value || ("ltr_" + Date.now());
    const fromSlot = getSlot();
    const toSlot = Number(toSelect.value) || (fromSlot === 1 ? 2 : 1);
    const letter = {
      id,
      fromSlot,
      toSlot,
      label: labelInput.value.trim(),
      deliverOn: scheduleInput.value,
      openWhen: openWhenSelect.value,
      body: bodyInput.value.trim(),
      date: new Date().toISOString().slice(0, 10),
      status,
      read: false
    };
    const list = loadLetters();
    const idx = list.findIndex((l) => l.id === id);
    if (idx >= 0) list[idx] = letter;
    else list.unshift(letter);
    saveLetters(list);
    form.reset();
    form.hidden = true;
    renderAll();
  }

  function renderAll() {
    renderOpenWhenOptions();
    renderLetters();
    renderOpenWhenGrid();
  }

  addBtn.addEventListener("click", () => {
    editIdInput.value = "";
    formHeading.textContent = "NEW LETTER";
    form.reset();
    toSelect.value = String(getSlot() === 1 ? 2 : 1);
    form.hidden = !form.hidden;
  });

  cancelBtn.addEventListener("click", () => { form.hidden = true; form.reset(); });
  saveDraftBtn.addEventListener("click", () => {
    if (!bodyInput.value.trim()) { bodyInput.focus(); return; }
    persistFromForm("draft");
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    persistFromForm("sent");
  });

  tabsWrap.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      tabsWrap.querySelectorAll("[data-tab]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderLetters();
    });
  });

  addOpenWhenBtn.addEventListener("click", () => { openWhenForm.hidden = !openWhenForm.hidden; });
  cancelOpenWhenBtn.addEventListener("click", () => { openWhenForm.hidden = true; openWhenForm.reset(); });
  openWhenForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = openWhenInput.value.trim();
    if (!val) return;
    const cats = loadOpenWhen();
    if (!cats.includes(val)) cats.push(val);
    saveOpenWhen(cats);
    openWhenForm.reset();
    openWhenForm.hidden = true;
    renderAll();
  });

  // Expose refresh hook so Lanyard name updates refresh letter labels
  window.refreshLettersNames = renderAll;
  renderAll();
})();

/* ---------------- LANYARD: LIVE DISCORD PRESENCE ---------------- */
const STATUS_LABELS = {
  online: "Online",
  idle: "Idle",
  dnd: "Do Not Disturb",
  offline: "Offline"
};

async function fetchPresence(id) {
  const res = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(id)}`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error && json.error.message ? json.error.message : "Presence unavailable");
  }
  return json.data;
}

function updateHudProgress(slot, ts) {
  const fill = document.getElementById(`hud-bar-${slot}`);
  if (!fill) return;
  if (!ts || !ts.start || !ts.end || ts.end <= ts.start) {
    fill.style.width = "0%";
    return;
  }
  const pct = Math.min(100, Math.max(0, ((Date.now() - ts.start) / (ts.end - ts.start)) * 100));
  fill.style.width = pct + "%";
}

function renderProfile(slot, data) {
  const user = data.discord_user;
  const displayName = user.global_name || user.username;
  resolvedNames[slot - 1] = displayName;
  syncPageTitleAndSubtitle();

  const avatarEl = document.getElementById(`avatar-${slot}`);
  const avatarUrl = user.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith("a_") ? "gif" : "png"}?size=256`
    : `https://cdn.discordapp.com/embed/avatars/${Number(user.discriminator || 0) % 5}.png`;
  avatarEl.src = avatarUrl;
  document.getElementById(`name-${slot}`).textContent = displayName;

  const hdrAvatar = document.getElementById(`hdr-avatar-${slot}`);
  const hdrName = document.getElementById(`hdr-name-${slot}`);
  if (hdrAvatar) hdrAvatar.src = avatarUrl;
  if (hdrName) hdrName.textContent = displayName;
  if (typeof window.refreshLettersNames === "function") window.refreshLettersNames();
  if (typeof window.refreshLittleThingsNames === "function") window.refreshLittleThingsNames();

  const guildTagEl = document.getElementById(`server-tag-${slot}`);
  if (guildTagEl) {
    const tag = user.primary_guild && user.primary_guild.tag;
    if (tag) {
      guildTagEl.textContent = tag;
      guildTagEl.hidden = false;
    } else {
      guildTagEl.hidden = true;
    }
  }

  const st = data.discord_status || "offline";
  document.getElementById(`status-dot-${slot}`).className = `status-dot ${st}`;
  document.getElementById(`status-label-${slot}`).textContent = STATUS_LABELS[st] || st;

  const actEl = document.getElementById(`activity-${slot}`);
  const custom = (data.activities || []).find((a) => a.type === 4);
  const game = (data.activities || []).find((a) => a.type === 0);

  if (game) {
    let thumb = "";
    if (game.assets && game.assets.large_image) {
      const img = game.assets.large_image;
      thumb = img.startsWith("mp:external/")
        ? "https://media.discordapp.net/external/" + img.slice("mp:external/".length)
        : `https://cdn.discordapp.com/app-assets/${game.application_id}/${img}.png`;
    }
    actEl.innerHTML = `<div class="activity-row">${
      thumb ? `<img class="activity-thumb" src="${thumb}" alt="">` : ""
    }<div><div class="activity-title">Playing ${escapeHtml(game.name)}</div>${
      game.details ? `<div class="activity-sub">${escapeHtml(game.details)}</div>` : ""
    }${game.state ? `<div class="activity-sub">${escapeHtml(game.state)}</div>` : ""}</div></div>`;
  } else if (custom && custom.state) {
    actEl.innerHTML = `<div class="activity-sub">“${escapeHtml(custom.state)}”</div>`;
  } else if (data.listening_to_spotify && data.spotify) {
    actEl.innerHTML = `<div class="activity-title">Listening to ${escapeHtml(data.spotify.song)}</div><div class="activity-sub">by ${escapeHtml(data.spotify.artist)}</div>`;
  } else {
    actEl.innerHTML = `<span class="muted">${st === "offline" ? "away right now" : "chilling"}</span>`;
  }

  const hud = document.getElementById(`hud-${slot}`);
  if (data.listening_to_spotify && data.spotify) {
    document.getElementById(`hud-art-${slot}`).src = data.spotify.album_art_url || "";
    document.getElementById(`hud-track-${slot}`).textContent = data.spotify.song;
    document.getElementById(`hud-artist-${slot}`).textContent = data.spotify.artist;
    hud.classList.add("show");
    hud.dataset.ts = JSON.stringify(data.spotify.timestamps || {});
    updateHudProgress(slot, data.spotify.timestamps);
  } else {
    hud.classList.remove("show");
    delete hud.dataset.ts;
  }
}

async function refreshPresence() {
  for (const [slot, id] of [[1, CONFIG.DISCORD_ID_1], [2, CONFIG.DISCORD_ID_2]]) {
    try {
      const data = await fetchPresence(id);
      renderProfile(slot, data);
    } catch (e) {
      document.getElementById(`status-label-${slot}`).textContent = "presence unavailable";
    }
  }
}

refreshPresence();
setInterval(refreshPresence, CONFIG.POLL_MS);
setInterval(() => {
  [1, 2].forEach((slot) => {
    const hud = document.getElementById(`hud-${slot}`);
    if (hud && hud.classList.contains("show") && hud.dataset.ts) {
      try { updateHudProgress(slot, JSON.parse(hud.dataset.ts)); } catch (e) { /* ignore */ }
    }
  });
}, 1000);

/* ---------------- AUDIO PLAYER, VISUALIZER & SYNCED LYRICS ---------------- */
let audioElement = null;
let lyricLines = [];
let lyricLineEls = [];
let lyricsSynced = true;
let activeLyricIndex = -1;
let playerSyncTimer = null;
let loadedObjectUrl = null;
let audioBoost = 0;
let lastBeatPulseAt = 0;

const vizEl = document.getElementById("viz");
const BAR_COUNT = 40;
for (let i = 0; i < BAR_COUNT; i++) {
  vizEl.appendChild(document.createElement("span"));
}
const bars = Array.from(vizEl.querySelectorAll("span"));
let beatPhase = 0;
let vizWasPlaying = false;

function stepViz(dt, now) {
  const playing = !!(audioElement && !audioElement.paused && !audioElement.ended);
  if (playing) {
    vizWasPlaying = true;
    if (now - lastBeatPulseAt > 650) {
      audioBoost = Math.max(audioBoost, 0.35);
      lastBeatPulseAt = now;
    }
    beatPhase += (0.1 + audioBoost * 0.18) * dt;
    const amp = 0.45 + audioBoost * 0.5;
    for (let i = 0; i < bars.length; i++) {
      const wave = Math.sin(beatPhase + i * 0.35) * 0.5 + 0.5;
      const jitter = Math.sin(beatPhase * 1.7 + i * 1.15) * 0.5 + 0.5;
      const scale = Math.min(1, 0.09 + (wave * 0.55 + jitter * 0.45) * amp);
      bars[i].style.transform = `scaleY(${scale.toFixed(3)})`;
    }
    audioBoost = Math.max(0, audioBoost * Math.pow(0.95, dt));
  } else if (vizWasPlaying) {
    vizWasPlaying = false;
    bars.forEach((b) => { b.style.transform = "scaleY(0.09)"; });
  }
}

function parseLRC(lrc) {
  const lines = [];
  (lrc || "").split(/\r?\n/).forEach((raw) => {
    const m = raw.match(/\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)/);
    if (!m) return;
    const min = parseInt(m[1], 10);
    const sec = parseInt(m[2], 10);
    const ms = m[3] ? parseInt(m[3].padEnd(3, "0"), 10) : 0;
    const text = m[4].trim();
    if (text) lines.push({ time: min * 60 + sec + ms / 1000, text });
  });
  return lines.sort((a, b) => a.time - b.time);
}

function renderLyrics() {
  const inner = document.getElementById("lyrics-inner");
  inner.innerHTML = "";
  lyricLineEls = [];
  activeLyricIndex = -1;

  if (!lyricLines.length) {
    inner.innerHTML = `<div class="lyrics-status">No lyrics found for this track.</div>`;
    return;
  }

  lyricLines.forEach((line) => {
    const div = document.createElement("div");
    div.className = "lyric-line";
    div.textContent = line.text;
    if (lyricsSynced && Number.isFinite(line.time)) {
      div.addEventListener("click", () => {
        if (audioElement && Number.isFinite(audioElement.duration)) {
          audioElement.currentTime = line.time;
          if (audioElement.paused) audioElement.play().catch(() => {});
        }
      });
    }
    inner.appendChild(div);
    lyricLineEls.push(div);
  });
}

function updateActiveLyric(t) {
  if (!lyricsSynced || !lyricLines.length) return;
  let idx = -1;
  for (let i = 0; i < lyricLines.length; i++) {
    if (t >= lyricLines[i].time) idx = i;
    else break;
  }
  if (idx === activeLyricIndex) return;
  if (activeLyricIndex >= 0 && lyricLineEls[activeLyricIndex]) {
    lyricLineEls[activeLyricIndex].classList.remove("active");
  }
  activeLyricIndex = idx;
  if (idx >= 0 && lyricLineEls[idx]) {
    const el = lyricLineEls[idx];
    el.classList.add("active");
    const panel = document.getElementById("lyrics-panel");
    if (panel) {
      const top = el.offsetTop - panel.offsetTop - panel.clientHeight / 2 + el.clientHeight / 2;
      panel.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }
}

async function loadSyncedLyrics(title, artist) {
  const inner = document.getElementById("lyrics-inner");
  if (CONFIG.LRC_TEXT && CONFIG.LRC_TEXT.trim()) {
    lyricLines = parseLRC(CONFIG.LRC_TEXT);
    lyricsSynced = true;
    renderLyrics();
    return;
  }
  if (!CONFIG.AUTO_FETCH_LYRICS) return;
  inner.innerHTML = `<div class="lyrics-status">Fetching lyrics…</div>`;
  try {
    const url = `https://lrclib.net/api/get?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Lyrics unavailable");
    const data = await res.json();
    if (data.syncedLyrics) {
      lyricLines = parseLRC(data.syncedLyrics);
      lyricsSynced = true;
    } else if (data.plainLyrics) {
      lyricLines = data.plainLyrics.split(/\r?\n/).map((t) => t.trim()).filter(Boolean).map((text) => ({ time: null, text }));
      lyricsSynced = false;
    } else {
      lyricLines = [];
      lyricsSynced = false;
    }
    renderLyrics();
  } catch (e) {
    lyricLines = [];
    lyricsSynced = false;
    renderLyrics();
  }
}

let lastFrameAt = performance.now();
function runAnimationLoop(now) {
  requestAnimationFrame(runAnimationLoop);
  const dt = Math.min((now - lastFrameAt) / 16.667, 2);
  lastFrameAt = now;
  if (document.hidden) return;
  stepViz(dt, now);
  if (lyricsSynced && lyricLines.length && audioElement && !audioElement.paused && !audioElement.ended) {
    updateActiveLyric(audioElement.currentTime);
  }
}
requestAnimationFrame(runAnimationLoop);

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function setPlayerTrackMetadata(title, artist, customCoverUrl) {
  const cover = customCoverUrl || makeCoverSvgDataUrl(title, artist);
  const artEl = document.getElementById("spotify-art");
  if (artEl) artEl.src = cover;
  document.getElementById("spotify-title").textContent = title;
  document.getElementById("spotify-artist").textContent = artist;
  const audioTitle = document.getElementById("audio-title");
  const audioArtist = document.getElementById("audio-artist");
  if (audioTitle) audioTitle.textContent = title;
  if (audioArtist) audioArtist.textContent = artist;

  const cpArt = document.getElementById("cp-art");
  const cpTitle = document.getElementById("cp-title");
  const cpArtist = document.getElementById("cp-artist");
  if (cpArt) cpArt.src = cover;
  if (cpTitle) cpTitle.textContent = title;
  if (cpArtist) cpArtist.textContent = artist;
}

function mountAudioPlayer() {
  const VOL_KEY = "safe_space_volume_v1";
  const fallbackVol = Math.min(1, Math.max(0, Number(CONFIG.DEFAULT_VOLUME ?? 0.5)));
  const getSavedVol = () => {
    try {
      const raw = localStorage.getItem(VOL_KEY);
      if (raw !== null) {
        const v = Number(raw);
        if (Number.isFinite(v)) return Math.min(1, Math.max(0, v));
      }
    } catch (e) { /* ignore */ }
    return fallbackVol;
  };
  let currentVol = getSavedVol();

  const wrap = document.getElementById("spotify-embed-wrap");
  wrap.innerHTML = `
    <div class="audio-player-card">
      <div class="audio-player-top">
        <button id="audio-play-toggle" class="audio-play-toggle" type="button">▶ Play</button>
        <div class="audio-meta">
          <div class="audio-title" id="audio-title">${escapeHtml(CONFIG.AUDIO_TRACK_TITLE)}</div>
          <div class="audio-artist" id="audio-artist">${escapeHtml(CONFIG.AUDIO_TRACK_ARTIST)}</div>
        </div>
        <label class="audio-vol-inline" title="Volume">
          <span>Vol</span>
          <input type="range" id="audio-volume" min="0" max="1" step="0.02" value="${currentVol}">
        </label>
      </div>
      <div class="audio-progress" id="audio-progress"><div id="audio-progress-fill"></div></div>
      <div class="audio-time">
        <span id="audio-current-time">0:00</span>
        <span id="audio-duration">0:00</span>
      </div>
      <audio id="audio-element" preload="auto"></audio>
    </div>
  `;

  const audioNode = document.getElementById("audio-element");
  const playToggle = document.getElementById("audio-play-toggle");
  const progressBar = document.getElementById("audio-progress");
  const progressFill = document.getElementById("audio-progress-fill");
  const currentTimeEl = document.getElementById("audio-current-time");
  const durationEl = document.getElementById("audio-duration");
  const enterOverlay = document.getElementById("enter-overlay");
  const mainVol = document.getElementById("audio-volume");
  const cpVol = document.getElementById("cp-volume");

  const applyVolume = (val) => {
    currentVol = Math.min(1, Math.max(0, Number(val)));
    audioNode.volume = currentVol;
    if (mainVol) mainVol.value = String(currentVol);
    if (cpVol) cpVol.value = String(currentVol);
    try { localStorage.setItem(VOL_KEY, String(currentVol)); } catch (e) { /* ignore */ }
  };

  applyVolume(currentVol);
  if (mainVol) mainVol.addEventListener("input", () => applyVolume(mainVol.value));
  if (cpVol) cpVol.addEventListener("input", () => applyVolume(cpVol.value));

  const showEnterOverlay = () => {
    if (!enterOverlay) return;
    enterOverlay.classList.add("show");
    enterOverlay.setAttribute("aria-hidden", "false");
  };

  const hideEnterOverlay = () => {
    if (!enterOverlay) return;
    enterOverlay.classList.remove("show");
    enterOverlay.setAttribute("aria-hidden", "true");
  };

  let autoplayHandled = false;
  let userPaused = false;
  let unlockListenersAttached = false;

  const onFirstInteraction = async () => {
    hideEnterOverlay();
    if (userPaused) return;
    try {
      audioNode.volume = currentVol;
      await audioNode.play();
    } catch (e) { /* ignore */ }
    removeUnlockListeners();
  };

  function removeUnlockListeners() {
    if (!unlockListenersAttached) return;
    unlockListenersAttached = false;
    document.removeEventListener("pointerdown", onFirstInteraction);
    document.removeEventListener("keydown", onFirstInteraction);
  }

  async function attemptAutoplay() {
    if (!CONFIG.AUTOPLAY || autoplayHandled || userPaused) return;
    try {
      audioNode.volume = currentVol;
      await audioNode.play();
      autoplayHandled = true;
      hideEnterOverlay();
    } catch (e) {
      showEnterOverlay();
      if (!unlockListenersAttached) {
        unlockListenersAttached = true;
        document.addEventListener("pointerdown", onFirstInteraction);
        document.addEventListener("keydown", onFirstInteraction);
      }
    }
  }

  audioNode.src = encodeURI(CONFIG.AUDIO_TRACK_URL);
  audioNode.volume = currentVol;
  audioNode.load();
  audioElement = audioNode;
  setPlayerTrackMetadata(CONFIG.AUDIO_TRACK_TITLE, CONFIG.AUDIO_TRACK_ARTIST);

  const syncProgressUI = () => {
    const pct = Number.isFinite(audioNode.duration) && audioNode.duration > 0
      ? (audioNode.currentTime / audioNode.duration) * 100
      : 0;
    progressFill.style.width = pct + "%";
    currentTimeEl.textContent = formatTime(audioNode.currentTime);
    const cpFill = document.getElementById("cp-bar-fill");
    const cpCur = document.getElementById("cp-cur");
    if (cpFill) cpFill.style.width = pct + "%";
    if (cpCur) cpCur.textContent = formatTime(audioNode.currentTime);
    updateActiveLyric(audioNode.currentTime);
  };

  audioNode.addEventListener("loadedmetadata", () => {
    audioNode.volume = currentVol;
    const durText = formatTime(audioNode.duration || 0);
    durationEl.textContent = durText;
    const cpDur = document.getElementById("cp-dur");
    if (cpDur) cpDur.textContent = durText;
  });
  audioNode.addEventListener("canplay", () => {
    if (!autoplayHandled && !userPaused && audioNode.paused) attemptAutoplay();
  });
  audioNode.addEventListener("timeupdate", syncProgressUI);
  audioNode.addEventListener("play", () => {
    autoplayHandled = true;
    hideEnterOverlay();
    removeUnlockListeners();
    playToggle.textContent = "⏸ Pause";
    const cpPlay = document.getElementById("cp-play");
    if (cpPlay) cpPlay.textContent = "⏸";
  });
  audioNode.addEventListener("pause", () => {
    playToggle.textContent = "▶ Play";
    const cpPlay = document.getElementById("cp-play");
    if (cpPlay) cpPlay.textContent = "▶";
  });
  audioNode.addEventListener("ended", () => {
    playToggle.textContent = "▶ Play";
    const cpPlay = document.getElementById("cp-play");
    if (cpPlay) cpPlay.textContent = "▶";
    if (typeof window.onLocalTrackEnded === "function") window.onLocalTrackEnded();
  });

  if (playerSyncTimer) clearInterval(playerSyncTimer);
  playerSyncTimer = setInterval(() => {
    if (!audioElement) return;
    const pct = Number.isFinite(audioElement.duration) && audioElement.duration > 0
      ? (audioElement.currentTime / audioElement.duration) * 100
      : 0;
    progressFill.style.width = pct + "%";
    currentTimeEl.textContent = formatTime(audioElement.currentTime);
    const cpFill = document.getElementById("cp-bar-fill");
    const cpCur = document.getElementById("cp-cur");
    if (cpFill) cpFill.style.width = pct + "%";
    if (cpCur) cpCur.textContent = formatTime(audioElement.currentTime);
  }, 250);

  progressBar.addEventListener("click", (e) => {
    if (!Number.isFinite(audioNode.duration) || audioNode.duration <= 0) return;
    const rect = progressBar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audioNode.currentTime = ratio * audioNode.duration;
    syncProgressUI();
  });

  const cpBar = document.getElementById("cp-bar");
  if (cpBar) {
    cpBar.addEventListener("click", (e) => {
      if (!Number.isFinite(audioNode.duration) || audioNode.duration <= 0) return;
      const rect = cpBar.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      audioNode.currentTime = ratio * audioNode.duration;
      syncProgressUI();
    });
  }

  const togglePlayPause = async () => {
    if (audioNode.paused) {
      userPaused = false;
      try {
        audioNode.volume = currentVol;
        await audioNode.play();
      } catch (e) { /* ignore */ }
    } else {
      userPaused = true;
      audioNode.pause();
    }
  };

  playToggle.addEventListener("click", togglePlayPause);
  const cpPlayBtn = document.getElementById("cp-play");
  if (cpPlayBtn) cpPlayBtn.addEventListener("click", togglePlayPause);

  const fileInput = document.getElementById("audio-file-input");
  if (fileInput) {
    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (loadedObjectUrl) URL.revokeObjectURL(loadedObjectUrl);
      loadedObjectUrl = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      setPlayerTrackMetadata(cleanName, "Local audio file");
      audioNode.src = loadedObjectUrl;
      audioNode.load();
      try { await audioNode.play(); } catch (err) { /* ignore */ }
    });
  }

  attemptAutoplay();
  loadSyncedLyrics(CONFIG.AUDIO_TRACK_TITLE, CONFIG.AUDIO_TRACK_ARTIST);

  if (CONFIG.AUTO_FETCH_METADATA) {
    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(CONFIG.AUDIO_TRACK_TITLE + " " + CONFIG.AUDIO_TRACK_ARTIST)}&entity=song&limit=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const track = json && json.results && json.results[0];
        if (track && track.artworkUrl100) {
          const url = track.artworkUrl100.replace("100x100bb", "300x300bb");
          document.getElementById("spotify-art").src = url;
          const cpArt = document.getElementById("cp-art");
          if (cpArt) cpArt.src = url;
        }
      })
      .catch(() => {});
  }
}

mountAudioPlayer();

/* ---------------- 04. OUR SOUNDTRACK — COLLECTION, QUEUE, SPOTIFY & YOUTUBE ---------------- */
(function initSoundtrack() {
  const SONGS_KEY = "safe_space_soundtrack_v1";
  const PLAYLISTS_KEY = "safe_space_playlists_v1";
  const QUEUE_KEY = "safe_space_queue_v1";
  const HISTORY_KEY = "safe_space_queue_history_v1";
  const SP_CLIENT_KEY = "safe_space_sp_client_id";
  const SP_TOKEN_KEY = "safe_space_sp_token";
  const SP_VERIFIER_KEY = "safe_space_sp_verifier";

  const grid = document.getElementById("soundtrack-grid");
  const playlistPills = document.getElementById("playlist-pills");
  const addPlaylistBtn = document.getElementById("add-playlist-btn");
  const addSongBtn = document.getElementById("add-song-btn");
  const cancelSongBtn = document.getElementById("cancel-song-btn");
  const songForm = document.getElementById("song-form");
  const songFormHeading = document.getElementById("song-form-heading");
  const editIdInput = document.getElementById("song-edit-id");
  const urlInput = document.getElementById("song-url-input");
  const fetchUrlBtn = document.getElementById("song-fetch-url-btn");
  const titleInput = document.getElementById("song-title-input");
  const artistInput = document.getElementById("song-artist-input");
  const albumInput = document.getElementById("song-album-input");
  const playlistInput = document.getElementById("song-playlist-input");
  const playlistDatalist = document.getElementById("playlist-suggestions");
  const dedPreset = document.getElementById("song-dedication-preset");
  const dedInput = document.getElementById("song-dedication-input");
  const storyInput = document.getElementById("song-story-input");
  const memorySelect = document.getElementById("song-memory-select");

  const queueUpcomingEl = document.getElementById("queue-upcoming");
  const queueHistoryEl = document.getElementById("queue-history");
  const ytEmbedWrap = document.getElementById("yt-embed-wrap");
  const playerModeLabel = document.getElementById("player-mode-label");
  const audioCardWrap = document.getElementById("spotify-embed-wrap");
  const vizBox = document.getElementById("viz");

  const cpMode = document.getElementById("cp-mode");
  const cpControls = document.getElementById("cp-controls");
  const cpVolWrap = document.getElementById("cp-vol-wrap");
  const cpExtLink = document.getElementById("cp-ext-link");
  const cpPrev = document.getElementById("cp-prev");
  const cpNext = document.getElementById("cp-next");

  const spConnectBtn = document.getElementById("spotify-connect-btn");
  const spPanel = document.getElementById("spotify-panel");
  const spStatus = document.getElementById("spotify-auth-status");
  const spDisconnectBtn = document.getElementById("spotify-disconnect-btn");
  const spSetupBox = document.getElementById("spotify-setup-box");
  const spSearchBox = document.getElementById("spotify-search-box");
  const spClientInput = document.getElementById("spotify-client-id-input");
  const spOauthBtn = document.getElementById("spotify-oauth-btn");
  const spSearchInput = document.getElementById("spotify-search-input");
  const spSearchBtn = document.getElementById("spotify-search-btn");
  const spResultsEl = document.getElementById("spotify-results");

  if (!grid || !songForm) return;

  const DEFAULT_PLAYLISTS = ["All Songs", "Late Night Calls", "Our Favorites"];
  const DEFAULT_SONGS = [
    {
      id: "song_sailor",
      title: CONFIG.AUDIO_TRACK_TITLE,
      artist: CONFIG.AUDIO_TRACK_ARTIST,
      album: "At The Beach, In Every Life",
      playlist: "Our Favorites",
      platform: "audio",
      url: CONFIG.AUDIO_TRACK_URL,
      externalUrl: "",
      artwork: "",
      dedication: "This reminds me of you.",
      story: "The song playing whenever we open our safe space.",
      memoryId: "entry_1",
      memoryTitle: "The night our story started",
      addedBy: "Both of us",
      dateAdded: "2026-02-20"
    }
  ];

  let activePlaylist = "All Songs";
  let draftArtwork = "";
  const queueChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("safe_space_queue_sync") : null;

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { /* ignore */ }
    return fallback;
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
    if (key === SONGS_KEY) cloudSave("songs", val);
    else if (key === PLAYLISTS_KEY) cloudSave("playlists", val);
    else if (key === QUEUE_KEY) cloudSave("queue", val);
    else if (key === HISTORY_KEY) cloudSave("queue_history", val);
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  function extractSpotifyTrackId(url, uri) {
    if (uri) {
      const m = uri.match(/spotify:track:([A-Za-z0-9]+)/);
      if (m) return m[1];
    }
    if (url) {
      const m = url.match(/open\.spotify\.com\/track\/([A-Za-z0-9]+)/);
      if (m) return m[1];
    }
    return null;
  }

  function detectPlatform(url) {
    if (!url) return "manual";
    if (/open\.spotify\.com/i.test(url)) return "spotify";
    if (extractYouTubeId(url)) return "youtube";
    if (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(url)) return "audio";
    return "external";
  }

  function currentUserLabel() {
    return resolvedNames[0] || "Profile 1";
  }

  async function populateMemoryDropdown() {
    if (!memorySelect) return;
    memorySelect.innerHTML = `<option value="">None</option>`;
    try {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open("safe_space_journal_db", 1);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (!db.objectStoreNames.contains("entries")) return;
      const entries = await new Promise((resolve) => {
        const tx = db.transaction("entries", "readonly");
        const r = tx.objectStore("entries").getAll();
        r.onsuccess = () => resolve(r.result || []);
        r.onerror = () => resolve([]);
      });
      entries.forEach((e) => {
        const opt = document.createElement("option");
        opt.value = e.id;
        opt.textContent = `${e.title} (${e.date || ""})`;
        memorySelect.appendChild(opt);
      });
    } catch (e) { /* ignore */ }
  }

  function setPlaybackModeUI(mode, song) {
    const modeLabels = {
      audio: "Audio Playback",
      spotify: "Spotify Controlled",
      youtube: "YouTube Embed",
      external: "External Link"
    };
    const label = modeLabels[mode] || "External Link";
    if (playerModeLabel) playerModeLabel.textContent = label.toUpperCase();
    if (cpMode) cpMode.textContent = label;

    const isAudio = mode === "audio";
    if (audioCardWrap) audioCardWrap.style.display = isAudio ? "" : "none";
    if (vizBox) vizBox.style.display = isAudio ? "" : "none";
    if (cpControls) cpControls.style.display = isAudio ? "" : "none";
    if (cpVolWrap) cpVolWrap.style.display = isAudio ? "" : "none";

    if (cpExtLink) {
      const ext = song && (song.externalUrl || (mode !== "audio" ? song.url : ""));
      if (ext) {
        cpExtLink.href = ext;
        cpExtLink.textContent = mode === "spotify" ? "Open in Spotify ↗" : mode === "youtube" ? "Open on YouTube ↗" : "Open Externally ↗";
        cpExtLink.hidden = false;
      } else {
        cpExtLink.hidden = true;
      }
    }

    if (ytEmbedWrap) {
      const ytId = mode === "youtube" ? extractYouTubeId(song.url || song.externalUrl) : null;
      const spId = mode === "spotify" ? extractSpotifyTrackId(song.url || song.externalUrl, song.spotifyUri) : null;
      if (ytId) {
        ytEmbedWrap.hidden = false;
        ytEmbedWrap.innerHTML = `
          <iframe src="https://www.youtube-nocookie.com/embed/${ytId}" title="${escapeHtml(song.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
          <div class="yt-fallback-note">
            <span>If embedding is restricted by the uploader:</span>
            <a href="${escapeHtml(song.url || song.externalUrl)}" target="_blank" rel="noopener">Open on YouTube &nearr;</a>
          </div>
        `;
      } else if (spId) {
        ytEmbedWrap.hidden = false;
        ytEmbedWrap.innerHTML = `
          <iframe style="height:152px;aspect-ratio:auto;" src="https://open.spotify.com/embed/track/${spId}?utm_source=generator&theme=0" title="${escapeHtml(song.title)}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
        `;
      } else {
        ytEmbedWrap.hidden = true;
        ytEmbedWrap.innerHTML = "";
      }
    }
  }

  function playSong(song, recordHistory = true) {
    if (!song) return;
    const mode = song.platform === "audio" ? "audio" : song.platform === "youtube" ? "youtube" : song.platform === "spotify" ? "spotify" : "external";
    setPlayerTrackMetadata(song.title, song.artist, song.artwork || "");
    setPlaybackModeUI(mode, song);
    loadSyncedLyrics(song.title, song.artist);

    if (mode === "audio" && audioElement) {
      audioElement.src = encodeURI(song.url || CONFIG.AUDIO_TRACK_URL);
      audioElement.load();
      audioElement.play().catch(() => {});
    } else if (audioElement && !audioElement.paused) {
      audioElement.pause();
    }

    if (recordHistory) {
      const hist = loadJson(HISTORY_KEY, []);
      hist.unshift({ ...song, playedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
      saveJson(HISTORY_KEY, hist.slice(0, 15));
      renderQueue();
      broadcastQueue();
    }
  }

  function broadcastQueue() {
    if (queueChannel) queueChannel.postMessage({ type: "sync" });
  }

  if (queueChannel) {
    queueChannel.onmessage = () => renderQueue();
  }
  window.addEventListener("storage", (e) => {
    if (e.key === QUEUE_KEY || e.key === HISTORY_KEY) renderQueue();
  });

  async function addToQueue(song) {
    const queue = loadJson(QUEUE_KEY, []);
    queue.push({ ...song, queueId: "q_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), queuedBy: currentUserLabel() });
    saveJson(QUEUE_KEY, queue);
    renderQueue();
    broadcastQueue();

    // Forward to Spotify active device only if connected and a device is available
    const token = getSpotifyToken();
    if (token && song.spotifyUri) {
      try {
        const devRes = await fetch("https://api.spotify.com/v1/me/player/devices", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (devRes.status === 401) {
          localStorage.removeItem(SP_TOKEN_KEY);
          updateSpotifyAuthUI();
          showToast("Spotify session expired — reconnect Spotify.", true);
          return;
        }
        if (!devRes.ok) return;
        const devData = await devRes.json();
        const devices = devData.devices || [];
        const activeDev = devices.find((d) => d.is_active) || devices[0];
        if (!activeDev) {
          showToast("Added to Our Queue (open Spotify on a device to sync playback).");
          return;
        }
        const qRes = await fetch(
          `https://api.spotify.com/v1/me/player/queue?uri=${encodeURIComponent(song.spotifyUri)}&device_id=${encodeURIComponent(activeDev.id)}`,
          { method: "POST", headers: { Authorization: `Bearer ${token}` } }
        );
        if (qRes.status === 403) {
          showToast("Added to Our Queue (Spotify Premium is required to control device queue).");
        } else if (qRes.ok) {
          showToast(`Added "${song.title}" to Our Queue & ${activeDev.name}.`);
        }
      } catch (e) { /* keep local queue */ }
    }
  }

  window.onLocalTrackEnded = () => {
    const queue = loadJson(QUEUE_KEY, []);
    if (!queue.length) return;
    const next = queue.shift();
    saveJson(QUEUE_KEY, queue);
    renderQueue();
    broadcastQueue();
    playSong(next, true);
  };

  if (cpNext) cpNext.addEventListener("click", window.onLocalTrackEnded);
  if (cpPrev) cpPrev.addEventListener("click", () => {
    const hist = loadJson(HISTORY_KEY, []);
    if (hist.length > 1) playSong(hist[1], false);
  });

  function renderQueue() {
    const upcoming = loadJson(QUEUE_KEY, []);
    const history = loadJson(HISTORY_KEY, []);

    queueUpcomingEl.innerHTML = upcoming.length
      ? ""
      : `<div class="lyrics-status">Queue is empty — click “Add to Our Queue” on any song below.</div>`;

    upcoming.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "queue-item";
      row.innerHTML = `
        <img src="${escapeHtml(item.artwork || makeCoverSvgDataUrl(item.title, item.artist))}" alt="">
        <div class="queue-item-info">
          <div class="queue-item-title">${escapeHtml(item.title)}</div>
          <div class="queue-item-sub">${escapeHtml(item.artist)} · added by ${escapeHtml(item.queuedBy || currentUserLabel())}</div>
        </div>
        <div class="queue-item-actions">
          <button type="button" class="queue-mini-btn js-q-play" title="Play now">&#9654;</button>
          <button type="button" class="queue-mini-btn js-q-up" title="Move up">&uarr;</button>
          <button type="button" class="queue-mini-btn js-q-down" title="Move down">&darr;</button>
          <button type="button" class="queue-mini-btn js-q-del" title="Remove">&times;</button>
        </div>
      `;
      row.querySelector(".js-q-play").addEventListener("click", () => {
        const q = loadJson(QUEUE_KEY, []);
        q.splice(idx, 1);
        saveJson(QUEUE_KEY, q);
        playSong(item, true);
      });
      row.querySelector(".js-q-up").addEventListener("click", () => {
        if (idx === 0) return;
        const q = loadJson(QUEUE_KEY, []);
        [q[idx - 1], q[idx]] = [q[idx], q[idx - 1]];
        saveJson(QUEUE_KEY, q);
        renderQueue();
        broadcastQueue();
      });
      row.querySelector(".js-q-down").addEventListener("click", () => {
        const q = loadJson(QUEUE_KEY, []);
        if (idx >= q.length - 1) return;
        [q[idx + 1], q[idx]] = [q[idx], q[idx + 1]];
        saveJson(QUEUE_KEY, q);
        renderQueue();
        broadcastQueue();
      });
      row.querySelector(".js-q-del").addEventListener("click", () => {
        const q = loadJson(QUEUE_KEY, []);
        q.splice(idx, 1);
        saveJson(QUEUE_KEY, q);
        renderQueue();
        broadcastQueue();
      });
      queueUpcomingEl.appendChild(row);
    });

    queueHistoryEl.innerHTML = history.length
      ? ""
      : `<div class="lyrics-status">No previously played songs yet.</div>`;

    history.slice(0, 5).forEach((item, hIdx) => {
      const row = document.createElement("div");
      row.className = "queue-item";
      row.innerHTML = `
        <img src="${escapeHtml(item.artwork || makeCoverSvgDataUrl(item.title, item.artist))}" alt="">
        <div class="queue-item-info">
          <div class="queue-item-title">${escapeHtml(item.title)}</div>
          <div class="queue-item-sub">${escapeHtml(item.artist)} · ${escapeHtml(item.playedAt || "")}</div>
        </div>
        <button type="button" class="queue-mini-btn js-h-del" title="Remove">&times;</button>
      `;
      row.querySelector(".js-h-del").addEventListener("click", () => {
        const h = loadJson(HISTORY_KEY, []);
        h.splice(hIdx, 1);
        saveJson(HISTORY_KEY, h);
        renderQueue();
        broadcastQueue();
      });
      queueHistoryEl.appendChild(row);
    });
  }

  const clearHistoryBtn = document.getElementById("clear-history-btn");
  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener("click", () => {
      if (!window.confirm("Clear previously played history?")) return;
      saveJson(HISTORY_KEY, []);
      renderQueue();
      broadcastQueue();
      showToast("Previously played history cleared.");
    });
  }

  function renderPlaylists() {
    const lists = loadJson(PLAYLISTS_KEY, DEFAULT_PLAYLISTS);
    playlistPills.innerHTML = "";
    playlistDatalist.innerHTML = "";
    lists.forEach((pl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `album-pill${pl === activePlaylist ? " active" : ""}`;
      btn.textContent = pl;
      btn.addEventListener("click", () => {
        activePlaylist = pl;
        renderPlaylists();
        renderSongs();
      });
      playlistPills.appendChild(btn);

      if (pl !== "All Songs") {
        const opt = document.createElement("option");
        opt.value = pl;
        playlistDatalist.appendChild(opt);
      }
    });
  }

  function renderSongs() {
    const songs = loadJson(SONGS_KEY, DEFAULT_SONGS);
    const filtered = activePlaylist === "All Songs"
      ? songs
      : songs.filter((s) => s.playlist === activePlaylist);

    grid.innerHTML = "";
    if (!filtered.length) {
      grid.innerHTML = `<div class="journal-empty">No songs in “${escapeHtml(activePlaylist)}” yet.</div>`;
      return;
    }

    filtered.forEach((song) => {
      const card = document.createElement("article");
      card.className = "song-card";
      const extUrl = song.externalUrl || (song.platform !== "audio" ? song.url : "");
      card.innerHTML = `
        <div>
          <div class="song-card-top">
            <img class="song-card-art" src="${escapeHtml(song.artwork || makeCoverSvgDataUrl(song.title, song.artist))}" alt="${escapeHtml(song.title)}">
            <div>
              <h3 class="song-card-title">${escapeHtml(song.title)}</h3>
              <div class="song-card-artist">${escapeHtml(song.artist)}</div>
              ${song.album ? `<div class="song-card-album">${escapeHtml(song.album)}</div>` : ""}
            </div>
          </div>
          ${song.dedication ? `<p class="song-dedication" style="margin-top:14px;">“${escapeHtml(song.dedication)}”</p>` : ""}
          ${song.story ? `<p class="song-story" style="margin-top:10px;">${escapeHtml(song.story)}</p>` : ""}
        </div>
        <div>
          <div class="song-meta-foot">
            <span>Added by ${escapeHtml(song.addedBy || "Us")}</span>
            <span>· ${escapeHtml(song.dateAdded || "")}</span>
            ${song.memoryTitle ? `<span>· <a href="#memories" style="text-decoration:underline;">Memory: ${escapeHtml(song.memoryTitle)}</a></span>` : ""}
          </div>
          <div class="song-card-actions" style="margin-top:12px;">
            <div>
              <button type="button" class="btn-link js-song-play">${song.platform === "audio" || song.platform === "youtube" ? "Play" : "Select"}</button>
              <button type="button" class="btn-link js-song-queue">+ Add to Our Queue</button>
            </div>
            <div>
              ${extUrl ? `<a class="btn-link" href="${escapeHtml(extUrl)}" target="_blank" rel="noopener">Open &nearr;</a>` : ""}
              <button type="button" class="btn-link js-song-edit">Edit</button>
              <button type="button" class="btn-link js-song-del">Remove</button>
            </div>
          </div>
        </div>
      `;

      card.querySelector(".js-song-play").addEventListener("click", () => playSong(song, true));
      card.querySelector(".js-song-queue").addEventListener("click", () => {
        addToQueue(song);
        showToast(`Added "${song.title}" to Our Queue.`);
      });
      card.querySelector(".js-song-edit").addEventListener("click", () => {
        editIdInput.value = song.id;
        songFormHeading.textContent = "EDIT SONG";
        urlInput.value = song.url || song.externalUrl || "";
        titleInput.value = song.title || "";
        artistInput.value = song.artist || "";
        albumInput.value = song.album || "";
        playlistInput.value = song.playlist || "";
        dedInput.value = song.dedication || "";
        storyInput.value = song.story || "";
        draftArtwork = song.artwork || "";
        populateMemoryDropdown().then(() => {
          if (song.memoryId) memorySelect.value = song.memoryId;
        });
        songForm.hidden = false;
        songForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      card.querySelector(".js-song-del").addEventListener("click", () => {
        if (!window.confirm(`Remove "${song.title}" from Our Soundtrack?`)) return;
        saveJson(SONGS_KEY, loadJson(SONGS_KEY, DEFAULT_SONGS).filter((s) => s.id !== song.id));
        renderSongs();
        showToast("Song removed from Our Soundtrack.");
      });

      grid.appendChild(card);
    });
  }

  dedPreset.addEventListener("change", () => {
    if (dedPreset.value) dedInput.value = dedPreset.value;
  });

  fetchUrlBtn.addEventListener("click", async () => {
    const url = urlInput.value.trim();
    if (!url) return;
    const ytId = extractYouTubeId(url);
    if (ytId) {
      draftArtwork = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
      try {
        const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`);
        if (res.ok) {
          const data = await res.json();
          if (data.title && !titleInput.value) titleInput.value = data.title;
          if (data.author_name && !artistInput.value) artistInput.value = data.author_name;
        }
      } catch (e) { /* ignore */ }
    } else if (/open\.spotify\.com/i.test(url)) {
      try {
        const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.thumbnail_url) draftArtwork = data.thumbnail_url;
          if (data.title && !titleInput.value) titleInput.value = data.title;
        }
      } catch (e) { /* ignore */ }
    }
  });

  addSongBtn.addEventListener("click", () => {
    editIdInput.value = "";
    draftArtwork = "";
    songForm.reset();
    populateMemoryDropdown();
    songForm.hidden = !songForm.hidden;
  });

  cancelSongBtn.addEventListener("click", () => { songForm.hidden = true; songForm.reset(); });

  songForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();
    const platform = detectPlatform(url);
    const memOpt = memorySelect.options[memorySelect.selectedIndex];
    const song = {
      id: editIdInput.value || ("song_" + Date.now()),
      title: titleInput.value.trim(),
      artist: artistInput.value.trim(),
      album: albumInput.value.trim(),
      playlist: playlistInput.value.trim() || "Our Favorites",
      platform,
      url,
      externalUrl: platform !== "audio" ? url : "",
      artwork: draftArtwork,
      dedication: dedInput.value.trim(),
      story: storyInput.value.trim(),
      memoryId: memorySelect.value,
      memoryTitle: memorySelect.value && memOpt ? memOpt.textContent : "",
      addedBy: currentUserLabel(),
      dateAdded: new Date().toISOString().slice(0, 10)
    };

    const lists = loadJson(PLAYLISTS_KEY, DEFAULT_PLAYLISTS);
    if (song.playlist && !lists.includes(song.playlist)) {
      lists.push(song.playlist);
      saveJson(PLAYLISTS_KEY, lists);
    }

    const songs = loadJson(SONGS_KEY, DEFAULT_SONGS);
    const existingIdx = songs.findIndex((s) => s.id === song.id);
    if (existingIdx >= 0) songs[existingIdx] = song;
    else songs.unshift(song);
    saveJson(SONGS_KEY, songs);

    songForm.reset();
    songForm.hidden = true;
    renderPlaylists();
    renderSongs();
    showToast(existingIdx >= 0 ? "Song updated." : "Song added to Our Soundtrack.");
  });

  addPlaylistBtn.addEventListener("click", () => {
    const name = window.prompt("New playlist name:");
    if (!name || !name.trim()) return;
    const lists = loadJson(PLAYLISTS_KEY, DEFAULT_PLAYLISTS);
    if (!lists.includes(name.trim())) {
      lists.push(name.trim());
      saveJson(PLAYLISTS_KEY, lists);
      renderPlaylists();
    }
  });

  /* -------- Spotify Official PKCE OAuth & Search -------- */
  function getSpotifyToken() {
    try {
      const raw = localStorage.getItem(SP_TOKEN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.expiresAt && Date.now() < parsed.expiresAt) return parsed.accessToken;
    } catch (e) { /* ignore */ }
    return null;
  }

  function updateSpotifyAuthUI() {
    const token = getSpotifyToken();
    const savedClientId = localStorage.getItem(SP_CLIENT_KEY) || "";
    if (spClientInput && savedClientId) spClientInput.value = savedClientId;
    if (token) {
      spStatus.textContent = "SPOTIFY CONNECTED (PKCE)";
      spConnectBtn.textContent = "Spotify Connected";
      spSetupBox.hidden = true;
      spSearchBox.hidden = false;
      spDisconnectBtn.hidden = false;
    } else {
      spStatus.textContent = "SPOTIFY WEB API (PKCE OAUTH)";
      spConnectBtn.textContent = "Connect Spotify";
      spSetupBox.hidden = false;
      spSearchBox.hidden = true;
      spDisconnectBtn.hidden = true;
    }
  }

  async function startSpotifyPKCE() {
    const clientId = spClientInput.value.trim();
    if (!clientId) { spClientInput.focus(); return; }
    localStorage.setItem(SP_CLIENT_KEY, clientId);

    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    const verifier = btoa(String.fromCharCode(...array)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    localStorage.setItem(SP_VERIFIER_KEY, verifier);

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    const redirectUri = window.location.origin + window.location.pathname;
    const scopes = "user-read-playback-state user-modify-playback-state";
    const authUrl = `https://accounts.spotify.com/authorize?client_id=${encodeURIComponent(clientId)}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scopes)}&code_challenge_method=S256&code_challenge=${encodeURIComponent(challenge)}`;
    window.location.href = authUrl;
  }

  async function handleSpotifyCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const clientId = localStorage.getItem(SP_CLIENT_KEY);
    const verifier = localStorage.getItem(SP_VERIFIER_KEY);
    if (!code || !clientId || !verifier) return;

    try {
      const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          grant_type: "authorization_code",
          code,
          redirect_uri: window.location.origin + window.location.pathname,
          code_verifier: verifier
        })
      });
      const data = await res.json();
      if (data.access_token) {
        localStorage.setItem(SP_TOKEN_KEY, JSON.stringify({
          accessToken: data.access_token,
          expiresAt: Date.now() + (data.expires_in || 3600) * 1000
        }));
      }
      window.history.replaceState({}, document.title, window.location.pathname + "#music");
    } catch (e) { /* ignore */ }
  }

  spConnectBtn.addEventListener("click", () => { spPanel.hidden = !spPanel.hidden; });
  spOauthBtn.addEventListener("click", startSpotifyPKCE);
  spDisconnectBtn.addEventListener("click", () => {
    localStorage.removeItem(SP_TOKEN_KEY);
    updateSpotifyAuthUI();
  });

  async function runSpotifySearch() {
    const token = getSpotifyToken();
    const q = spSearchInput.value.trim();
    if (!token || !q) return;
    spResultsEl.innerHTML = `<div class="lyrics-status">Searching Spotify…</div>`;
    try {
      const res = await fetch(`https://api.spotify.com/v1/search?type=track&limit=6&q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        localStorage.removeItem(SP_TOKEN_KEY);
        updateSpotifyAuthUI();
        return;
      }
      const data = await res.json();
      const tracks = (data.tracks && data.tracks.items) || [];
      spResultsEl.innerHTML = tracks.length ? "" : `<div class="lyrics-status">No tracks found.</div>`;
      tracks.forEach((t) => {
        const art = (t.album && t.album.images && t.album.images[0] && t.album.images[0].url) || "";
        const artistNames = (t.artists || []).map((a) => a.name).join(", ");
        const el = document.createElement("div");
        el.className = "sp-result";
        el.innerHTML = `
          <img src="${escapeHtml(art)}" alt="">
          <div class="sp-result-info">
            <div class="sp-result-title">${escapeHtml(t.name)}</div>
            <div class="sp-result-artist">${escapeHtml(artistNames)}</div>
          </div>
          <button type="button" class="btn-link">+ Add</button>
        `;
        el.querySelector("button").addEventListener("click", () => {
          const songs = loadJson(SONGS_KEY, DEFAULT_SONGS);
          songs.unshift({
            id: "song_" + Date.now(),
            title: t.name,
            artist: artistNames,
            album: t.album ? t.album.name : "",
            playlist: "Our Favorites",
            platform: "spotify",
            url: t.external_urls ? t.external_urls.spotify : "",
            externalUrl: t.external_urls ? t.external_urls.spotify : "",
            spotifyUri: t.uri,
            artwork: art,
            dedication: "I want us to listen to this together.",
            story: "",
            addedBy: currentUserLabel(),
            dateAdded: new Date().toISOString().slice(0, 10)
          });
          saveJson(SONGS_KEY, songs);
          renderSongs();
        });
        spResultsEl.appendChild(el);
      });
    } catch (e) {
      spResultsEl.innerHTML = `<div class="lyrics-status">Could not reach Spotify API.</div>`;
    }
  }

  spSearchBtn.addEventListener("click", runSpotifySearch);

  window.refreshSoundtrack = () => { renderPlaylists(); renderSongs(); renderQueue(); };
  handleSpotifyCallback().then(() => {
    updateSpotifyAuthUI();
    renderPlaylists();
    renderSongs();
    renderQueue();
  });
})();

/* ---------------- 06. LITTLE THINGS — DAILY CONNECTION ---------------- */
(function initLittleThings() {
  const KEY = "safe_space_little_things_v1";

  const remText = document.getElementById("reminder-text");
  const remBy = document.getElementById("reminder-by");
  const editRemBtn = document.getElementById("edit-reminder-btn");
  const remForm = document.getElementById("reminder-form");
  const remInput = document.getElementById("reminder-input");
  const cancelRemBtn = document.getElementById("cancel-reminder-btn");

  const loveForm = document.getElementById("love-today-form");
  const loveInput = document.getElementById("love-today-input");
  const loveList = document.getElementById("love-today-list");

  const moodPills = document.getElementById("mood-pills");
  const moodNoteForm = document.getElementById("mood-note-form");
  const moodNoteInput = document.getElementById("mood-note-input");
  const moodStatusGrid = document.getElementById("mood-status-grid");

  const qText = document.getElementById("daily-question-text");
  const nextQBtn = document.getElementById("next-question-btn");
  const qForm = document.getElementById("question-answer-form");
  const qInput = document.getElementById("question-answer-input");
  const qList = document.getElementById("question-answers-list");

  const jarDisplay = document.getElementById("jar-note-display");
  const drawBtn = document.getElementById("draw-lovenote-btn");
  const jarForm = document.getElementById("jar-add-form");
  const jarInput = document.getElementById("jar-add-input");

  const reasonForm = document.getElementById("reason-form");
  const reasonInput = document.getElementById("reason-input");
  const reasonsList = document.getElementById("reasons-list");

  const dateForm = document.getElementById("dateidea-form");
  const dateInput = document.getElementById("dateidea-input");
  const dateList = document.getElementById("dateideas-list");

  const bucketForm = document.getElementById("bucket-form");
  const bucketInput = document.getElementById("bucket-input");
  const bucketList = document.getElementById("bucket-list");

  if (!remText || !loveForm) return;

  const QUESTIONS = [
    "What is one small moment with me you've been replaying lately?",
    "What song feels most like us right now?",
    "Where should our next quiet date be?",
    "What is something I do that instantly calms you down?",
    "What is a tiny tradition you want us to keep forever?"
  ];

  const DEFAULT_STATE = {
    reminder: { text: "Drink water, take a breath, and remember you are deeply loved today.", by: "us" },
    loveToday: [],
    moods: {
      1: { mood: "Peaceful", note: "" },
      2: { mood: "Missing you", note: "" }
    },
    questionIdx: 0,
    answers: {},
    jarNotes: [
      "You are my favorite part of every single day.",
      "I still smile whenever I see your name pop up on my screen.",
      "Thank you for being so patient, gentle, and warm with me."
    ],
    reasons: [],
    dateIdeas: [],
    bucketList: []
  };

  let selectedMood = "Peaceful";

  function getSlot() {
    return typeof window.getCurrentSlot === "function" ? window.getCurrentSlot() : 1;
  }

  function nameFor(slot) {
    return (typeof window.getAccountName === "function" ? window.getAccountName(slot) : null) || resolvedNames[slot - 1] || `Profile ${slot}`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch (e) { /* ignore */ }
    return structuredClone ? structuredClone(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function saveState(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ }
    cloudSave("little_things", st);
  }

  function renderChecklist(ulEl, items, stateKey, allowCheck) {
    ulEl.innerHTML = "";
    if (!items.length) {
      ulEl.innerHTML = `<li class="lyrics-status">Nothing added yet.</li>`;
      return;
    }
    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = `lt-check-item${item.done ? " done" : ""}`;
      li.innerHTML = `
        <label>
          ${allowCheck ? `<input type="checkbox" ${item.done ? "checked" : ""}>` : ""}
          <span>${escapeHtml(item.text)}</span>
        </label>
        <small>${escapeHtml(item.by || "")}</small>
        <button type="button" class="queue-mini-btn" title="Remove">&times;</button>
      `;
      if (allowCheck) {
        li.querySelector("input").addEventListener("change", (e) => {
          const st = loadState();
          st[stateKey] = st[stateKey].map((x) => x.id === item.id ? { ...x, done: e.target.checked } : x);
          saveState(st);
          renderAll();
        });
      }
      li.querySelector("button").addEventListener("click", () => {
        const st = loadState();
        st[stateKey] = st[stateKey].filter((x) => x.id !== item.id);
        saveState(st);
        renderAll();
      });
      ulEl.appendChild(li);
    });
  }

  function renderAll() {
    const st = loadState();
    const cur = getSlot();
    const ltSigned = document.getElementById("lt-signed-in-as");
    if (ltSigned) ltSigned.textContent = `Contributing as ${nameFor(cur)}`;

    remText.textContent = `“${st.reminder.text}”`;
    remBy.textContent = `— ${st.reminder.by}`;

    // Love Today
    loveList.innerHTML = st.loveToday.length
      ? ""
      : `<div class="lyrics-status">Write one thing you love about them today.</div>`;
    st.loveToday.slice(0, 6).forEach((item) => {
      const row = document.createElement("div");
      row.className = "lt-note-row";
      row.innerHTML = `
        <div>
          <div class="lt-note-body">“${escapeHtml(item.text)}”</div>
          <div class="lt-note-meta">— ${escapeHtml(item.by)} · ${escapeHtml(item.date)}</div>
        </div>
        <button type="button" class="queue-mini-btn" title="Remove">&times;</button>
      `;
      row.querySelector("button").addEventListener("click", () => {
        const next = loadState();
        next.loveToday = next.loveToday.filter((x) => x.id !== item.id);
        saveState(next);
        renderAll();
      });
      loveList.appendChild(row);
    });

    // Moods
    moodStatusGrid.innerHTML = [1, 2].map((slot) => {
      const m = (st.moods && st.moods[slot]) || { mood: "—", note: "" };
      return `
        <div class="mood-person">
          <div class="mood-person-name">${escapeHtml(nameFor(slot))}</div>
          <div class="mood-person-val">${escapeHtml(m.mood)}</div>
          ${m.note ? `<div class="mood-person-note">“${escapeHtml(m.note)}”</div>` : ""}
        </div>
      `;
    }).join("");

    // Daily Question
    const qIdx = st.questionIdx % QUESTIONS.length;
    qText.textContent = QUESTIONS[qIdx];
    const ansForQ = (st.answers && st.answers[qIdx]) || {};
    qList.innerHTML = [1, 2].map((slot) => ansForQ[slot]
      ? `<div class="lt-note-row"><div><div class="lt-note-body">“${escapeHtml(ansForQ[slot])}”</div><div class="lt-note-meta">— ${escapeHtml(nameFor(slot))}</div></div></div>`
      : ""
    ).join("") || `<div class="lyrics-status">No answers yet for today's question.</div>`;

    renderChecklist(reasonsList, st.reasons || [], "reasons", false);
    renderChecklist(dateList, st.dateIdeas || [], "dateIdeas", true);
    renderChecklist(bucketList, st.bucketList || [], "bucketList", true);
  }

  editRemBtn.addEventListener("click", () => {
    remInput.value = loadState().reminder.text;
    remForm.hidden = false;
  });
  cancelRemBtn.addEventListener("click", () => { remForm.hidden = true; });
  remForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = remInput.value.trim();
    if (!val) return;
    const st = loadState();
    st.reminder = { text: val, by: nameFor(getSlot()) };
    saveState(st);
    remForm.hidden = true;
    renderAll();
    showToast("Today's reminder updated.");
  });

  loveForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = loveInput.value.trim();
    if (!val) return;
    const st = loadState();
    st.loveToday.unshift({
      id: "lt_" + Date.now(),
      text: val,
      by: nameFor(getSlot()),
      date: new Date().toLocaleDateString()
    });
    saveState(st);
    loveForm.reset();
    renderAll();
    showToast("Added to today's notes.");
  });

  moodPills.querySelectorAll("[data-mood]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedMood = btn.dataset.mood;
      moodPills.querySelectorAll("[data-mood]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  moodNoteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const st = loadState();
    st.moods = st.moods || {};
    st.moods[getSlot()] = { mood: selectedMood, note: moodNoteInput.value.trim() };
    saveState(st);
    moodNoteForm.reset();
    renderAll();
    showToast("Mood checked in.");
  });

  nextQBtn.addEventListener("click", () => {
    const st = loadState();
    st.questionIdx = (st.questionIdx + 1) % QUESTIONS.length;
    saveState(st);
    renderAll();
  });

  qForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = qInput.value.trim();
    if (!val) return;
    const st = loadState();
    const qIdx = st.questionIdx % QUESTIONS.length;
    st.answers = st.answers || {};
    st.answers[qIdx] = st.answers[qIdx] || {};
    st.answers[qIdx][getSlot()] = val;
    saveState(st);
    qForm.reset();
    renderAll();
    showToast("Answer saved.");
  });

  drawBtn.addEventListener("click", () => {
    const notes = loadState().jarNotes || [];
    if (!notes.length) return;
    const pick = notes[Math.floor(Math.random() * notes.length)];
    jarDisplay.textContent = `“${pick}”`;
  });

  jarForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = jarInput.value.trim();
    if (!val) return;
    const st = loadState();
    st.jarNotes.push(val);
    saveState(st);
    jarForm.reset();
    jarDisplay.textContent = `“${val}”`;
    showToast("Love note dropped into jar.");
  });

  function bindChecklistAdd(formEl, inputEl, stateKey) {
    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = inputEl.value.trim();
      if (!val) return;
      const st = loadState();
      st[stateKey].unshift({ id: "ck_" + Date.now(), text: val, by: nameFor(getSlot()), done: false });
      saveState(st);
      formEl.reset();
      renderAll();
    });
  }

  bindChecklistAdd(reasonForm, reasonInput, "reasons");
  bindChecklistAdd(dateForm, dateInput, "dateIdeas");
  bindChecklistAdd(bucketForm, bucketInput, "bucketList");

  window.refreshLittleThingsNames = renderAll;
  renderAll();
})();

/* ---------------- 07. USER ACCOUNTS, PASSCODE SECURITY & SYNC ---------------- */
(function initAccounts() {
  const ACCOUNTS_KEY = "safe_space_accounts_v1";
  const SESSION_KEY = "safe_space_session_slot_v1";

  const modal = document.getElementById("account-modal");
  const openBtn = document.getElementById("open-account-btn");
  const switchBtn = document.getElementById("switch-account-btn");
  const closeBtn = document.getElementById("acc-close");
  const hdrAvatar = document.getElementById("hdr-active-avatar");
  const hdrName = document.getElementById("hdr-active-name");

  const tabSwitch = document.getElementById("acc-tab-switch");
  const tabSettings = document.getElementById("acc-tab-settings");
  const paneSwitch = document.getElementById("acc-pane-switch");
  const cardsRow = document.getElementById("account-cards-row");
  const passForm = document.getElementById("acc-passcode-form");
  const targetSlotInput = document.getElementById("acc-target-slot");
  const passPrompt = document.getElementById("acc-passcode-prompt");
  const passInput = document.getElementById("acc-passcode-input");
  const passErr = document.getElementById("acc-passcode-error");

  const settingsForm = document.getElementById("acc-settings-form");
  const setNameInput = document.getElementById("set-name-input");
  const setAvatarInput = document.getElementById("set-avatar-input");
  const setBioInput = document.getElementById("set-bio-input");
  const setPassInput = document.getElementById("set-passcode-input");
  const removePassBtn = document.getElementById("acc-remove-pass-btn");

  if (!modal || !openBtn) return;

  const syncChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("safe_space_sync_v1") : null;

  const DEFAULT_ACCOUNTS = {
    1: { displayName: "", avatar: "", bio: "", passcodeHash: "" },
    2: { displayName: "", avatar: "", bio: "", passcodeHash: "" }
  };

  function loadAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (raw) return { ...DEFAULT_ACCOUNTS, ...JSON.parse(raw) };
    } catch (e) { /* ignore */ }
    return { ...DEFAULT_ACCOUNTS };
  }

  function saveAccounts(accs) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accs)); } catch (e) { /* ignore */ }
    if (syncChannel) syncChannel.postMessage({ type: "accounts_updated" });
  }

  function getCurrentSlot() {
    const raw = Number(localStorage.getItem(SESSION_KEY) || "1");
    return raw === 2 ? 2 : 1;
  }

  function setCurrentSlot(slot) {
    localStorage.setItem(SESSION_KEY, String(slot));
    refreshAllUI();
    if (syncChannel) syncChannel.postMessage({ type: "session_changed" });
  }

  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  window.getCurrentSlot = getCurrentSlot;
  window.getAccountName = (slot) => {
    const acc = loadAccounts()[slot];
    return (acc && acc.displayName) || resolvedNames[slot - 1] || `Profile ${slot}`;
  };

  function getAvatar(slot) {
    const acc = loadAccounts()[slot];
    if (acc && acc.avatar) return acc.avatar;
    const domAvatar = document.getElementById(`avatar-${slot}`);
    return (domAvatar && domAvatar.src) || `https://cdn.discordapp.com/embed/avatars/${slot - 1}.png`;
  }

  function refreshAllUI() {
    const slot = getCurrentSlot();
    if (hdrAvatar) hdrAvatar.src = getAvatar(slot);
    if (hdrName) hdrName.textContent = window.getAccountName(slot);
    if (typeof window.refreshLettersNames === "function") window.refreshLettersNames();
    if (typeof window.refreshLittleThingsNames === "function") window.refreshLittleThingsNames();
  }

  function renderSwitchCards() {
    const accs = loadAccounts();
    const cur = getCurrentSlot();
    cardsRow.innerHTML = "";
    [1, 2].forEach((slot) => {
      const acc = accs[slot] || {};
      const locked = !!acc.passcodeHash;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `acc-select-card${slot === cur ? " active" : ""}`;
      btn.innerHTML = `
        <img src="${escapeHtml(getAvatar(slot))}" alt="">
        <div>
          <div class="acc-select-name">${escapeHtml(window.getAccountName(slot))}</div>
          <div class="acc-select-meta">${slot === cur ? "Signed in" : locked ? "Passcode protected" : "Click to sign in"}</div>
        </div>
      `;
      btn.addEventListener("click", () => {
        if (slot === cur) {
          closeModal();
          return;
        }
        if (locked) {
          targetSlotInput.value = String(slot);
          passPrompt.textContent = `ENTER PASSCODE FOR ${window.getAccountName(slot).toUpperCase()}`;
          passInput.value = "";
          passErr.hidden = true;
          passForm.hidden = false;
          passInput.focus();
        } else {
          setCurrentSlot(slot);
          closeModal();
        }
      });
      cardsRow.appendChild(btn);
    });
  }

  function populateSettingsForm() {
    const slot = getCurrentSlot();
    const acc = loadAccounts()[slot] || {};
    setNameInput.value = acc.displayName || window.getAccountName(slot);
    setBioInput.value = acc.bio || "";
    setPassInput.value = "";
    removePassBtn.hidden = !acc.passcodeHash;
  }

  function openModal(tab) {
    renderSwitchCards();
    populateSettingsForm();
    passForm.hidden = true;
    const isSettings = tab === "settings";
    tabSwitch.classList.toggle("active", !isSettings);
    tabSettings.classList.toggle("active", isSettings);
    paneSwitch.hidden = isSettings;
    settingsForm.hidden = !isSettings;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  openBtn.addEventListener("click", () => openModal("settings"));
  switchBtn.addEventListener("click", () => openModal("switch"));
  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  tabSwitch.addEventListener("click", () => openModal("switch"));
  tabSettings.addEventListener("click", () => openModal("settings"));

  passForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const target = Number(targetSlotInput.value);
    const accs = loadAccounts();
    const hash = await sha256Hex(passInput.value);
    if (accs[target] && hash === accs[target].passcodeHash) {
      setCurrentSlot(target);
      passForm.hidden = true;
      closeModal();
    } else {
      passErr.textContent = "Incorrect passcode. Please try again.";
      passErr.hidden = false;
    }
  });

  let pendingAvatar = null;
  setAvatarInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { pendingAvatar = String(reader.result || ""); };
    reader.readAsDataURL(file);
  });

  settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const slot = getCurrentSlot();
    const accs = loadAccounts();
    const cur = accs[slot] || {};
    cur.displayName = setNameInput.value.trim();
    cur.bio = setBioInput.value.trim();
    if (pendingAvatar) {
      cur.avatar = pendingAvatar;
      pendingAvatar = null;
    }
    if (setPassInput.value.trim()) {
      cur.passcodeHash = await sha256Hex(setPassInput.value.trim());
    }
    accs[slot] = cur;
    saveAccounts(accs);
    refreshAllUI();
    closeModal();
  });

  removePassBtn.addEventListener("click", () => {
    if (!window.confirm("Remove passcode protection from this account?")) return;
    const slot = getCurrentSlot();
    const accs = loadAccounts();
    if (accs[slot]) accs[slot].passcodeHash = "";
    saveAccounts(accs);
    populateSettingsForm();
    showToast("Passcode removed.");
  });

  if (syncChannel) {
    syncChannel.onmessage = () => refreshAllUI();
  }
  window.addEventListener("storage", (e) => {
    if (e.key === ACCOUNTS_KEY || e.key === SESSION_KEY) refreshAllUI();
  });

  // Restore server-side Discord OAuth session when served over HTTP/HTTPS
  const logoutBtn = document.getElementById("logout-btn");
  if (window.location.protocol.startsWith("http")) {
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.authenticated || !data.user) return;
        const u = data.user;
        const slot = u.id === CONFIG.DISCORD_ID_2 ? 2 : 1;
        const accs = loadAccounts();
        accs[slot] = {
          ...(accs[slot] || {}),
          displayName: u.global_name || u.username || (accs[slot] && accs[slot].displayName) || "",
          avatar: u.avatar || (accs[slot] && accs[slot].avatar) || ""
        };
        saveAccounts(accs);
        setCurrentSlot(slot);

        if (switchBtn) switchBtn.hidden = true;
        if (tabSwitch) tabSwitch.hidden = true;
        if (logoutBtn) {
          logoutBtn.hidden = false;
          logoutBtn.addEventListener("click", async () => {
            await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
            window.location.href = "/";
          });
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get("welcome") === "1") {
          showToast(`Welcome home, ${u.global_name || u.username}.`);
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      })
      .catch(() => {});
  }

  refreshAllUI();
})();

/* ---------------- HYDRATE SHARED CLOUD DATA ON LOAD & AUTO-SYNC ---------------- */
(function initCloudHydration() {
  if (!window.location.protocol.startsWith("http")) return;
  let lastSnapshot = "";

  async function pullCloudData() {
    try {
      const r = await fetch("/api/journal/data", { credentials: "same-origin", cache: "no-store" });
      if (!r.ok) return;
      const data = await r.json();
      if (!data || typeof data !== "object") return;
      const snap = JSON.stringify(data);
      if (snap === lastSnapshot) return;
      lastSnapshot = snap;

      if (data.hero_photo) {
        try { localStorage.setItem("universe_hero_photo_v1", data.hero_photo); } catch {}
        const img = document.getElementById("hero-photo-img");
        const ph = document.getElementById("hero-photo-placeholder");
        if (img && ph) {
          img.src = data.hero_photo;
          img.hidden = false;
          ph.hidden = true;
        }
      }
      if (data.hero_caption) {
        try { localStorage.setItem("universe_hero_caption_v1", data.hero_caption); } catch {}
        const cap = document.getElementById("hero-photo-caption");
        if (cap) cap.textContent = data.hero_caption;
      }
      if (data.daily_note) {
        try { localStorage.setItem("universe_daily_note_v1", data.daily_note); } catch {}
        const dn = document.getElementById("daily-message-text");
        if (dn) dn.textContent = `“${data.daily_note}”`;
      }
      if (Array.isArray(data.open_when)) {
        try { localStorage.setItem("safe_space_openwhen_v1", JSON.stringify(data.open_when)); } catch {}
      }
      if (Array.isArray(data.letters)) {
        try { localStorage.setItem("safe_space_letters_v2", JSON.stringify(data.letters)); } catch {}
        if (typeof window.refreshLettersNames === "function") window.refreshLettersNames();
      }
      if (data.little_things) {
        try { localStorage.setItem("safe_space_little_things_v1", JSON.stringify(data.little_things)); } catch {}
        if (typeof window.refreshLittleThingsNames === "function") window.refreshLittleThingsNames();
      }
      if (Array.isArray(data.songs)) {
        try { localStorage.setItem("safe_space_soundtrack_v1", JSON.stringify(data.songs)); } catch {}
      }
      if (Array.isArray(data.playlists)) {
        try { localStorage.setItem("safe_space_playlists_v1", JSON.stringify(data.playlists)); } catch {}
      }
      if (Array.isArray(data.queue)) {
        try { localStorage.setItem("safe_space_queue_v1", JSON.stringify(data.queue)); } catch {}
      }
      if (Array.isArray(data.queue_history)) {
        try { localStorage.setItem("safe_space_queue_history_v1", JSON.stringify(data.queue_history)); } catch {}
      }
      if (typeof window.refreshSoundtrack === "function") window.refreshSoundtrack();
      if (Array.isArray(data.milestones) && typeof window.hydrateMilestones === "function") {
        window.hydrateMilestones(data.milestones);
      }
      if (Array.isArray(data.entries) && typeof window.hydrateJournalEntries === "function") {
        window.hydrateJournalEntries(data.entries);
      }
    } catch (e) { /* ignore */ }
  }

  pullCloudData();
  setInterval(() => { if (!document.hidden) pullCloudData(); }, 8000);
  window.addEventListener("focus", pullCloudData);
})();

/* ---------------- 08. NAVIGATION & SECTION PAGE TRANSITIONS ---------------- */
(function initNavSpy() {
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const setActive = (id) => {
    navLinks.forEach((a) => {
      const match = a.dataset.nav === id;
      a.classList.toggle("active", match);
      if (match) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };

  // Gentle fade + slight upward motion when navigating between sections
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = link.dataset.nav;
      const targetEl = document.getElementById(targetId);
      setActive(targetId);
      if (targetEl && !reducedMotion) {
        targetEl.classList.remove("page-entering");
        void targetEl.offsetWidth;
        targetEl.classList.add("page-entering");
      }
    });
  });

  // Realistic Journal Page-Turn when clicking "Open Our Journal"
  const openJournalBtn = document.getElementById("open-journal-btn");
  const turnOverlay = document.getElementById("journal-turn-overlay");
  if (openJournalBtn && turnOverlay && !reducedMotion) {
    openJournalBtn.addEventListener("click", (e) => {
      e.preventDefault();
      turnOverlay.classList.add("active");
      turnOverlay.setAttribute("aria-hidden", "false");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          turnOverlay.classList.add("turning");
        });
      });
      setTimeout(() => {
        const story = document.getElementById("story");
        if (story) {
          story.scrollIntoView({ behavior: "smooth" });
          story.classList.remove("page-entering");
          void story.offsetWidth;
          story.classList.add("page-entering");
        }
        setActive("story");
      }, 480);
      setTimeout(() => {
        turnOverlay.classList.remove("active", "turning");
        turnOverlay.setAttribute("aria-hidden", "true");
      }, 950);
    });
  }

  if (!navLinks.length || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.find((e) => e.isIntersecting);
      if (visible && visible.target.id) setActive(visible.target.id);
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );

  ["home", "story", "memories", "music", "letters", "little-things"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
})();

/* ---------------- 09. GENTLE REVEAL OBSERVER ---------------- */
(function initGentleReveal() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          obs.unobserve(e.target);
        }
      });
    },
    { threshold: 0.05 }
  );

  document.querySelectorAll(".section").forEach((sec) => {
    sec.classList.add("reveal-ready");
    obs.observe(sec);
  });
})();
