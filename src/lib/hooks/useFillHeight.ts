import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * How an element fills the page: `"min"` grows it to the bottom of the window and lets longer
 * content grow past it; `"height"` sets exactly that height (never under 320px), so a long table
 * scrolls inside it and its footer stays in view. `false` leaves it alone.
 */
export type EcoFillMode = "min" | "height" | false;

/** The element to fill: a ref to it, or the element itself. */
export type EcoFillTarget = RefObject<HTMLElement | null> | HTMLElement | null | undefined;

const MIN_HEIGHT = 320;

/**
 * The element behind `target`. A card rendered through a component (`tag={Link}`) gets whatever
 * that component hands its ref to: an element, an instance, or nothing. Only an element can be
 * measured and sized; anything else is left alone.
 */
function resolve(target: EcoFillTarget): HTMLElement | null {
	const node: unknown = target && "current" in target ? target.current : target;
	return node && (node as Node).nodeType === 1 && (node as HTMLElement).style ? (node as HTMLElement) : null;
}

type FillProp = "height" | "min-height";

/** The element whose scrolling shows `el`: the nearest scrolling ancestor, or the page. */
function scrollerOf(el: HTMLElement): HTMLElement {
	for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
		const oy = getComputedStyle(a).overflowY;
		if (oy === "auto" || oy === "scroll") return a;
	}
	return document.documentElement;
}

/** Bottom edge of the content inside `sc` in window coordinates: its in-flow children, then its bottom padding. */
function contentBottom(sc: HTMLElement): number {
	let bottom = 0;
	for (const c of Array.from(sc.children) as HTMLElement[]) {
		const s = getComputedStyle(c);
		if (s.display === "none" || s.position === "fixed" || s.position === "absolute") continue;
		bottom = Math.max(bottom, c.getBoundingClientRect().bottom + (parseFloat(s.marginBottom) || 0));
	}
	return bottom + (parseFloat(getComputedStyle(sc).paddingBottom) || 0);
}

/**
 * Stretch `target` down to the bottom of the window, so a page that only shows a table (or a card)
 * has no empty band under it. Whatever follows it on the page (the page's own bottom spacing, a
 * footer) keeps its room. Re-fits when the window resizes and when the content above it changes.
 * Only the height this sets is ever taken off again: an element that does not fill keeps its own
 * `height` and `min-height`, and gets back the inline value this replaced when the mode turns off.
 *
 * The hook behind the `fill` prop of EcoDataTable (`"height"`), EcoTable and EcoCard (`"min"`).
 * Returns `fit`, to re-fit by hand after a change it cannot see.
 */
export function useFillHeight(target: EcoFillTarget, mode: EcoFillMode): { fit: () => void } {
	const latest = useRef({ target, mode });
	latest.current = { target, mode };
	const s = useRef({
		mounted: false,
		el: undefined as HTMLElement | null | undefined,
		mode: false as EcoFillMode,
		frame: 0,
		observer: undefined as ResizeObserver | undefined,
		/** The element and property this last set, with the inline value it had before. */
		set: undefined as { el: HTMLElement; prop: FillProp; before: string } | undefined,
	});

	const fit = useCallback(() => {
		if (typeof document === "undefined") return;
		const st = s.current;
		// Take off only what this set, and put back what it replaced.
		if (st.set) {
			const { el: was, prop, before } = st.set;
			if (before) was.style.setProperty(prop, before);
			else was.style.removeProperty(prop);
			st.set = undefined;
		}
		const el = resolve(latest.current.target);
		if (!el) return;
		const apply = (prop: FillProp, value: string) => {
			st.set = { el, prop, before: el.style.getPropertyValue(prop) };
			el.style.setProperty(prop, value);
		};
		const how = latest.current.mode;
		if (!how) return;
		const sc = scrollerOf(el);
		const page = sc === document.documentElement;
		const viewTop = page ? 0 : sc.getBoundingClientRect().top + sc.clientTop;
		const viewHeight = page ? document.documentElement.clientHeight : sc.clientHeight;
		const scrolled = page ? window.scrollY || 0 : sc.scrollTop;
		const r = el.getBoundingClientRect();
		const top = r.top - viewTop + scrolled;
		const trailing = Math.max(0, contentBottom(sc) - r.bottom);
		const want = Math.floor(viewHeight - top - trailing);
		if (how === "height") apply("height", `${Math.max(MIN_HEIGHT, want)}px`);
		else if (want > r.height) apply("min-height", `${want}px`);
	}, []);

	const later = useCallback(() => {
		const st = s.current;
		if (st.frame || typeof requestAnimationFrame !== "function") return;
		st.frame = requestAnimationFrame(() => {
			s.current.frame = 0;
			fit();
		});
	}, [fit]);

	const listen = useCallback(
		(on: boolean) => {
			if (typeof window === "undefined") return;
			const st = s.current;
			st.observer?.disconnect();
			st.observer = undefined;
			window.removeEventListener("resize", fit);
			if (!on) return;
			window.addEventListener("resize", fit);
			if (typeof ResizeObserver === "function") {
				st.observer = new ResizeObserver(later);
				const el = resolve(latest.current.target);
				if (el?.parentElement) st.observer.observe(el.parentElement);
				st.observer.observe(document.body);
			}
		},
		[fit, later],
	);

	/* Fit on mount, and again whenever the mode or the element changes (Vue's
	   `watch(() => [mode, target], refit)`). */
	useEffect(() => {
		const st = s.current;
		const el = resolve(target);
		if (st.mounted && el === st.el && mode === st.mode) return;
		st.mounted = true;
		st.el = el;
		st.mode = mode;
		listen(!!mode);
		fit();
	});

	useEffect(
		() => () => {
			const st = s.current;
			listen(false);
			if (st.frame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(st.frame);
			st.frame = 0;
			st.mounted = false;
		},
		[listen],
	);

	return { fit };
}
