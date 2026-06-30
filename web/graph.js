import { getShowColor } from "./themes.js";

export { getShowColor };

export function buildShowConnections(shows, overlappingActors) {
  const showNames = shows.map((show) => show.name);
  const edges = new Map();

  for (const actor of overlappingActors) {
    const actorShows = [
      ...new Set(actor.appearances.map((appearance) => appearance.showName)),
    ].filter((name) => showNames.includes(name));

    for (let i = 0; i < actorShows.length; i += 1) {
      for (let j = i + 1; j < actorShows.length; j += 1) {
        const key = [actorShows[i], actorShows[j]].sort().join("||");
        if (!edges.has(key)) {
          edges.set(key, { showA: actorShows[i], showB: actorShows[j], actors: [] });
        }
        const edge = edges.get(key);
        if (!edge.actors.some((item) => item.id === actor.id)) {
          edge.actors.push(actor);
        }
      }
    }
  }

  return [...edges.values()].sort(
    (a, b) => b.actors.length - a.actors.length,
  );
}

export function buildShowActorMap(overlappingActors) {
  const map = new Map();

  for (const actor of overlappingActors) {
    for (const appearance of actor.appearances) {
      if (!map.has(appearance.showName)) {
        map.set(appearance.showName, []);
      }
      const list = map.get(appearance.showName);
      if (!list.some((item) => item.id === actor.id)) {
        list.push(actor);
      }
    }
  }

  for (const actors of map.values()) {
    actors.sort((a, b) => b.showCount - a.showCount || a.name.localeCompare(b.name));
  }

  return map;
}

function edgeKey(showA, showB) {
  return [showA, showB].sort().join("||");
}

function polarPosition(index, total, radius, cx, cy) {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

function curveControlPoint(from, to, bend = 0.15) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return {
    cx: mx - dy * bend,
    cy: my + dx * bend,
  };
}

