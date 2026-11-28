/* ================================================================
   CONFIG — Edit these settings to customize your UsOnly page.
   Both Discord accounts must join https://discord.gg/lanyard at
   least once so Lanyard can stream their live presence data.
   ================================================================ */
const CONFIG = {
  DISCORD_ID_1: "285061795029450754",
  DISCORD_ID_2: "591587857454465041",

  SITE_TITLE: "Safe Space",
  HERO_TITLE: "SAFE SPACE",
  EYEBROW: "Loving Each Other Forever.",
  FALLBACK_NAME_1: "Profile 1",
  FALLBACK_NAME_2: "Profile 2",
  FOOTER_TEXT: "Safe Space",

  POLL_MS: 15000,

  // Local MP3 track path next to index.html, or click "Load MP3" in the player.
  AUDIO_TRACK_URL: "Gigi Perez - Sailor Song (Lyrics).mp3",
  DEFAULT_VOLUME: 0.1,
  AUTOPLAY: true,
  AUDIO_TRACK_TITLE: "Sailor Song",
  AUDIO_TRACK_ARTIST: "Gigi Perez",
  AUTO_FETCH_LYRICS: true,
  AUTO_FETCH_METADATA: true,

  // Private Safe Space Journal Discord OAuth login URL
  JOURNAL_LOGIN_URL: "/api/auth/login",

  // Optional override: paste [mm:ss.xx] LRC lines here to use instead of LRCLIB.
  LRC_TEXT: ``
};

/* ---------------- HEADER & BRANDING ---------------- */
const resolvedNames = [CONFIG.FALLBACK_NAME_1, CONFIG.FALLBACK_NAME_2];

function syncPageTitleAndSubtitle() {
  const pairLabel = `${resolvedNames[0]} · ${resolvedNames[1]}`;
  const subtitleEl = document.getElementById("couple-subtitle");
  if (subtitleEl) subtitleEl.textContent = pairLabel;
  document.title = `${pairLabel} [${CONFIG.SITE_TITLE}]`;
}

(function initStaticCopy() {
  const eyebrowEl = document.getElementById("eyebrow-text");
  const heroEl = document.getElementById("hero-title");
  const enterTitleEl = document.getElementById("enter-title");
  const footerEl = document.getElementById("site-footer");
  const enterUniverseEl = document.getElementById("enter-universe-link");
  if (eyebrowEl) eyebrowEl.textContent = CONFIG.EYEBROW;
  if (heroEl) heroEl.textContent = CONFIG.HERO_TITLE;
  if (enterTitleEl) enterTitleEl.textContent = CONFIG.HERO_TITLE;
  if (footerEl) footerEl.textContent = CONFIG.FOOTER_TEXT;
  if (enterUniverseEl && CONFIG.JOURNAL_LOGIN_URL) enterUniverseEl.href = CONFIG.JOURNAL_LOGIN_URL;
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("denied") === "1" && subtitleEl) {
    subtitleEl.textContent = "This little universe is private.";
  }
  syncPageTitleAndSubtitle();
})();

/* ---------------- UTILITIES ---------------- */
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
  const safeArtist = escapeHtml((artist || "Safe Space").slice(0, 28));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="100%" height="100%" fill="#090312"/><rect x="14" y="14" width="212" height="212" rx="24" fill="#160929" stroke="#c084fc" stroke-opacity="0.35"/><text x="120" y="108" text-anchor="middle" font-family="Segoe UI, Arial" font-size="22" fill="#f5ecff">${safeTitle}</text><text x="120" y="142" text-anchor="middle" font-family="Segoe UI, Arial" font-size="13" fill="#d8b4fe">${safeArtist}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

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
  if (fill._interval) {
    clearInterval(fill._interval);
    fill._interval = null;
  }
  if (!ts || !ts.end || ts.end <= ts.start) {
    fill.style.width = "0%";
    return;
  }
  const tick = () => {
    const pct = Math.min(100, Math.max(0, ((Date.now() - ts.start) / (ts.end - ts.start)) * 100));
    fill.style.width = pct + "%";
  };
  tick();
  fill._interval = setInterval(tick, 1000);
}

function clearHudProgress(slot) {
  const fill = document.getElementById(`hud-bar-${slot}`);
  if (fill && fill._interval) {
    clearInterval(fill._interval);
    fill._interval = null;
  }
  if (fill) fill.style.width = "0%";
}

