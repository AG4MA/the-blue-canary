/* The Blue Canary — community map of Las Palmas de Gran Canaria */
(function () {
  "use strict";

  const CONFIG = window.TBC_CONFIG;

  const CATEGORIES = {
    coliving:    { label: "Coliving",     emoji: "🏠", color: "#8b5cf6", on: true },
    hostel:      { label: "Hostels",      emoji: "🛏️", color: "#3b82f6", on: true },
    outdoor_gym: { label: "Outdoor gyms", emoji: "🏋️", color: "#22c55e", on: true },
    surf_school: { label: "Surf schools", emoji: "🏄", color: "#0ea5e9", on: true },
    surf_spot:   { label: "Surf spots",   emoji: "🌊", color: "#06b6d4", on: true },
    beach:       { label: "Beaches",      emoji: "🏖️", color: "#eab308", on: true },
    coworking:   { label: "Coworking",    emoji: "💻", color: "#94a3b8", on: true },
    club:        { label: "Clubs",        emoji: "🎶", color: "#ec4899", on: true },
    bar:         { label: "Bars",         emoji: "🍹", color: "#f59e0b", on: false },
    pub:         { label: "Pubs",         emoji: "🍺", color: "#d97706", on: false },
    food:        { label: "Food",         emoji: "🍽️", color: "#ef4444", on: true },
    viewpoint:   { label: "Viewpoints",   emoji: "🌅", color: "#a78bfa", on: true },
    other:       { label: "Other",        emoji: "📍", color: "#6b7280", on: true },
  };

  // repo root vs published site: data sits in ../../data/places during local dev
  const DATA_BASE = location.pathname.includes("/apps/web")
    ? "../../data/places/"
    : "data/places/";

  const params = new URLSearchParams(location.search);
  if (params.get("src")) {
    try { localStorage.setItem("tbc_src", params.get("src")); } catch (_) {}
  }

  const markersByCategory = {}; // category -> [maplibregl.Marker]
  const featuresById = {};

  const map = new maplibregl.Map({
    container: "map",
    style: CONFIG.mapStyle,
    center: CONFIG.center,
    zoom: CONFIG.zoom,
    attributionControl: { compact: true },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(
    new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
    }),
    "top-right"
  );

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function popupHtml(props, coords) {
    const cat = CATEGORIES[props.category] || CATEGORIES.other;
    const links = [];
    if (props.links) {
      if (props.links.website) links.push(`<a href="${escapeHtml(props.links.website)}" target="_blank" rel="noopener">Website</a>`);
      if (props.links.instagram) links.push(`<a href="${escapeHtml(props.links.instagram)}" target="_blank" rel="noopener">Instagram</a>`);
    }
    links.push(
      `<a href="https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}" target="_blank" rel="noopener">Directions</a>`
    );
    const shareUrl = `${location.origin}${location.pathname}?place=${encodeURIComponent(props.id)}`;
    links.push(`<a href="${escapeHtml(shareUrl)}" onclick="navigator.clipboard&&navigator.clipboard.writeText(this.href);return false;" title="Copy link">Copy link</a>`);

    return `<div class="popup">
      <h3>${cat.emoji} ${escapeHtml(props.name)}</h3>
      <div class="cat">${cat.label}${props.neighborhood ? " · " + escapeHtml(props.neighborhood) : ""}</div>
      ${props.description ? `<div class="desc">${escapeHtml(props.description)}</div>` : ""}
      ${props.address ? `<div class="addr">📍 ${escapeHtml(props.address)}</div>` : ""}
      <div class="links">${links.join("")}</div>
      ${props.verified ? "" : `<span class="unverified">unverified — help us check it</span>`}
    </div>`;
  }

  function addFeature(feature) {
    const props = feature.properties || {};
    const coords = feature.geometry && feature.geometry.coordinates;
    if (!coords || !props.name) return;
    const category = CATEGORIES[props.category] ? props.category : "other";
    const cat = CATEGORIES[category];

    const el = document.createElement("div");
    el.className = "tbc-marker";
    el.style.setProperty("--marker-color", cat.color);
    el.innerHTML = `<span>${cat.emoji}</span>`;
    el.title = props.name;

    const popup = new maplibregl.Popup({ offset: 20 }).setHTML(popupHtml(props, coords));
    const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
      .setLngLat(coords)
      .setPopup(popup);

    (markersByCategory[category] = markersByCategory[category] || []).push(marker);
    if (props.id) featuresById[props.id] = { marker, coords, category };
    if (cat.on) marker.addTo(map);
  }

  function renderChips() {
    const nav = document.getElementById("filters");
    nav.innerHTML = "";
    for (const [key, cat] of Object.entries(CATEGORIES)) {
      const markers = markersByCategory[key];
      if (!markers || !markers.length) continue;
      const chip = document.createElement("button");
      chip.className = "chip" + (cat.on ? " on" : "");
      chip.style.setProperty("--chip-color", cat.color);
      chip.innerHTML = `<span class="dot"></span>${cat.emoji} ${cat.label} <span class="count">${markers.length}</span>`;
      chip.addEventListener("click", () => {
        cat.on = !cat.on;
        chip.classList.toggle("on", cat.on);
        markers.forEach((m) => (cat.on ? m.addTo(map) : m.remove()));
      });
      nav.appendChild(chip);
    }
  }

  function openDeepLink() {
    const placeId = params.get("place");
    if (!placeId || !featuresById[placeId]) return;
    const { marker, coords, category } = featuresById[placeId];
    if (!CATEGORIES[category].on) {
      CATEGORIES[category].on = true;
      (markersByCategory[category] || []).forEach((m) => m.addTo(map));
      renderChips();
    }
    map.flyTo({ center: coords, zoom: 16 });
    marker.togglePopup();
  }

  async function loadData() {
    const index = await fetch(DATA_BASE + "index.json").then((r) => r.json());
    const collections = await Promise.all(
      index.map((file) =>
        fetch(DATA_BASE + file)
          .then((r) => r.json())
          .catch(() => null)
      )
    );
    for (const fc of collections) {
      if (fc && fc.features) fc.features.forEach(addFeature);
    }
    renderChips();
    openDeepLink();
  }

  // --- join modal ---
  const modal = document.getElementById("join-modal");
  document.getElementById("join-btn").addEventListener("click", () => modal.showModal());
  document.getElementById("join-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });

  function wireLink(id, url, comingSoonLabel) {
    const a = document.getElementById(id);
    if (url) {
      a.href = url;
    } else {
      a.classList.add("disabled");
      a.textContent = comingSoonLabel;
      a.removeAttribute("href");
    }
  }
  wireLink("whatsapp-link", CONFIG.whatsappInviteUrl, "💬 WhatsApp — coming soon");
  wireLink("instagram-link", CONFIG.instagramUrl, "📸 Instagram — coming soon");
  wireLink("github-link", CONFIG.githubUrl, "🛠️ GitHub");

  const src = (() => { try { return localStorage.getItem("tbc_src"); } catch (_) { return null; } })();
  if (src) {
    document.getElementById("join-note").textContent = `You found us via “${src}” — nice! 🐦`;
  }

  loadData().catch((err) => {
    console.error("Failed to load places:", err);
    document.getElementById("filters").textContent = "⚠️ Could not load places data.";
  });
})();