function curvePath(from, to, bend = 0.15) {
  const { cx, cy } = curveControlPoint(from, to, bend);
  return `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;
}

function quadraticPoint(from, to, bend, t) {
  const { cx, cy } = curveControlPoint(from, to, bend);
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * cx + t * t * to.x,
    y: u * u * from.y + 2 * u * t * cy + t * t * to.y,
  };
}

function quadraticTangent(from, to, bend, t) {
  const { cx, cy } = curveControlPoint(from, to, bend);
  return {
    x: 2 * (1 - t) * (cx - from.x) + 2 * t * (to.x - cx),
    y: 2 * (1 - t) * (cy - from.y) + 2 * t * (to.y - cy),
  };
}

function edgeLabelPosition(from, to, side = 1) {
  const point = quadraticPoint(from, to, 0.15, 0.55);
  const tangent = quadraticTangent(from, to, 0.15, 0.55);
  const length = Math.hypot(tangent.x, tangent.y) || 1;
  const offset = 14 * side;
  return {
    x: point.x + (-tangent.y / length) * offset,
    y: point.y + (tangent.x / length) * offset,
  };
}

function edgeLabelSide(showA, showB) {
  return showA.localeCompare(showB) <= 0 ? 1 : -1;
}

function createEdgeLabel(connection, count, x, y, svg, onSelectEdge) {
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("class", "edge-label-group");
  group.dataset.showA = connection.showA;
  group.dataset.showB = connection.showB;
  group.style.cursor = "pointer";

  const bg = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  bg.setAttribute("cx", String(x));
  bg.setAttribute("cy", String(y));
  bg.setAttribute("r", "13");
  bg.setAttribute("class", "edge-label-bg");

  const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
  label.setAttribute("x", String(x));
  label.setAttribute("y", String(y));
  label.setAttribute("class", "edge-label");
  label.textContent = String(count);

  group.addEventListener("click", (event) => {
    event.stopPropagation();
    onSelectEdge(connection);
  });
  group.addEventListener("mouseenter", () => highlightEdge(svg, connection));
  group.addEventListener("mouseleave", () => clearHighlight(svg));

  group.append(bg, label);
  return group;
}

export function renderGraph(svg, { shows, connections, onSelectShow, onSelectEdge }) {
  const cx = 400;
  const cy = 300;
  const layoutRadius = 210;
  const positions = new Map();

  shows.forEach((show, index) => {
    positions.set(show.name, polarPosition(index, shows.length, layoutRadius, cx, cy));
  });

  svg.innerHTML = "";
  svg.setAttribute("viewBox", "0 0 800 600");

  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  svg.appendChild(defs);

  const edgeGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
  edgeGroup.setAttribute("class", "edges");
  const labelGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
  labelGroup.setAttribute("class", "edge-labels");

  const maxCount = Math.max(...connections.map((edge) => edge.actors.length), 1);

  for (const connection of connections) {
    const from = positions.get(connection.showA);
    const to = positions.get(connection.showB);
    if (!from || !to) continue;

    const width = 2 + (connection.actors.length / maxCount) * 10;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", curvePath(from, to));
    path.setAttribute("class", "edge");
    path.dataset.showA = connection.showA;
    path.dataset.showB = connection.showB;
    path.style.strokeWidth = String(width);
    path.style.stroke = mixColors(
      getShowColor(connection.showA),
      getShowColor(connection.showB),
    );

    path.addEventListener("click", () => onSelectEdge(connection));
    path.addEventListener("mouseenter", () => highlightEdge(svg, connection));
    path.addEventListener("mouseleave", () => clearHighlight(svg));

    edgeGroup.appendChild(path);

    const labelPos = edgeLabelPosition(
      from,
      to,
      edgeLabelSide(connection.showA, connection.showB),
    );
    labelGroup.appendChild(
      createEdgeLabel(
        connection,
        connection.actors.length,
        labelPos.x,
        labelPos.y,
        svg,
        onSelectEdge,
      ),
    );
  }

  svg.appendChild(edgeGroup);

  const nodeGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
  nodeGroup.setAttribute("class", "nodes");

  for (const show of shows) {
    const pos = positions.get(show.name);
    const color = getShowColor(show.name);
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "node");
    group.dataset.show = show.name;
    group.style.cursor = "pointer";

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", String(pos.x));
    circle.setAttribute("cy", String(pos.y));
    circle.setAttribute("r", String(NODE_RADIUS));
    circle.setAttribute("fill", color);
    circle.setAttribute("class", "node-circle");

    const label = createNodeLabel(show.name, pos.x, pos.y, NODE_RADIUS);

    group.append(circle, label);
    group.addEventListener("click", () => onSelectShow(show.name));
    group.addEventListener("mouseenter", () => highlightShow(svg, show.name));
    group.addEventListener("mouseleave", () => clearHighlight(svg));

    nodeGroup.appendChild(group);
  }

  svg.appendChild(nodeGroup);
  svg.appendChild(labelGroup);
}

const NODE_RADIUS = 52;
const NODE_LABEL_PADDING = 10;

const SHOW_DISPLAY_NAMES = {
  "Brooklyn Nine-Nine": "Brooklyn\nNine-Nine",
  "New Girl": "New Girl",
  "The Office": "The Office",
  "Parks and Recreation": "Parks and\nRec",
  "Modern Family": "Modern\nFamily",
  "It's Always Sunny in Philadelphia": "It's Always\nSunny",
};

function getDisplayName(showName) {
  return SHOW_DISPLAY_NAMES[showName] ?? showName;
}

function labelSizeClass(showName) {
  const label = getDisplayName(showName);
  if (label.length > 18) {
    return "node-label-text--sm";
  }
  if (label.length > 12) {
    return "node-label-text--md";
  }
  return "node-label-text--lg";
}

function createNodeLabel(showName, x, y, radius) {
  const innerSize = (radius - NODE_LABEL_PADDING) * 2;
  const offset = radius - NODE_LABEL_PADDING;

  const foreignObject = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "foreignObject",
  );
  foreignObject.setAttribute("x", String(x - offset));
  foreignObject.setAttribute("y", String(y - offset));
  foreignObject.setAttribute("width", String(innerSize));
  foreignObject.setAttribute("height", String(innerSize));
  foreignObject.setAttribute("class", "node-label-wrap");

  const label = document.createElement("div");
  label.className = `node-label-text ${labelSizeClass(showName)}`;
  label.style.whiteSpace = "pre-line";
  label.textContent = getDisplayName(showName);

  foreignObject.appendChild(label);
  return foreignObject;
}

function highlightShow(svg, showName) {
  clearHighlight(svg);
  for (const edge of svg.querySelectorAll(".edge")) {
    if (edge.dataset.showA === showName || edge.dataset.showB === showName) {
      edge.classList.add("highlight");
    } else {
      edge.classList.add("dim");
    }
  }
  for (const node of svg.querySelectorAll(".node")) {
    node.classList.toggle("dim", node.dataset.show !== showName);
    node.classList.toggle("highlight", node.dataset.show === showName);
  }
}

function highlightEdge(svg, connection) {
  clearHighlight(svg);
  const key = edgeKey(connection.showA, connection.showB);
  for (const edge of svg.querySelectorAll(".edge")) {
    const edgeMatch = edgeKey(edge.dataset.showA, edge.dataset.showB) === key;
    edge.classList.toggle("highlight", edgeMatch);
    edge.classList.toggle("dim", !edgeMatch);
  }
  for (const label of svg.querySelectorAll(".edge-label-group")) {
    const labelMatch =
      edgeKey(label.dataset.showA, label.dataset.showB) === key;
    label.classList.toggle("highlight", labelMatch);
    label.classList.toggle("dim", !labelMatch);
  }
  for (const node of svg.querySelectorAll(".node")) {
    const connected =
      node.dataset.show === connection.showA ||
      node.dataset.show === connection.showB;
    node.classList.toggle("highlight", connected);
    node.classList.toggle("dim", !connected);
  }
}

function clearHighlight(svg) {
  svg.querySelectorAll(".highlight, .dim").forEach((el) => {
    el.classList.remove("highlight", "dim");
  });
}

function mixColors(a, b) {
  return `color-mix(in srgb, ${a} 50%, ${b})`;
}

export { edgeKey };
