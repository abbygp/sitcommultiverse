import {
  buildShowActorMap,
  buildShowConnections,
  getShowColor,
  renderGraph,
} from "./graph.js";
import {
  applyConnectionTheme,
  applyShowTheme,
  resetTheme,
} from "./themes.js";

const statsEl = document.getElementById("stats");
const statusEl = document.getElementById("status");
const appEl = document.getElementById("app");
const actorsEl = document.getElementById("actors");
const graphEl = document.getElementById("graph");
const detailPanelEl = document.getElementById("detail-panel");
const mapViewEl = document.getElementById("map-view");
const actorsViewEl = document.getElementById("actors-view");

let dataset = null;

function rolesByShow(actor) {
  const roles = new Map();
  for (const appearance of actor.appearances) {
    if (!roles.has(appearance.showName)) {
      roles.set(appearance.showName, appearance.characterName);
    }
  }
  return roles;
}

function renderStats(data) {
  const { stats, shows } = data;
  statsEl.innerHTML = [
    { label: "Shows", value: shows.length },
    { label: "Connections", value: buildShowConnections(shows, data.overlappingActors).length },
    { label: "Bridging actors", value: stats.overlappingActors },
  ]
    .map(
      (item) =>
        `<div class="stat"><strong>${item.value}</strong><span>${item.label}</span></div>`,
    )
    .join("");
  statsEl.hidden = false;
}

function renderRoleTags(actor) {
  const roles = rolesByShow(actor);

  return [...roles.entries()]
    .map(
      ([showName, characterName]) => `
        <button
          type="button"
          class="role-show"
          style="--chip-color:${getShowColor(showName)}"
          data-character="${escapeHtml(characterName)}"
          aria-expanded="false"
          aria-label="${escapeHtml(showName)} — click to reveal character"
        >${escapeHtml(showName)}</button>
      `,
    )
    .join("");
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderActorCard(actor, compact = false) {
  const avatar = actor.profileImageUrl
    ? `<img src="${actor.profileImageUrl}" alt="" loading="lazy" />`
    : `<div class="avatar-placeholder" aria-hidden="true">?</div>`;

  const roleCount = rolesByShow(actor).size;

  return `
    <article class="actor-card ${compact ? "compact" : ""}">
      ${avatar}
      <div>
        <h2 class="actor-name">${escapeHtml(actor.name)}</h2>
        <p class="show-count">${roleCount} show${roleCount === 1 ? "" : "s"}</p>
        <div class="role-picker">
          <div class="role-tags">${renderRoleTags(actor)}</div>
          <p class="role-reveal" hidden></p>
        </div>
      </div>
    </article>
  `;
}

function renderActors(actors) {
  actorsEl.innerHTML = actors.map((actor) => renderActorCard(actor)).join("");
}

function handleRoleTagClick(event) {
  const button = event.target.closest(".role-show");
  if (!button) {
    return;
  }

  const card = button.closest(".actor-card");
  const reveal = card?.querySelector(".role-reveal");
  if (!reveal) {
    return;
  }

  const isActive = button.classList.contains("active");
  const showName = button.textContent.trim();
  const characterName = button.dataset.character ?? "";

  card.querySelectorAll(".role-show").forEach((tag) => {
    tag.classList.remove("active");
    tag.setAttribute("aria-expanded", "false");
  });

  if (isActive) {
    reveal.hidden = true;
    reveal.textContent = "";
    resetTheme();
    return;
  }

  button.classList.add("active");
  button.setAttribute("aria-expanded", "true");
  reveal.hidden = false;
  reveal.innerHTML = `<span class="role-reveal-show">${escapeHtml(showName)}</span> as <strong>${escapeHtml(characterName)}</strong>`;
  applyShowTheme(showName);
}

function renderDetailActors(title, subtitle, actors) {
  detailPanelEl.innerHTML = `
    <div class="detail-header">
      <h2>${title}</h2>
      <p>${subtitle}</p>
    </div>
    <div class="detail-actors">
      ${actors.map((actor) => renderActorCard(actor, true)).join("")}
    </div>
  `;
}

function renderMap(data) {
  const connections = buildShowConnections(data.shows, data.overlappingActors);
  const showActorMap = buildShowActorMap(data.overlappingActors);

  renderGraph(graphEl, {
    shows: data.shows,
    connections,
    onSelectShow: (showName) => {
      applyShowTheme(showName);
      const linkedShows = connections
        .filter((edge) => edge.showA === showName || edge.showB === showName)
        .map((edge) => (edge.showA === showName ? edge.showB : edge.showA));
      const actors = showActorMap.get(showName) ?? [];
      renderDetailActors(
        showName,
        `Connected to ${linkedShows.length} other show${linkedShows.length === 1 ? "" : "s"} via ${actors.length} actor${actors.length === 1 ? "" : "s"}`,
        actors,
      );
    },
    onSelectEdge: (connection) => {
      applyConnectionTheme(connection.showA, connection.showB);
      renderDetailActors(
        `${connection.showA} ↔ ${connection.showB}`,
        `${connection.actors.length} shared actor${connection.actors.length === 1 ? "" : "s"}`,
        connection.actors,
      );
    },
  });

  if (connections.length > 0) {
    applyConnectionTheme(connections[0].showA, connections[0].showB);
    renderDetailActors(
      "Strongest link",
      `${connections[0].showA} ↔ ${connections[0].showB}`,
      connections[0].actors,
    );
  }
}

function setView(view) {
  const isMap = view === "map";
  mapViewEl.hidden = !isMap;
  actorsViewEl.hidden = isMap;
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === view);
  });
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => setView(tab.dataset.view));
});

appEl.addEventListener("click", handleRoleTagClick);

async function load() {
  try {
    const response = await fetch("/api/overlapping-actors");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Failed to load data");
    }

    dataset = data;
    renderStats(data);
    renderMap(data);
    renderActors(data.overlappingActors ?? []);

    statusEl.hidden = true;
    appEl.hidden = false;
  } catch (error) {
    statusEl.className = "status error";
    statusEl.textContent =
      error instanceof Error ? error.message : "Failed to load data";
  }
}

load();
