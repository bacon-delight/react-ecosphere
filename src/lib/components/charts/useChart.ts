/**
 * Internal chart plumbing (React port of vue-ecosphere's `charts/useChart.ts`): lay the SVG out at
 * the frame's measured width (a ResizeObserver on `chart__fig`, so type stays at its set size and
 * label thinning works from the real width), and the hover / focus state that opens a
 * ChartTooltip and sets `on` on a `pt`, with the hit areas as a single tab stop. Not exported from the package.
 */
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	type CSSProperties,
	type KeyboardEvent as ReactKeyboardEvent,
	type RefObject,
} from "react";

/** `useLayoutEffect` in the browser (place before paint, as Vue's `nextTick` does), `useEffect` on the server. */
export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Width of the frame in px, or `fallback` until measured (SSR, tests) or when `fixed` is set.
 * The figure is not in the DOM while the chart shows its empty state, so the observer follows
 * whichever element the ref holds after each render: on mount, and again when it appears or is replaced.
 */
export function useChartWidth(
	fig: RefObject<HTMLElement | null>,
	fallback: number,
	fixed: number | undefined,
): number {
	const [measured, setMeasured] = useState(0);
	const ro = useRef<ResizeObserver | undefined>(undefined);
	const observed = useRef<HTMLElement | null | undefined>(undefined);
	useEffect(() => {
		const el = fig.current;
		if (el === observed.current) return;
		ro.current?.disconnect();
		ro.current = undefined;
		observed.current = el;
		if (typeof ResizeObserver === "undefined" || !el) return;
		ro.current = new ResizeObserver((entries) => {
			const w = Math.round(entries[0]?.contentRect.width ?? 0);
			if (w > 0) setMeasured(w);
		});
		ro.current.observe(el);
	});
	useEffect(
		() => () => {
			ro.current?.disconnect();
			ro.current = undefined;
			observed.current = undefined;
		},
		[],
	);
	return fixed ?? (measured > 0 ? measured : fallback);
}

/**
 * Which point is open (hovered or focused), with the handlers each hit area binds. The hit areas
 * are one tab stop (a roving tabindex): `tabIndexOf(i)` is 0 for the last one focused (the first
 * at the start) and -1 for the rest, and the arrow keys, Home and End move between them.
 */
export function useChartHover(onChange?: (i: number | null) => void) {
	const [active, setActive] = useState<number | null>(null);
	const [roving, setRoving] = useState(0);
	const current = useRef<number | null>(null);
	const report = useRef(onChange);
	report.current = onChange;
	const set = useCallback((i: number | null) => {
		if (current.current === i) return;
		current.current = i;
		setActive(i);
		report.current?.(i);
	}, []);
	const open = useCallback((i: number) => set(i), [set]);
	const close = useCallback(() => set(null), [set]);
	/** Focus landed on hit area `i`: it becomes the tab stop and opens. */
	const focus = useCallback(
		(i: number) => {
			setRoving(i);
			set(i);
		},
		[set],
	);
	/** The tab stop among `count` hit areas (kept in range when the data shrinks). */
	const tabIndexOf = (i: number, count: number) =>
		i === Math.min(Math.max(roving, 0), Math.max(count - 1, 0)) ? 0 : -1;
	const onKeyDown = useCallback(
		(e: ReactKeyboardEvent) => {
			if (e.key === "Escape") {
				close();
				return;
			}
			const root = e.currentTarget as HTMLElement | null;
			const hits = Array.from(root?.querySelectorAll<SVGElement>("rect[tabindex]") ?? []);
			const cur = hits.indexOf(e.target as SVGElement);
			if (cur < 0 || !hits.length) return;
			let next = -1;
			if (e.key === "ArrowRight" || e.key === "ArrowDown") next = Math.min(cur + 1, hits.length - 1);
			else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = Math.max(cur - 1, 0);
			else if (e.key === "Home") next = 0;
			else if (e.key === "End") next = hits.length - 1;
			if (next < 0) return;
			e.preventDefault();
			setRoving(next);
			hits[next].focus();
		},
		[close],
	);
	return { active, open, close, focus, tabIndexOf, onKeyDown };
}

/** Scale from viewBox units to px: the figure's rendered width over the layout width (1 until laid out). */
export function figScale(fig: RefObject<HTMLElement | null>, W: number): number {
	const el = fig.current;
	return el && el.clientWidth > 0 ? el.clientWidth / W : 1;
}

/** A CSS declaration string ("color:var(--text-primary)") as a React style object. */
export function styleObject(css: string | undefined): CSSProperties | undefined {
	if (!css) return undefined;
	const out: Record<string, string> = {};
	for (const decl of css.split(";")) {
		const i = decl.indexOf(":");
		if (i < 0) continue;
		const key = decl.slice(0, i).trim();
		if (!key) continue;
		out[key.startsWith("--") ? key : key.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase())] = decl
			.slice(i + 1)
			.trim();
	}
	return out as CSSProperties;
}
