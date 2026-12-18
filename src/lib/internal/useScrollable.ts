import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * True while `el` holds more than it shows, in either direction. A scroll container with nothing
 * focusable inside cannot be scrolled from the keyboard, so its owner puts it in the tab order
 * while this is true. False until measured (SSR, tests without layout).
 *
 * Internal: used by EcoTable and EcoThread. A React port of vue-ecosphere's
 * `composables/useScrollable.ts`.
 */
export function useScrollable(el: RefObject<HTMLElement | null>): boolean {
	const [scrollable, setScrollable] = useState(false);
	const s = useRef<{ el: HTMLElement | null; attached: boolean; ro?: ResizeObserver }>({ el: null, attached: false });

	/* Attach on mount and whenever the element changes (Vue's `watch(el, attach)`). The container
	   changes size with the page, its content with the data: watch both. */
	useEffect(() => {
		const st = s.current;
		const e = el.current;
		if (st.attached && e === st.el) return;
		st.ro?.disconnect();
		st.ro = undefined;
		st.el = e;
		st.attached = true;
		const measure = () => {
			const n = el.current;
			setScrollable(!!n && (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1));
		};
		measure();
		if (!e || typeof ResizeObserver === "undefined") return;
		st.ro = new ResizeObserver(measure);
		st.ro.observe(e);
		for (const child of Array.from(e.children)) st.ro.observe(child);
	});

	useEffect(
		() => () => {
			const st = s.current;
			st.ro?.disconnect();
			st.ro = undefined;
			st.attached = false;
		},
		[],
	);

	return scrollable;
}
