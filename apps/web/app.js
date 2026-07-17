/* The Blue Canary - community map of Las Palmas de Gran Canaria */
(function () {
  "use strict";

  const CONFIG = window.TBC_CONFIG || {};

  const CATEGORIES = {
    coliving: { label: "Coliving", icon: "Home", color: "#7c3aed", on: true },
    hostel: { label: "Hostels", icon: "Bed", color: "#2563eb", on: true },
    outdoor_gym: { label: "Outdoor gyms", icon: "Gym", color: "#16a34a", on: true },
    surf_school: { label: "Surf schools", icon: "Surf", color: "#0284c7", on: true },
    surf_spot: { label: "Surf spots", icon: "Wave", color: "#0891b2", on: true },
    beach: { label: "Beaches", icon: "Beach", color: "#ca8a04", on: true },
    coworking: { label: "Coworking", icon: "Desk", color: "#64748b", on: true },
    club: { label: "Clubs", icon: "Music", color: "#db2777", on: true },
    bar: { label: "Bars", icon: "Bar", color: "#ea580c", on: false },
    pub: { label: "Pubs", icon: "Pub", color: "#b45309", on: false },
    food: { label: "Food", icon: "Food", color: "#dc2626", on: true },
    viewpoint: { label: "Viewpoints", icon: "View", color: "#9333ea", on: true },
    other: { label: "Other", icon: "Pin", color: "#475569", on: true },
  };

  const DATA_BASE = location.pathname.includes("/apps/web")
    ? "../../data/places/"
    : "data/places/";
  const EVENTS_URL = location.pathname.includes("/apps/web")
    ? "../../data/events/events.json"
    : "data/events/events.json";

  const params = new URLSearchParams(location.search);
  const source = params.get("src") || "direct";
  try {
    if (params.get("src")) localStorage.setItem("tbc_src", params.get("src"));
  } catch (_) {}

  const markersByCategory = {};
  const featuresById = {};
  let placeCount = 0;
  let deferredInstallPrompt = null;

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

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function buildActionUrl(configUrl, fallbackText) {
    if (configUrl) return configUrl;
    if (!CONFIG.whatsappInviteUrl) return "";
    const encoded = encodeURIComponent(fallbackText);
    return CONFIG.whatsappInviteUrl.includes("?")
      ? `${CONFIG.whatsappInviteUrl}&text=${encoded}`
      : CONFIG.whatsappInviteUrl;
  }

  function wireLink(id, url, labelWhenMissing) {
    const a = $(id);
    if (!a) return;
    if (url) {
      a.href = url;
      a.classList.remove("disabled");
      if (a.dataset.originalText) a.textContent = a.dataset.originalText;
    } else {
      a.dataset.originalText = a.dataset.originalText || a.textContent;
      a.classList.add("disabled");
      a.textContent = labelWhenMissing;
      a.removeAttribute("href");
    }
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
    links.push(`<a href="${escapeHtml(shareUrl)}" data-share="${escapeHtml(shareUrl)}">Copy link</a>`);

    return `<div class="popup">
      <h3><span>${escapeHtml(cat.icon)}</span> ${escapeHtml(props.name)}</h3>
      <div class="cat">${escapeHtml(cat.label)}${props.neighborhood ? " - " + escapeHtml(props.neighborhood) : ""}</div>
      ${props.description ? `<div class="desc">${escapeHtml(props.description)}</div>` : ""}
      ${props.address ? `<div class="addr">${escapeHtml(props.address)}</div>` : ""}
      <div class="links">${links.join("")}</div>
      ${props.verified ? "" : `<span class="unverified">unverified</span>`}
    </div>`;
  }

  function addFeature(feature) {
    const props = feature.properties || {};
    const coords = feature.geometry && feature.geometry.coordinates;
    if (!coords || !props.name) return;
    const category = CATEGORIES[props.category] ? props.category : "other";
    const cat = CATEGORIES[category];

    const el = document.createElement("button");
    el.className = "tbc-marker";
    el.type = "button";
    el.style.setProperty("--marker-color", cat.color);
    el.innerHTML = `<span>${escapeHtml(cat.icon)}</span>`;
    el.title = props.name;
    el.setAttribute("aria-label", props.name);

    const popup = new maplibregl.Popup({ offset: 20 }).setHTML(popupHtml(props, coords));
    const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
      .setLngLat(coords)
      .setPopup(popup);

    (markersByCategory[category] = markersByCategory[category] || []).push(marker);
    if (props.id) featuresById[props.id] = { marker, coords, category };
    if (cat.on) marker.addTo(map);
    placeCount += 1;
  }

  function renderChips() {
    const nav = $("filters");
    nav.innerHTML = "";
    for (const [key, cat] of Object.entries(CATEGORIES)) {
      const markers = markersByCategory[key];
      if (!markers || !markers.length) continue;
      const chip = document.createElement("button");
      chip.className = "chip" + (cat.on ? " on" : "");
      chip.type = "button";
      chip.style.setProperty("--chip-color", cat.color);
      chip.innerHTML = `<span class="dot"></span><span>${escapeHtml(cat.label)}</span><span class="count">${markers.length}</span>`;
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
    const index = await fetch(DATA_BASE + "index.json").then((r) => {
      if (!r.ok) throw new Error(`places index ${r.status}`);
      return r.json();
    });
    const collections = await Promise.all(
      index.map((file) =>
        fetch(DATA_BASE + file)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    );
    for (const fc of collections) {
      if (fc && fc.features) fc.features.forEach(addFeature);
    }
    $("place-count").textContent = String(placeCount);
    renderChips();
    openDeepLink();
  }

  function renderEvents(events) {
    const list = $("events-list");
    const visibleEvents = events.filter((event) => event.status !== "hidden").slice(0, 4);
    $("event-count").textContent = String(visibleEvents.length);
    if (!visibleEvents.length) {
      list.innerHTML = `<p class="empty">No public events yet.</p>`;
      return;
    }
    list.innerHTML = visibleEvents.map((event) => {
      const rsvp = event.rsvpUrl || CONFIG.whatsappInviteUrl || "";
      return `<article class="event-card">
        <time datetime="${escapeHtml(event.date)}">${escapeHtml(event.dateLabel || event.date)}</time>
        <h3>${escapeHtml(event.title)}</h3>
        <p>${escapeHtml(event.location || "Las Palmas")}</p>
        ${rsvp ? `<a href="${escapeHtml(rsvp)}" target="_blank" rel="noopener">RSVP</a>` : `<span>RSVP soon</span>`}
      </article>`;
    }).join("");
  }

  async function loadEvents() {
    try {
      const events = await fetch(EVENTS_URL).then((r) => (r.ok ? r.json() : []));
      renderEvents(Array.isArray(events) ? events : []);
    } catch (_) {
      renderEvents([]);
    }
  }

  function setupJoinModal() {
    const modal = $("join-modal");
    $("join-btn").addEventListener("click", () => modal.showModal());

    wireLink("whatsapp-link", CONFIG.whatsappInviteUrl, "WhatsApp coming soon");
    wireLink("instagram-link", CONFIG.instagramUrl, "Instagram coming soon");
    wireLink("github-link", CONFIG.githubUrl, "GitHub");
    wireLink("panel-whatsapp-link", CONFIG.whatsappInviteUrl, "WhatsApp soon");
    wireLink("panel-instagram-link", CONFIG.instagramUrl, "Instagram soon");

    const eventUrl = buildActionUrl(CONFIG.proposeEventUrl, "I want to propose an event for The Blue Canary.");
    const placeUrl = buildActionUrl(CONFIG.submitPlaceUrl, "I want to submit a place for The Blue Canary map.");
    wireLink("propose-event-link", eventUrl, "Coming soon");
    wireLink("submit-place-link", placeUrl, "Coming soon");

    const savedSource = (() => {
      try { return localStorage.getItem("tbc_src"); } catch (_) { return null; }
    })();
    $("source-label").textContent = source.length > 12 ? `${source.slice(0, 12)}...` : source;
    if (savedSource) {
      $("join-note").textContent = `Source: ${savedSource}`;
    }
  }

  function setupInstall() {
    const btn = $("install-btn");
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      btn.hidden = false;
    });
    btn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      btn.hidden = true;
    });
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLAnchorElement) || !target.dataset.share) return;
    event.preventDefault();
    navigator.clipboard?.writeText(target.dataset.share).catch(() => {});
  });

  setupJoinModal();
  setupInstall();
  Promise.all([loadData(), loadEvents()]).catch((err) => {
    console.error("Failed to load app data:", err);
    $("filters").textContent = "Could not load places data.";
  });
})();