function renderServerTag(slot, user) {
  const tagEl = document.getElementById(`server-tag-${slot}`);
  if (!tagEl) return;

  const guild = user && (user.primary_guild || user.clan);
  if (guild && guild.tag && guild.identity_enabled !== false) {
    const badgeHtml = guild.identity_guild_id && guild.badge
      ? `<img src="https://cdn.discordapp.com/clan-badges/${encodeURIComponent(guild.identity_guild_id)}/${encodeURIComponent(guild.badge)}.png?size=32" alt="" onerror="this.remove()">`
      : "";
    tagEl.innerHTML = `${badgeHtml}<span>${escapeHtml(guild.tag)}</span>`;
    tagEl.title = `Server tag: ${guild.tag}`;
    tagEl.hidden = false;
  } else {
    tagEl.innerHTML = "";
    tagEl.removeAttribute("title");
    tagEl.hidden = true;
  }
}

function renderProfile(slot, data) {
  const user = data.discord_user;
  const displayName = user.global_name || user.username;
  resolvedNames[slot - 1] = displayName;
  syncPageTitleAndSubtitle();

  const avatarEl = document.getElementById(`avatar-${slot}`);
  if (user.avatar) {
    const ext = user.avatar.startsWith("a_") ? "gif" : "png";
    avatarEl.src = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=256`;
  } else {
    avatarEl.src = `https://cdn.discordapp.com/embed/avatars/${(slot - 1) % 6}.png`;
  }

  document.getElementById(`name-${slot}`).textContent = displayName;
  renderServerTag(slot, user);

  const status = data.discord_status || "offline";
  const dot = document.getElementById(`status-dot-${slot}`);
  dot.className = `status-dot ${status}`;
  document.getElementById(`status-label-${slot}`).textContent = STATUS_LABELS[status] || "Offline";

  const getActivityRecency = (a) => Math.max(
    Number(a && a.created_at) || 0,
    Number(a && a.timestamps && a.timestamps.start) || 0
  );

  const activityBox = document.getElementById(`activity-${slot}`);
  const activities = Array.isArray(data.activities) ? data.activities : [];
  const customStatus = activities.find((a) => a.type === 4);
  const playing = activities
    .filter((a) => a.type === 0)
    .sort((a, b) => getActivityRecency(b) - getActivityRecency(a))[0];

  if (customStatus && (customStatus.state || (customStatus.emoji && !customStatus.emoji.id && customStatus.emoji.name))) {
    const emojiPrefix = customStatus.emoji && !customStatus.emoji.id && customStatus.emoji.name
      ? `${escapeHtml(customStatus.emoji.name)} `
      : "";
    const stateText = customStatus.state ? escapeHtml(customStatus.state) : "";
    activityBox.innerHTML = `<span>${emojiPrefix}${stateText}</span>`;
  } else if (playing) {
    activityBox.innerHTML = `<b>${escapeHtml(playing.name)}</b>${playing.details ? "<br>" + escapeHtml(playing.details) : ""}`;
  } else {
    activityBox.innerHTML = `<span class="muted">no activity reported</span>`;
  }

  // Discord Spotify Now Playing HUD
  const hud = document.getElementById(`hud-${slot}`);
  if (data.listening_to_spotify && data.spotify) {
    hud.classList.add("show");
    document.getElementById(`hud-art-${slot}`).src = data.spotify.album_art_url || "";
    document.getElementById(`hud-track-${slot}`).textContent = data.spotify.song || "—";
    document.getElementById(`hud-artist-${slot}`).textContent = data.spotify.artist || "—";
    updateHudProgress(slot, data.spotify.timestamps);
  } else {
    hud.classList.remove("show");
    clearHudProgress(slot);
  }
}

function renderError(slot, id) {
  resolvedNames[slot - 1] = slot === 1 ? CONFIG.FALLBACK_NAME_1 : CONFIG.FALLBACK_NAME_2;
  syncPageTitleAndSubtitle();

  document.getElementById(`name-${slot}`).textContent = resolvedNames[slot - 1];
  renderServerTag(slot, null);
  document.getElementById(`status-dot-${slot}`).className = "status-dot offline";
  document.getElementById(`status-label-${slot}`).textContent = "Unavailable";
  document.getElementById(`activity-${slot}`).innerHTML =
    `<div class="card-error">No presence data for <b>${escapeHtml(id)}</b>.<br>Make sure this account has joined <a href="https://discord.gg/lanyard" target="_blank" rel="noopener noreferrer">discord.gg/lanyard</a> at least once.</div>`;

  const hud = document.getElementById(`hud-${slot}`);
  hud.classList.remove("show");
  clearHudProgress(slot);
}

