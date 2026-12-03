/**
 * Internal chart plumbing (React port of vue-ecosphere's `charts/useChart.ts`): lay the SVG out at
 * the frame's measured width (a ResizeObserver on `chart__fig`, so type stays at its set size and
 * label thinning works from the real width), and the hover / focus state that opens a
 * ChartTooltip and sets `on` on a `pt`. Not exported from the package.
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
 * As in vue-ecosphere, the observer is attached once, on mount, to the figure present then.
 */
export function useChartWidth(
	fig: RefObject<HTMLElement | null>,
	fallback: number,
	fixed: number | undefined,
): number {
	const [measured, setMeasured] = useState(0);
	useEffect(() => {
		if (typeof ResizeObserver === "undefined" || !fig.current) return;
		const ro = new ResizeObserver((entries) => {
			const w = Math.round(entries[0]?.contentRect.width ?? 0);
			if (w > 0) setMeasured(w);
		});
		ro.observe(fig.current);
		return () => ro.disconnect();
	}, [fig]);
	return fixed ?? (measured > 0 ? measured : fallback);
}

/** Which point is open (hovered or focused), with the handlers each hit area binds. */
export function useChartHover(onChange?: (i: number | null) => void) {
	const [active, setActive] = useState<number | null>(null);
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
	const onKeyDown = useCallback(
		(e: ReactKeyboardEvent) => {
			if (e.key === "Escape") close();
		},
		[close],
	);
	return { active, open, close, onKeyDown };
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
