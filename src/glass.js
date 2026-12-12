/* LLM Lab optical glass — local SVG displacement maps, no network or app-state access.
   Design references: shuding/liquid-glass, rdev/liquid-glass-react and Aave's Building Glass for the Web.
   Maps are calculated from a rounded rectangle's edge normal; readable content is never filtered. */
(() => {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  const selectors =
    ".lab-link,.catalog-icon,.step-tabs .selected";
  const surfaces = new Map(),
    cache = new Map();
  const reduceTransparency = matchMedia(
    "(prefers-reduced-transparency: reduce)",
  );
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const canRefract =
    /Chrome|Chromium|Edg\//.test(navigator.userAgent) &&
    CSS.supports("backdrop-filter", 'url("#lens")');
  let defs,
    serial = 0,
    scanFrame = 0,
    resizeFrame = 0,
    pointerFrame = 0,
    pointerTarget = null,
    pointerAngle = 135;
  const dirtySizes = new Set();
  const make = (tag, attrs = {}) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  };
  function makeMap(width, height, radius) {
    const ratio = Math.min(1, Math.sqrt(110000 / (width * height)));
    const w = Math.max(2, Math.round(width * ratio)),
      h = Math.max(2, Math.round(height * ratio));
    const radiusPixels = Math.min(radius, width / 2, height / 2),
      band = Math.min(22, Math.max(6, radiusPixels * 0.78));
    const strength = Math.min(18, band * 0.82),
      scale = strength * 2;
    const key = [w, h, Math.round(radiusPixels), Math.round(band)].join(":");
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const pixels = ctx.createImageData(w, h),
      data = pixels.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const px = ((x + 0.5) / w) * width - width / 2,
          py = ((y + 0.5) / h) * height - height / 2;
        const qx = Math.abs(px) - (width / 2 - radiusPixels),
          qy = Math.abs(py) - (height / 2 - radiusPixels);
        const ox = Math.max(qx, 0),
          oy = Math.max(qy, 0),
          length = Math.hypot(ox, oy);
        const distance = length + Math.min(Math.max(qx, qy), 0) - radiusPixels;
        let nx = 0,
          ny = 0,
          bend = 0;
        if (distance <= 0 && distance >= -band) {
          if (length > 0) {
            nx = (ox / length) * Math.sign(px);
            ny = (oy / length) * Math.sign(py);
          } else if (qx > qy) nx = Math.sign(px);
          else ny = Math.sign(py);
          const t = Math.max(0, Math.min(1, -distance / band));
          bend = strength * Math.pow(1 - t, 2.2);
        }
        const i = (y * w + x) * 4;
        data[i] = Math.round(127.5 + ((nx * bend) / scale) * 255);
        data[i + 1] = Math.round(127.5 + ((ny * bend) / scale) * 255);
        data[i + 2] = 128;
        data[i + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    const result = { url: canvas.toDataURL(), scale };
    if (cache.size > 32) cache.delete(cache.keys().next().value);
    cache.set(key, result);
    return result;
  }
  function sizeSurface(element) {
    const item = surfaces.get(element);
    if (!item || !element.isConnected) return;
    const box = element.getBoundingClientRect(),
      width = Math.round(box.width),
      height = Math.round(box.height);
    if (width < 4 || height < 4) return;
    const radius =
      parseFloat(getComputedStyle(element).borderTopLeftRadius) || 16;
    const signature = [width, height, radius, reduceTransparency.matches].join(
      ":",
    );
    if (signature === item.signature) return;
    item.signature = signature;
    if (!canRefract || reduceTransparency.matches) {
      element.removeAttribute("data-refraction");
      return;
    }
    const map = makeMap(width, height, radius);
    if (!map) return;
    if (!item.filter) {
      item.id = "llm-lens-" + ++serial;
      item.filter = make("filter", {
        id: item.id,
        filterUnits: "userSpaceOnUse",
        x: 0,
        y: 0,
        "color-interpolation-filters": "sRGB",
      });
      item.image = make("feImage", {
        result: "edge-map",
        preserveAspectRatio: "none",
      });
      item.displace = make("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "edge-map",
        xChannelSelector: "R",
        yChannelSelector: "G",
      });
      item.filter.append(item.image, item.displace);
      defs.append(item.filter);
    }
    item.filter.setAttribute("width", width);
    item.filter.setAttribute("height", height);
    item.image.setAttribute("width", width);
    item.image.setAttribute("height", height);
    item.image.setAttribute("href", map.url);
    item.displace.setAttribute("scale", map.scale);
    element.style.setProperty("--liquid-filter", `url("#${item.id}")`);
    element.dataset.refraction = "ready";
  }
  const resizeObserver =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver((entries) => {
          for (const { target } of entries) dirtySizes.add(target);
          if (!resizeFrame)
            resizeFrame = requestAnimationFrame(() => {
              resizeFrame = 0;
              for (const target of dirtySizes) sizeSurface(target);
              dirtySizes.clear();
            });
        });
  function scan() {
    scanFrame = 0;
    const current = new Set(document.querySelectorAll(selectors));
    for (const [element, item] of surfaces) {
      if (!current.has(element) || !element.isConnected) {
        resizeObserver?.unobserve(element);
        item.filter?.remove();
        element.classList.remove("liquid-lens");
        element.removeAttribute("data-refraction");
        element.style.removeProperty("--liquid-filter");
        surfaces.delete(element);
      }
    }
    for (const element of current) {
      if (!surfaces.has(element)) {
        surfaces.set(element, {});
        element.classList.add("liquid-lens");
        resizeObserver?.observe(element);
      }
      sizeSurface(element);
    }
  }
  function scheduleScan() {
    if (!scanFrame) scanFrame = requestAnimationFrame(scan);
  }
  function boot() {
    const svg = make("svg", {
      id: "llm-glass-optics",
      width: 0,
      height: 0,
      "aria-hidden": "true",
    });
    svg.style.cssText =
      "position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;overflow:hidden";
    defs = make("defs");
    svg.append(defs);
    document.body.append(svg);
    const observer = new MutationObserver(scheduleScan);
    const root = document.getElementById("root");
    if (root)
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-current", "aria-expanded"],
      });
    window.addEventListener("resize", scheduleScan, { passive: true });
    reduceTransparency.addEventListener?.("change", () => {
      for (const item of surfaces.values()) item.signature = "";
      scheduleScan();
    });
    document.addEventListener(
      "pointermove",
      (event) => {
        if (reduceMotion.matches || event.pointerType === "touch") return;
        const target = event.target.closest?.(".liquid-lens");
        if (!target) return;
        const rect = target.getBoundingClientRect();
        pointerTarget = target;
        pointerAngle =
          120 + ((event.clientX - rect.left) / Math.max(1, rect.width)) * 45;
        if (!pointerFrame)
          pointerFrame = requestAnimationFrame(() => {
            pointerFrame = 0;
            if (pointerTarget?.isConnected)
              pointerTarget.style.setProperty(
                "--glass-rim-angle",
                `${Math.round(pointerAngle)}deg`,
              );
          });
      },
      { passive: true },
    );
    scan();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