async function pollAll() {
  const requests = [
    [1, CONFIG.DISCORD_ID_1],
    [2, CONFIG.DISCORD_ID_2]
  ].map(async ([slot, id]) => {
    try {
      const data = await fetchPresence(id);
      renderProfile(slot, data);
    } catch (e) {
      renderError(slot, id);
    }
  });
  await Promise.allSettled(requests);
}

pollAll();
setInterval(() => {
  pollAll().catch(() => { });
}, CONFIG.POLL_MS);

/* Real-time layer via Lanyard WebSocket (polling remains active as fallback) */
(function connectLanyardSocket() {
  let heartbeatTimer = null;
  try {
    const ws = new WebSocket("wss://api.lanyard.rest/socket");
    ws.onopen = () => {
      ws.send(JSON.stringify({
        op: 2,
        d: { subscribe_to_ids: [CONFIG.DISCORD_ID_1, CONFIG.DISCORD_ID_2] }
      }));
    };
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.op === 1 && payload.d && payload.d.heartbeat_interval) {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ op: 3 }));
          }
        }, payload.d.heartbeat_interval);
      }
      if ((payload.t === "PRESENCE_UPDATE" || payload.t === "INIT_STATE") && payload.d) {
        const users = payload.t === "INIT_STATE" ? Object.values(payload.d) : [payload.d];
        users.forEach((u) => {
          if (!u || !u.discord_user) return;
          if (u.discord_user.id === CONFIG.DISCORD_ID_1) renderProfile(1, u);
          if (u.discord_user.id === CONFIG.DISCORD_ID_2) renderProfile(2, u);
        });
      }
    };
    ws.onclose = () => {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    };
  } catch (e) {
    /* Polling already covers presence updates */
  }
})();

/* ---------------- 3D CHROME ORB & STARFIELD (Three.js) ---------------- */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let audioBoost = 0;
let stepOrb = null;
let stepBg = null;

if (typeof THREE !== "undefined") {
  // Centerpiece chrome torus knot
  try {
    const canvas = document.getElementById("orb-canvas");
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    function fitRenderer() {
      const size = canvas.parentElement.clientWidth || 320;
      renderer.setSize(size, size, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    }
    fitRenderer();
    window.addEventListener("resize", fitRenderer);

    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.35);
    heartShape.bezierCurveTo(0, 0.35, -0.1, 0.85, -0.65, 0.85);
    heartShape.bezierCurveTo(-1.35, 0.85, -1.35, 0.0, -1.35, 0.0);
    heartShape.bezierCurveTo(-1.35, -0.45, -0.85, -0.95, 0, -1.4);
    heartShape.bezierCurveTo(0.85, -0.95, 1.35, -0.45, 1.35, 0.0);
    heartShape.bezierCurveTo(1.35, 0.0, 1.35, 0.85, 0.65, 0.85);
    heartShape.bezierCurveTo(0.1, 0.85, 0, 0.35, 0, 0.35);

    const geometry = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 1,
      bevelSize: 0.25,
      bevelThickness: 0.28,
      curveSegments: 32
    });
    geometry.center();

    const material = new THREE.MeshPhysicalMaterial({
      color: 0xc9a6ff,
      emissive: 0x4d267a,
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      reflectivity: 1
    });
    const knot = new THREE.Mesh(geometry, material);
    scene.add(knot);

    const keyLight = new THREE.PointLight(0xf5ecff, 3.2, 24);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xa855f7, 3.6, 24);
    rimLight.position.set(-5, -3, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xd8b4fe, 2.2, 22);
    fillLight.position.set(-3, 3, 4);
    scene.add(fillLight);

    scene.add(new THREE.AmbientLight(0x4d267a, 1.2));

    const baseRotSpeed = reducedMotion ? 0.001 : 0.004;

    stepOrb = (dt, now) => {
      const step = (baseRotSpeed + audioBoost * 0.02) * dt;
      knot.rotation.y += step;
      knot.rotation.x = Math.sin(now * 0.001) * 0.15;
      const scale = 1.05 + audioBoost * 0.18;
      knot.scale.set(scale, scale, scale);
      keyLight.position.x = Math.sin(now * 0.0003) * 5;
      renderer.render(scene, camera);
    };
  } catch (err) {
    console.warn("WebGL unavailable for orb-canvas:", err);
  }

  // Drifting starfield backdrop
  try {
    const bgCanvas = document.getElementById("bg-canvas");
    const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    bgCamera.position.z = 8;

    function fitBg() {
      bgRenderer.setSize(window.innerWidth, window.innerHeight);
      bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      bgCamera.aspect = window.innerWidth / window.innerHeight;
      bgCamera.updateProjectionMatrix();
    }
    fitBg();
    window.addEventListener("resize", fitBg);

    const starCount = 260;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 24;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 24;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 4;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xd8b4fe, size: 0.032, transparent: true, opacity: 0.65 });
    const stars = new THREE.Points(starGeo, starMat);
    bgScene.add(stars);

    stepBg = (dt) => {
      stars.rotation.y += 0.0004 * dt;
      stars.rotation.x += 0.0001 * dt;
      bgRenderer.render(bgScene, bgCamera);
    };
  } catch (err) {
    console.warn("WebGL unavailable for bg-canvas:", err);
  }
}

