// @ts-nocheck
import sanitizeHtmlModule from "sanitize-html";

const sanitizeHtml = sanitizeHtmlModule.default || sanitizeHtmlModule;

const size = /^(?:auto|\d+(?:\.\d+)?(?:px|%|em|rem|pt)?)$/i;
const color = /^(?:#[0-9a-f]{3,8}|[a-z]+|rgba?\(\s*[\d.%\s,]+\))$/i;

const options = {
  allowedTags: [
    "p", "div", "br", "span", "strong", "b", "em", "i", "u", "s", "strike",
    "sub", "sup", "mark", "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li", "blockquote", "pre", "code", "hr",
    "a", "img", "figure", "figcaption",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
  ],
  allowedAttributes: {
    "*": ["style", "title", "dir"],
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height", "loading"],
    ol: ["start", "type"],
    li: ["value"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan"],
    col: ["span", "width"],
    code: ["class"],
  },
  allowedClasses: {
    code: [/^language-[\w-]+$/],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: {
    img: ["http", "https"],
  },
  allowProtocolRelative: false,
  allowedStyles: {
    "*": {
      color: [color],
      "background-color": [color],
      "text-align": [/^(?:left|right|center|justify|start|end)$/],
      "font-size": [size],
      "font-family": [/^[\w\s,'"-]+$/],
      "font-weight": [/^(?:normal|bold|bolder|lighter|[1-9]00)$/],
      "font-style": [/^(?:normal|italic|oblique)$/],
      "text-decoration": [/^(?:none|underline|line-through|overline)(?:\s+(?:underline|line-through|overline))*$/],
      "text-decoration-line": [/^(?:none|underline|line-through|overline)(?:\s+(?:underline|line-through|overline))*$/],
      "line-height": [/^(?:normal|\d+(?:\.\d+)?(?:px|em|rem|%)?)$/],
      width: [size],
      height: [size],
      "max-width": [size],
      float: [/^(?:left|right|none)$/],
      display: [/^(?:block|inline|inline-block)$/],
      margin: [/^(?:auto|\d+(?:\.\d+)?(?:px|em|rem|%)?)(?:\s+(?:auto|\d+(?:\.\d+)?(?:px|em|rem|%)?)){0,3}$/],
      "margin-left": [size],
      "margin-right": [size],
      "padding-left": [size],
      "padding-right": [size],
      "vertical-align": [/^(?:top|middle|bottom|baseline|text-top|text-bottom)$/],
      "border-collapse": [/^(?:collapse|separate)$/],
      border: [/^\d+(?:px)?\s+(?:solid|dashed|dotted)\s+(?:#[0-9a-f]{3,8}|[a-z]+)$/i],
    },
  },
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        ...(attribs.target === "_blank" ? { rel: "noopener noreferrer" } : {}),
      },
    }),
    img: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, loading: "lazy" },
    }),
  },
  exclusiveFilter: (frame) => {
    if (frame.tag === "img") {
      const src = frame.attribs.src || "";
      if (!src || src.includes("\\") || src.startsWith("//")) return true;
      if (!src.startsWith("/") && !/^https?:\/\//i.test(src)) return true;
    }
    if (frame.tag === "a" && !frame.attribs.href) return "excludeTag";
    return false;
  },
};

export function sanitizeDescription(html) {
  return sanitizeHtml(html, options);
}

export function descriptionToText(html) {
  const withBreaks = sanitizeDescription(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6]|li|blockquote|pre|tr|figure|figcaption|table|ul|ol)>/gi, "\n")
    .replace(/<\/(?:td|th)>/gi, " ");
  const text = sanitizeHtml(withBreaks, {
    allowedTags: [],
    allowedAttributes: {},
  });
  return text
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, entity) => {
      const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
      const key = entity.toLowerCase();
      if (key in named) return named[key];
      const code = key.startsWith("#x") ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}
