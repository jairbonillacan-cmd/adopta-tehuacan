/* ==========================================================================
   devand-ui · icons.js
   Iconos vectoriales SVG nítidos (sin dependencia de fuentes CDN, CLS = 0)
   Soporta transición de relleno en .sb-fill cuando está activo (.filled)
   ========================================================================== */

const ICONS = {
  deployed_code: `<path class="sb-fill" d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>`,
  palette: `<path class="sb-fill" d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.3-.3-.4-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.1-4-7.3-9-7.3z"/><circle cx="7.5" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="16.5" cy="11.5" r="1" fill="currentColor" stroke="none"/>`,
  smart_button: `<rect class="sb-fill" x="3" y="7" width="18" height="10" rx="4"/><path d="M8 12h4M15.5 10.5v3M14 12h3"/>`,
  widgets: `<rect class="sb-fill" x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect class="sb-fill" x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect class="sb-fill" x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path class="sb-fill" d="M16.75 3.5l3.25 3.25-3.25 3.25-3.25-3.25z"/>`,
  animation: `<circle cx="7" cy="17" r="2.2"/><circle cx="11.5" cy="12.5" r="3"/><circle class="sb-fill" cx="16.5" cy="7.5" r="4"/>`,
  auto_awesome: `<path class="sb-fill" d="M10 3l1.7 4.3L16 9l-4.3 1.7L10 15l-1.7-4.3L4 9l4.3-1.7L10 3z"/><path d="M18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9L18 14z"/>`,
  search: `<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>`,
  bottom_sheets: `<rect x="4" y="4" width="16" height="16" rx="3"/><path class="sb-fill" d="M4 13h16v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-4z"/><path d="M10 16h4"/>`,
  keyboard_command_key: `<path d="M7 9a2 2 0 1 1 2-2v10a2 2 0 1 1-2-2h10a2 2 0 1 1-2 2V7a2 2 0 1 1 2 2H7z"/>`,
  star: `<path class="sb-fill" d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3.5z"/>`,
  home: `<path class="sb-fill" d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H14v-5.5h-4v5.5H5.5A1.5 1.5 0 0 1 4 19v-8.5z"/>`,
  add: `<path d="M12 5v14M5 12h14"/>`,
  expand_more: `<path d="M6.5 9.5L12 15l5.5-5.5"/>`,
  chevron_left: `<path d="M15 6.5L9.5 12 15 17.5"/>`,
  chevron_right: `<path d="M9 6.5L14.5 12 9 17.5"/>`,
  arrow_back: `<path d="M19 12H5.5M11.5 6L5.5 12l6 6"/>`,
  delete: `<path d="M5 7h14M9.5 7V4.5h5V7"/><path class="sb-fill" d="M7 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h5a1.5 1.5 0 0 0 1.5-1.5L17 7"/>`,
  archive: `<rect x="3.5" y="4.5" width="17" height="4" rx="1.2"/><path class="sb-fill" d="M5 8.5h14v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9z"/><path d="M10 13h4"/>`,
  content_copy: `<rect class="sb-fill" x="9" y="8" width="10" height="12" rx="2"/><path d="M6 16H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v1"/>`,
  tune: `<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle class="sb-fill" cx="16" cy="7" r="2"/><circle class="sb-fill" cx="10" cy="17" r="2"/>`,
  bolt: `<path class="sb-fill" d="M13 3L5.5 13H12l-1 8L18.5 11H12l1-8z"/>`,
  format_bold: `<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7V5zM7 12h7a3.5 3.5 0 0 1 0 7H7v-7z"/>`,
  format_italic: `<path d="M10 5h7M7 19h7M13.5 5l-3 14"/>`,
  format_list_bulleted: `<circle cx="5.5" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="5.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="5.5" cy="17" r="1" fill="currentColor" stroke="none"/><path d="M9.5 7h10M9.5 12h10M9.5 17h10"/>`,
  format_quote: `<path class="sb-fill" d="M6 8h4v4H7.5l-1.5 3M14 8h4v4h-2.5L14 15"/>`,
  edit: `<path class="sb-fill" d="M15.5 4.5l4 4L9 19H5v-4L15.5 4.5z"/>`,
  info: `<circle class="sb-fill" cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>`,
  schedule: `<circle cx="12" cy="12" r="9"/><path d="M12 7.5v4.5l3 2"/>`,
  calendar_today: `<rect class="sb-fill" x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>`,
  calendar_month: `<rect class="sb-fill" x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/><circle cx="9" cy="14" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="14" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r=".9" fill="currentColor" stroke="none"/><circle cx="9" cy="17" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>`,
  event_busy: `<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16M9.5 13l5 5M14.5 13l-5 5"/>`,
  view_kanban: `<rect x="4" y="4.5" width="4.5" height="15" rx="1.2" class="sb-fill"/><rect x="9.75" y="4.5" width="4.5" height="10" rx="1.2" class="sb-fill"/><rect x="15.5" y="4.5" width="4.5" height="13" rx="1.2" class="sb-fill"/>`,
  view_list: `<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>`,
  cloud_off: `<path d="M4 4l16 16M8.5 8.5A4.5 4.5 0 0 1 17 10a3.5 3.5 0 0 1 2 6.3M5 17a3.5 3.5 0 0 1-.5-6.9"/>`,
  close: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  check: `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
  check_circle: `<circle class="sb-fill" cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.8-5"/>`,
  error: `<circle class="sb-fill" cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/>`,
  warning: `<path class="sb-fill" d="M12 4L3.2 19h17.6L12 4z"/><path d="M12 10v4M12 16.8h.01"/>`,
  notifications: `<path class="sb-fill" d="M6.5 15.5h11l-1.2-2V10a4.3 4.3 0 0 0-8.6 0v3.5l-1.2 2z"/><path d="M10.5 18.5a1.7 1.7 0 0 0 3 0"/>`,
  contrast: `<circle cx="12" cy="12" r="9"/><path class="sb-fill" d="M12 3a9 9 0 0 0 0 18V3z" fill="currentColor" stroke="none"/>`,
  water_drop: `<path class="sb-fill" d="M12 3.5C8.2 8 6 11.2 6 14a6 6 0 0 0 12 0c0-2.8-2.2-6-6-10.5z"/>`,
  dark_mode: `<path class="sb-fill" d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>`,
  view_sidebar: `<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>`,
  text_fields: `<path d="M4 7h10M9 7v11M14 12h6M17 12v6"/>`,
  help: `<circle class="sb-fill" cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.1-2.5 3.6M12 17h.01"/>`,
  apps: `<rect class="sb-fill" x="4" y="4" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="10.2" y="4" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="16.4" y="4" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="4" y="10.2" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="10.2" y="10.2" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="16.4" y="10.2" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="4" y="16.4" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="10.2" y="16.4" width="3.6" height="3.6" rx="1"/><rect class="sb-fill" x="16.4" y="16.4" width="3.6" height="3.6" rx="1"/>`,
  settings: `<circle cx="12" cy="12" r="3"/><path class="sb-fill" d="M19.4 13.5a7.6 7.6 0 0 0 .05-3l1.75-1.36a.5.5 0 0 0 .12-.64l-1.66-2.88a.5.5 0 0 0-.6-.22l-2.06.83a7.4 7.4 0 0 0-2.6-1.5L14.1 2.5a.5.5 0 0 0-.5-.42h-3.2a.5.5 0 0 0-.5.42l-.3 2.23a7.4 7.4 0 0 0-2.6 1.5l-2.06-.83a.5.5 0 0 0-.6.22L2.68 8.5a.5.5 0 0 0 .12.64L4.55 10.5a7.6 7.6 0 0 0 0 3L2.8 14.86a.5.5 0 0 0-.12.64l1.66 2.88a.5.5 0 0 0 .6.22l2.06-.83a7.4 7.4 0 0 0 2.6 1.5l.3 2.23a.5.5 0 0 0 .5.42h3.2a.5.5 0 0 0 .5-.42l.3-2.23a7.4 7.4 0 0 0 2.6-1.5l2.06.83a.5.5 0 0 0 .6-.22l1.66-2.88a.5.5 0 0 0-.12-.64L19.4 13.5z"/>`,
  account_circle: `<circle class="sb-fill" cx="12" cy="12" r="9"/><circle cx="12" cy="9.5" r="2.7"/><path d="M6.8 18.2a6.4 6.4 0 0 1 10.4 0"/>`,
  psychology: `<path class="sb-fill" d="M12 3.5a6.8 6.8 0 0 0-6.8 6.8c0 2.4 1.2 4.3 2.4 5.6V19a1.5 1.5 0 0 0 1.5 1.5h5.2a1.5 1.5 0 0 0 1.5-1.5v-1.2l1.6-.4a1 1 0 0 0 .7-1.2l-.6-2.2a6.8 6.8 0 0 0-5.5-10.5z"/><circle cx="11.5" cy="9.5" r="1.5"/>`,
  restart_alt: `<path d="M12 5a7 7 0 1 1-6.1 3.6"/><path d="M12 2.5V6h3.5"/>`,
  refresh: `<path d="M18.5 12a6.5 6.5 0 1 1-1.9-4.6L19 10"/><path d="M19 5.5V10h-4.5"/>`,
  feedback: `<path class="sb-fill" d="M4.5 5.5h15A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5H8.5L4.5 21V7a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M12 9v3.5M12 15.2h.01"/>`,
  comic_bubble: `<path class="sb-fill" d="M4.5 6a2.5 2.5 0 0 1 2.5-2.5h10A2.5 2.5 0 0 1 19.5 6v8.5a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4.5 14.5V6z"/><path d="M9 10h6M9 13h3.5"/>`,
  chat_bubble: `<path class="sb-fill" d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 17 17H9l-4.5 3.5v-14z"/>`,
  heart_smile: `<path class="sb-fill" d="M12 20s-7-4.4-7-10.2A4.3 4.3 0 0 1 9.3 5.5c1.2 0 2.1.6 2.7 1.4.6-.8 1.5-1.4 2.7-1.4A4.3 4.3 0 0 1 19 9.8C19 15.6 12 20 12 20z"/><path d="M9.8 12.2c.6.8 1.4 1.2 2.2 1.2s1.6-.4 2.2-1.2"/>`,
  favorite: `<path class="sb-fill" d="M12 20s-7-4.4-7-10.2A4.3 4.3 0 0 1 9.3 5.5c1.2 0 2.1.6 2.7 1.4.6-.8 1.5-1.4 2.7-1.4A4.3 4.3 0 0 1 19 9.8C19 15.6 12 20 12 20z"/>`,
  volunteer_activism: `<path class="sb-fill" d="M14.5 4.2c1.1 0 2 .9 2 2 0 1.9-2.8 3.6-4.5 4.8-1.7-1.2-4.5-2.9-4.5-4.8 0-1.1.9-2 2-2 .9 0 1.7.5 2.5 1.3.8-.8 1.6-1.3 2.5-1.3z"/><path class="sb-fill" d="M3.5 14.5h4.2l3.8 1.4h4c.9 0 1.6.7 1.6 1.6S16.4 19 15.5 19H9l-5.5-1.6v-2.9z"/><path d="M17.1 17.5l2.7-1.2a1.3 1.3 0 0 1 1.7.6 1.3 1.3 0 0 1-.6 1.7l-5.4 2.4H8.8"/>`,
  thumb_up: `<path class="sb-fill" d="M7.5 10.5V20H4.5A1.5 1.5 0 0 1 3 18.5v-6.5A1.5 1.5 0 0 1 4.5 10.5h3z"/><path class="sb-fill" d="M7.5 10.5L11.2 4a1.8 1.8 0 0 1 3.2 1.2l-.7 3.8h5a2 2 0 0 1 1.9 2.5l-1.5 6.5a2 2 0 0 1-1.9 1.5H7.5v-9z"/>`,
  send: `<path class="sb-fill" d="M3.5 19.5l17-7.5-17-7.5 2.8 6.3L14 12l-7.7 1.2-2.8 6.3z"/>`,
  priority_high: `<path d="M12 5v9"/><circle cx="12" cy="18.2" r="1.2" fill="currentColor" stroke="none"/>`,
  page_info: `<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5M8 17h3"/>`,
  layers: `<path class="sb-fill" d="M12 3.5l8.5 4.8L12 13 3.5 8.3 12 3.5z"/><path d="M3.5 12.5L12 17.3l8.5-4.8M3.5 16.5L12 21l8.5-4.5"/>`,
  code: `<path d="M8.5 8L4 12l4.5 4M15.5 8L20 12l-4.5 4M13.5 6.5l-3 11"/>`,
  play_arrow: `<path class="sb-fill" d="M7.5 5.5L18.5 12l-11 6.5V5.5z"/>`,
  group_add: `<circle class="sb-fill" cx="10" cy="9" r="3.2"/><path class="sb-fill" d="M4.2 18.5a5.8 5.8 0 0 1 11.6 0"/><path d="M18.5 8v5M16 10.5h5"/>`,
  logout: `<path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10"/><path d="M14.5 8.5L18.5 12l-4 3.5M9.5 12h9"/>`,
  expand_all: `<path d="M8 9.5L12 5.5l4 4M8 14.5L12 18.5l4-4"/>`,
  mail: `<rect class="sb-fill" x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7l7.5 5.5L19.5 7"/>`,
  lock_open: `<rect class="sb-fill" x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.7-1.4"/>`,
  gradient: `<rect class="sb-fill" x="4" y="4" width="16" height="16" rx="3"/><path d="M4 11h16M8 15h8M6 18h12"/>`,
  more_horiz: `<circle cx="6.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="17.5" cy="12" r="1.4" fill="currentColor" stroke="none"/>`,
};

export function renderIcon(name, { size, filled = false, className = "" } = {}) {
  const body = ICONS[name] || ICONS.bolt;
  const classes = ["sb-icon"];
  if (filled) classes.push("filled");
  if (className) classes.push(className);
  const styleAttr = size ? ` style="--md-icon-size:${size}px"` : "";
  return `<svg class="${classes.join(" ")}" viewBox="0 0 24 24" aria-hidden="true"${styleAttr}>${body}</svg>`;
}

export function hydrateIcons(root = document) {
  const nodes = root.querySelectorAll("span.material-symbols-rounded");
  nodes.forEach((span) => {
    const iconName = span.textContent.trim();
    const extraClasses = Array.from(span.classList).filter((c) => c !== "material-symbols-rounded");
    const sizeMatch = (span.getAttribute("style") || "").match(/--md-icon-size\s*:\s*([^;]+)/);
    const wrap = document.createElement("div");
    wrap.innerHTML = renderIcon(iconName, {
      filled: span.classList.contains("filled"),
      className: extraClasses.join(" "),
    });
    const svg = wrap.firstElementChild;
    if (sizeMatch) svg.style.setProperty("--md-icon-size", sizeMatch[1].trim());
    span.replaceWith(svg);
  });
}