/* ---------------- MOUSE PARALLAX TILT ON PROFILE CARDS ---------------- */
document.querySelectorAll("[data-tilt]").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(0)`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "rotateY(0deg) rotateX(0deg)";
  });
});

/* ---------------- AUDIO PLAYER, VISUALIZER & SYNCED LYRICS ---------------- */
let audioElement = null;
let lyricLines = [];
let lyricLineEls = [];
let lyricsSynced = true;
let activeLyricIndex = -1;
let playerSyncTimer = null;
let loadedObjectUrl = null;
let lastBeatPulseAt = 0;

const vizEl = document.getElementById("viz");
const BAR_COUNT = 48;
for (let i = 0; i < BAR_COUNT; i++) {
  const bar = document.createElement("span");
  vizEl.appendChild(bar);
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
  } else {
    if (vizWasPlaying) {
      vizWasPlaying = false;
      for (let i = 0; i < bars.length; i++) {
        bars[i].style.transform = "scaleY(0.09)";
      }
    }
    if (audioBoost > 0.001) {
      audioBoost = Math.max(0, audioBoost * Math.pow(0.92, dt));
    } else {
      audioBoost = 0;
    }
  }
}

function parseLRC(lrc) {
  const lines = [];
  const rawLines = (lrc || "").split(/\r?\n/);
  rawLines.forEach((raw) => {
    const m = raw.match(/\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)/);
    if (!m) return;
    const minutes = parseInt(m[1], 10);
    const seconds = parseInt(m[2], 10);
    const millis = m[3] ? m[3].padEnd(3, "0") : "000";
    const time = minutes * 60 + seconds + parseInt(millis, 10) / 1000;
    const text = m[4].trim();
    if (text) lines.push({ time, text });
  });
  return lines;
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function updateActiveLyric(posSec, force = false) {
  const inner = document.getElementById("lyrics-inner");
  const panel = document.getElementById("lyrics-panel");
  if (!inner || !panel || !lyricLines.length || !lyricLineEls.length) return;

  const safeTime = Math.max(0, Number(posSec) || 0);
  let targetIndex = 0;
  for (let i = lyricLines.length - 1; i >= 0; i--) {
    if (safeTime >= lyricLines[i].time) {
      targetIndex = i;
      break;
    }
  }

  if (!force && targetIndex === activeLyricIndex) return;

  if (targetIndex !== activeLyricIndex) {
    activeLyricIndex = targetIndex;
    audioBoost = 0.85;
  }

  for (let index = 0; index < lyricLineEls.length; index++) {
    const line = lyricLineEls[index];
    line.classList.toggle("active", index === activeLyricIndex);
    line.classList.toggle("near", Math.abs(index - activeLyricIndex) === 1);
  }

  const activeLine = lyricLineEls[activeLyricIndex];
  if (activeLine) {
    const panelHeight = panel.clientHeight || 230;
    const top = activeLine.offsetTop;
    const height = activeLine.offsetHeight;
    const offset = top - panelHeight / 2 + height / 2;
    inner.style.transform = `translateY(${-Math.max(0, offset)}px)`;
  }
}

function renderLyrics() {
  const inner = document.getElementById("lyrics-inner");
  if (!inner) return;

  if (!lyricLines.length) {
    lyricLineEls = [];
    activeLyricIndex = -1;
    inner.innerHTML = '<div class="lyrics-empty">No synced lyrics found — paste LRC in app.js</div>';
    inner.style.transform = "translateY(0)";
    return;
  }

  activeLyricIndex = -1;
  inner.innerHTML = lyricLines
    .map((line, index) => `<div class="lyric-line" data-index="${index}">${escapeHtml(line.text)}</div>`)
    .join("");
  lyricLineEls = Array.from(inner.querySelectorAll(".lyric-line"));

  if (lyricsSynced) {
    updateActiveLyric(0, true);
  } else {
    inner.style.transform = "translateY(0)";
  }
}

async function loadSyncedLyrics(title, artist) {
  const inner = document.getElementById("lyrics-inner");
  if (CONFIG.LRC_TEXT && CONFIG.LRC_TEXT.trim()) {
    lyricLines = parseLRC(CONFIG.LRC_TEXT);
    lyricsSynced = !!lyricLines.length;
    renderLyrics();
    return;
  }

  if (!CONFIG.AUTO_FETCH_LYRICS) {
    lyricLines = [];
    lyricsSynced = false;
    renderLyrics();
    return;
  }

  if (inner) {
    inner.innerHTML = '<div class="lyrics-status">loading synced lyrics…</div>';
  }

  try {
    const url = `https://lrclib.net/api/get?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data && data.syncedLyrics) {
      lyricLines = parseLRC(data.syncedLyrics);
      lyricsSynced = !!lyricLines.length;
      renderLyrics();
      return;
    }

    if (data && data.plainLyrics) {
      lyricLines = data.plainLyrics
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text) => ({ time: 0, text }));
      lyricsSynced = false;
      renderLyrics();
      return;
    }

    lyricLines = [];
    lyricsSynced = false;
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
  if (stepOrb) stepOrb(dt, now);
  if (stepBg) stepBg(dt);
  stepViz(dt, now);
  if (lyricsSynced && lyricLines.length && audioElement && !audioElement.paused && !audioElement.ended) {
    updateActiveLyric(audioElement.currentTime);
  }
}
requestAnimationFrame(runAnimationLoop);

