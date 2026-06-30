/** Brand colors + full UI palettes per show */
export const SHOW_COLORS = {
  "Brooklyn Nine-Nine": "#f0b429",
  "New Girl": "#e8784a",
  "The Office": "#5b8fd4",
  "Parks and Recreation": "#5cb85c",
  "Modern Family": "#b07cff",
  "It's Always Sunny in Philadelphia": "#8fd14a",
};

export const SHOW_THEME_SLUGS = {
  "Brooklyn Nine-Nine": "brooklyn-nine-nine",
  "New Girl": "new-girl",
  "The Office": "the-office",
  "Parks and Recreation": "parks-and-rec",
  "Modern Family": "modern-family",
  "It's Always Sunny in Philadelphia": "always-sunny",
};

/**
 * Free Google Font stand-ins for each show's title-sequence typography.
 * Originals: Univers, Chalet Comprimé, American Typewriter, Champion Gothic, Helvetica Neue/Didot.
 */
export const SHOW_FONTS = {
  "Brooklyn Nine-Nine": {
    display: '"Barlow Condensed", "Arial Narrow", sans-serif',
    body: '"Barlow Condensed", "Arial Narrow", sans-serif',
    note: "Univers Extra Black Extended Oblique",
  },
  "New Girl": {
    display: '"Josefin Sans", "Helvetica Neue", sans-serif',
    body: '"Josefin Sans", "Helvetica Neue", sans-serif',
    note: "Chalet Comprimé Cologne",
  },
  "The Office": {
    display: '"Special Elite", "Courier New", monospace',
    body: '"Special Elite", "Courier New", monospace',
    note: "ITC American Typewriter",
  },
  "Parks and Recreation": {
    display: '"Anton", "Impact", sans-serif',
    body: '"Anton", "Impact", sans-serif',
    note: "Champion Gothic Heavyweight",
  },
  "Modern Family": {
    display: '"Cormorant Garamond", "Didot", Georgia, serif',
    body: '"Raleway", "Helvetica Neue", sans-serif',
    note: "Helvetica Neue Thin + Didot Roman",
  },
  "It's Always Sunny in Philadelphia": {
    display: '"Bebas Neue", "Impact", sans-serif',
    body: '"Bebas Neue", "Impact", sans-serif',
    note: "Bold condensed poster sans",
  },
};

const DEFAULT_FONTS = {
  display: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
};

let activeThemeLabel = "Multiverse";

export function getShowColor(name) {
  return SHOW_COLORS[name] ?? "#7c9cff";
}

export function getShowThemeSlug(name) {
  return SHOW_THEME_SLUGS[name] ?? "multiverse";
}

export function getShowFonts(name) {
  return SHOW_FONTS[name] ?? DEFAULT_FONTS;
}

export function getActiveThemeLabel() {
  return activeThemeLabel;
}

function applyFontTheme(display, body) {
  document.body.style.setProperty("--font-display", display);
  document.body.style.setProperty("--font-body", body);
}

function clearFontTheme() {
  document.body.style.removeProperty("--font-display");
  document.body.style.removeProperty("--font-body");
}

export function applyShowTheme(showName) {
  const slug = getShowThemeSlug(showName);
  const fonts = getShowFonts(showName);

  document.body.dataset.showTheme = slug;
  document.body.dataset.themeMode = "show";
  document.body.style.removeProperty("--accent");
  document.body.style.removeProperty("--accent-soft");
  document.body.style.removeProperty("--header-glow");

  applyFontTheme(fonts.display, fonts.body);

  activeThemeLabel = showName;
  updateThemeBadge(showName, getShowColor(showName));
}

export function applyConnectionTheme(showA, showB) {
  const colorA = getShowColor(showA);
  const colorB = getShowColor(showB);
  const fontsA = getShowFonts(showA);
  const fontsB = getShowFonts(showB);

  document.body.dataset.showTheme = "connection";
  document.body.dataset.themeMode = "connection";
  document.body.style.setProperty(
    "--accent",
    `color-mix(in srgb, ${colorA} 50%, ${colorB})`,
  );
  document.body.style.setProperty(
    "--accent-soft",
    `color-mix(in srgb, ${colorA} 22%, ${colorB})`,
  );
  document.body.style.setProperty(
    "--header-glow",
    `color-mix(in srgb, ${colorA} 35%, ${colorB})`,
  );

  applyFontTheme(
    `${fontsA.display}, ${fontsB.display}`,
    `${fontsA.body}, ${fontsB.body}`,
  );

  activeThemeLabel = `${showA} ↔ ${showB}`;
  updateThemeBadge(`${showA} ↔ ${showB}`, colorA);
}

export function resetTheme() {
  document.body.dataset.showTheme = "multiverse";
  document.body.dataset.themeMode = "default";
  document.body.style.removeProperty("--accent");
  document.body.style.removeProperty("--accent-soft");
  document.body.style.removeProperty("--header-glow");
  clearFontTheme();
  activeThemeLabel = "Multiverse";
  updateThemeBadge(null, null);
}

function updateThemeBadge(label, color) {
  const badge = document.getElementById("theme-badge");
  if (!badge) {
    return;
  }

  if (!label) {
    badge.hidden = true;
    badge.textContent = "";
    badge.style.removeProperty("--badge-color");
    return;
  }

  badge.hidden = false;
  badge.textContent = label;
  badge.style.setProperty("--badge-color", color ?? "#7c9cff");
}
