/**
 * Canonical form of an HTML fragment, for comparing Vue and React output:
 * - comments dropped (Vue's fragment and v-if markers), adjacent text merged, whitespace collapsed;
 * - attributes sorted; classes sorted; style declarations normalised and sorted;
 * - boolean attributes reduced to presence; Vue's `data-v-app` dropped;
 * - generated ids renamed id1, id2… in document order, with every reference (for, aria-*, href="#",
 *   url(#…)) renamed to match.
 */
import { JSDOM } from "jsdom";

const doc = new JSDOM("").window.document;

const BOOLEAN = new Set([
	"allowfullscreen", "autofocus", "autoplay", "checked", "controls", "default", "disabled", "formnovalidate",
	"hidden", "inert", "ismap", "itemscope", "loop", "multiple", "muted", "nomodule", "novalidate", "open",
	"playsinline", "readonly", "required", "reversed", "selected",
]);
const IDREFS = new Set([
	"for", "form", "headers", "list", "aria-activedescendant", "aria-controls", "aria-describedby", "aria-details",
	"aria-errormessage", "aria-flowto", "aria-labelledby", "aria-owns",
]);

export function normalize(html: string): string {
	const t = doc.createElement("template");
	t.innerHTML = html;
	const ids = new Map<string, string>();
	t.content.querySelectorAll("[id]").forEach((el) => {
		const v = el.getAttribute("id") ?? "";
		if (v && !ids.has(v)) ids.set(v, `id${ids.size + 1}`);
	});
	const id = (v: string) => ids.get(v) ?? v;
	const out: string[] = [];
	children(t.content, out, id);
	return out.join("");
}

function children(node: Node, out: string[], id: (v: string) => string) {
	let text = "";
	const flush = () => {
		const s = text.replace(/\s+/g, " ").trim();
		if (s) out.push(s.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
		text = "";
	};
	node.childNodes.forEach((c) => {
		if (c.nodeType === 3) text += c.textContent ?? "";
		else if (c.nodeType === 1) {
			flush();
			element(c as Element, out, id);
		}
	});
	flush();
}

function attribute(el: Element, name: string, value: string, id: (v: string) => string): string | null {
	if (name === "data-v-app") return null;
	if (name === "class") return value.split(/\s+/).filter(Boolean).sort().join(" ") || null;
	if (name === "style") {
		const decls = value
			.split(";")
			.map((d) => d.trim())
			.filter(Boolean)
			.map((d) => {
				const i = d.indexOf(":");
				const v = d.slice(i + 1).trim().replace(/\s+/g, " ").replace(/url\(\s*["']?#([^)"']+)["']?\s*\)/g, (_m, ref: string) => `url(#${id(ref)})`);
				return `${d.slice(0, i).trim().toLowerCase()}:${v}`;
			})
			.sort();
		return decls.join(";") || null;
	}
	if (BOOLEAN.has(name) && el.namespaceURI === "http://www.w3.org/1999/xhtml") return "";
	if (name === "id") return id(value);
	if (IDREFS.has(name)) return value.split(/\s+/).filter(Boolean).map(id).join(" ");
	if ((name === "href" || name === "xlink:href") && value.startsWith("#")) return `#${id(value.slice(1))}`;
	return value.replace(/url\(#([^)]+)\)/g, (_m, ref: string) => `url(#${id(ref)})`);
}

function element(el: Element, out: string[], id: (v: string) => string) {
	const attrs = Array.from(el.attributes)
		.map((a) => [a.name, attribute(el, a.name, a.value, id)] as const)
		.filter((a): a is readonly [string, string] => a[1] !== null)
		.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
		.map(([n, v]) => (v === "" ? ` ${n}` : ` ${n}="${v.replace(/"/g, "&quot;")}"`))
		.join("");
	const tag = el.localName;
	out.push(`<${tag}${attrs}>`);
	children(el.localName === "template" ? (el as HTMLTemplateElement).content : el, out, id);
	out.push(`</${tag}>`);
}