function setPlayerTrackMetadata(title, artist, customCoverUrl) {
  const cover = customCoverUrl || makeCoverSvgDataUrl(title, artist);
  document.getElementById("spotify-art").src = cover;
  document.getElementById("spotify-title").textContent = title;
  document.getElementById("spotify-artist").textContent = artist;
  document.getElementById("spotify-meta").classList.add("show");

  const audioTitle = document.getElementById("audio-title");
  const audioArtist = document.getElementById("audio-artist");
  if (audioTitle) audioTitle.textContent = title;
  if (audioArtist) audioArtist.textContent = artist;
}

function mountAudioPlayer() {
  const defaultVol = Math.min(1, Math.max(0, Number(CONFIG.DEFAULT_VOLUME ?? 0.1)));

  const wrap = document.getElementById("spotify-embed-wrap");
  wrap.innerHTML = "";
  const card = document.createElement("div");
  card.className = "audio-player-card";
  card.innerHTML = `
    <div class="audio-player-top">
      <button id="audio-play-toggle" class="audio-play-toggle" type="button">▶ Play</button>
      <div class="audio-meta">
        <div class="audio-title" id="audio-title">${escapeHtml(CONFIG.AUDIO_TRACK_TITLE)}</div>
        <div class="audio-artist" id="audio-artist">${escapeHtml(CONFIG.AUDIO_TRACK_ARTIST)}</div>
      </div>
    </div>
    <div class="audio-progress" id="audio-progress"><div id="audio-progress-fill"></div></div>
    <div class="audio-time">
      <span id="audio-current-time">0:00</span>
      <span id="audio-duration">0:00</span>
    </div>
    <audio id="audio-element" preload="auto"></audio>
  `;
  wrap.appendChild(card);

  const audioNode = document.getElementById("audio-element");
  const playToggle = document.getElementById("audio-play-toggle");
  const progressBar = document.getElementById("audio-progress");
  const progressFill = document.getElementById("audio-progress-fill");
  const currentTimeEl = document.getElementById("audio-current-time");
  const durationEl = document.getElementById("audio-duration");
  const enterOverlay = document.getElementById("enter-overlay");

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

  audioNode.volume = defaultVol;
  audioNode.autoplay = !!CONFIG.AUTOPLAY;

  let localTrackFailed = false;
  let usingCustomLocalFile = false;
  let fallbackPreviewUrl = null;
  let usingFallbackPreview = false;
  let fetchedArtworkUrl = null;
  let autoplayHandled = false;
  let userPaused = false;
  let unlockListenersAttached = false;

  const removeUnlockListeners = () => {
    if (!unlockListenersAttached) return;
    unlockListenersAttached = false;
    document.removeEventListener("pointerdown", onFirstInteraction);
    document.removeEventListener("keydown", onFirstInteraction);
  };

  async function onFirstInteraction(e) {
    if (userPaused || autoplayHandled || !audioNode.paused) {
      hideEnterOverlay();
      removeUnlockListeners();
      return;
    }
    if (e && e.target && e.target.closest && e.target.closest("#audio-play-toggle")) {
      return;
    }
    hideEnterOverlay();
    removeUnlockListeners();
    try {
      audioNode.volume = defaultVol;
      await audioNode.play();
      autoplayHandled = true;
      playToggle.textContent = "⏸ Pause";
    } catch (err) {
      /* User can still start playback via Play button */
    }
  }

  async function attemptAutoplay() {
    if (!CONFIG.AUTOPLAY || autoplayHandled || userPaused) return;
    try {
      audioNode.volume = defaultVol;
      await audioNode.play();
      autoplayHandled = true;
      hideEnterOverlay();
      removeUnlockListeners();
      playToggle.textContent = "⏸ Pause";
    } catch (err) {
      showEnterOverlay();
      if (!unlockListenersAttached) {
        unlockListenersAttached = true;
        document.addEventListener("pointerdown", onFirstInteraction);
        document.addEventListener("keydown", onFirstInteraction);
      }
    }
  }

  const activatePreviewFallback = () => {
    if (!fallbackPreviewUrl || usingCustomLocalFile || usingFallbackPreview) return false;
    usingFallbackPreview = true;
    audioNode.src = fallbackPreviewUrl;
    audioNode.volume = defaultVol;
    audioNode.load();
    const artistEl = document.getElementById("audio-artist");
    if (artistEl) {
      artistEl.textContent = `${CONFIG.AUDIO_TRACK_ARTIST} · 30s Preview (Load MP3 for full)`;
    }
    attemptAutoplay();
    return true;
  };

  async function hydrateTrackMetadata(title, artist) {
    try {
      const term = encodeURIComponent(`${title} ${artist}`);
      const res = await fetch(`https://itunes.apple.com/search?term=${term}&entity=song&limit=1`);
      if (!res.ok) return;
      const json = await res.json();
      const track = json && json.results && json.results[0];
      if (!track) return;

      if (track.artworkUrl100) {
        fetchedArtworkUrl = track.artworkUrl100.replace("100x100bb", "300x300bb");
        if (!usingCustomLocalFile) {
          document.getElementById("spotify-art").src = fetchedArtworkUrl;
        }
      }

      fallbackPreviewUrl = track.previewUrl || null;
      if (localTrackFailed && !usingCustomLocalFile && fallbackPreviewUrl && audioNode.paused) {
        activatePreviewFallback();
      }
    } catch (e) {
      /* Keep fallback SVG cover and local audio controls */
    }
  }

  audioNode.src = encodeURI(CONFIG.AUDIO_TRACK_URL);
  audioNode.volume = defaultVol;
  audioNode.load();
  audioElement = audioNode;

  setPlayerTrackMetadata(CONFIG.AUDIO_TRACK_TITLE, CONFIG.AUDIO_TRACK_ARTIST);

  const syncProgressUI = () => {
    const pct = Number.isFinite(audioNode.duration) && audioNode.duration > 0
      ? (audioNode.currentTime / audioNode.duration) * 100
      : 0;
    progressFill.style.width = pct + "%";
    currentTimeEl.textContent = formatTime(audioNode.currentTime);
    updateActiveLyric(audioNode.currentTime);
  };

  audioNode.addEventListener("loadedmetadata", () => {
    audioNode.volume = defaultVol;
    durationEl.textContent = formatTime(audioNode.duration || 0);
  });
  audioNode.addEventListener("canplay", () => {
    if (!autoplayHandled && !userPaused && audioNode.paused) {
      attemptAutoplay();
    }
  });
  audioNode.addEventListener("timeupdate", syncProgressUI);
  audioNode.addEventListener("play", () => {
    autoplayHandled = true;
    hideEnterOverlay();
    removeUnlockListeners();
    playToggle.textContent = "⏸ Pause";
  });
  audioNode.addEventListener("pause", () => {
    playToggle.textContent = "▶ Play";
  });
  audioNode.addEventListener("ended", () => {
    playToggle.textContent = "▶ Play";
  });
  audioNode.addEventListener("error", () => {
    if (!usingCustomLocalFile && !usingFallbackPreview) {
      localTrackFailed = true;
      activatePreviewFallback();
    }
  });

  if (playerSyncTimer) clearInterval(playerSyncTimer);
  playerSyncTimer = setInterval(() => {
    if (!audioElement) return;
    const pct = Number.isFinite(audioElement.duration) && audioElement.duration > 0
      ? (audioElement.currentTime / audioElement.duration) * 100
      : 0;
    progressFill.style.width = pct + "%";
    currentTimeEl.textContent = formatTime(audioElement.currentTime);
  }, 250);

  progressBar.addEventListener("click", (e) => {
    if (!Number.isFinite(audioNode.duration) || audioNode.duration <= 0) return;
    const rect = progressBar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audioNode.currentTime = ratio * audioNode.duration;
    syncProgressUI();
  });

  playToggle.addEventListener("click", async () => {
    if (audioNode.paused) {
      userPaused = false;
      if (localTrackFailed && !usingCustomLocalFile && !usingFallbackPreview && fallbackPreviewUrl) {
        activatePreviewFallback();
      }
      try {
        audioNode.volume = defaultVol;
        await audioNode.play();
        playToggle.textContent = "⏸ Pause";
      } catch (e) {
        if (!usingCustomLocalFile && !usingFallbackPreview && fallbackPreviewUrl) {
          activatePreviewFallback();
          try {
            audioNode.volume = defaultVol;
            await audioNode.play();
            playToggle.textContent = "⏸ Pause";
            return;
          } catch (innerErr) {
            /* Fall through to hint message */
          }
        }
        playToggle.textContent = "▶ Play";
        const artistEl = document.getElementById("audio-artist");
        if (artistEl) {
          artistEl.textContent = "Drop sailor-song.mp3 in this folder or click Load MP3";
        }
      }
    } else {
      userPaused = true;
      audioNode.pause();
      playToggle.textContent = "▶ Play";
    }
  });

  attemptAutoplay();

  const fileInput = document.getElementById("audio-file-input");
  if (fileInput) {
    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (loadedObjectUrl) {
        URL.revokeObjectURL(loadedObjectUrl);
      }
      usingCustomLocalFile = true;
      usingFallbackPreview = false;
      localTrackFailed = false;
      loadedObjectUrl = URL.createObjectURL(file);

      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      const isSailorTrack = /sailor/i.test(cleanName);
      const customCover = isSailorTrack && fetchedArtworkUrl ? fetchedArtworkUrl : null;
      const displayTitle = isSailorTrack ? CONFIG.AUDIO_TRACK_TITLE : cleanName;
      const displayArtist = isSailorTrack ? CONFIG.AUDIO_TRACK_ARTIST : "Local audio file";

      setPlayerTrackMetadata(displayTitle, displayArtist, customCover);
      audioNode.src = loadedObjectUrl;
      audioNode.load();
      try {
        await audioNode.play();
      } catch (err) {
        playToggle.textContent = "▶ Play";
      }
    });
  }

  loadSyncedLyrics(CONFIG.AUDIO_TRACK_TITLE, CONFIG.AUDIO_TRACK_ARTIST);
  if (CONFIG.AUTO_FETCH_METADATA) {
    hydrateTrackMetadata(CONFIG.AUDIO_TRACK_TITLE, CONFIG.AUDIO_TRACK_ARTIST);
  }
}

mountAudioPlayer();
