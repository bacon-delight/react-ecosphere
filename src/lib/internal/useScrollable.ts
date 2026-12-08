import { useEffect, useState, type RefObject } from "react";

/**
 * Internal: whether an element's content overflows it, so it scrolls. A scroll area that holds
 * nothing focusable cannot be scrolled from the keyboard unless it is itself a tab stop (WCAG
 * 2.1.1), and a tab stop on an area that does not scroll is noise: components bind `tabIndex`,
 * `role="group"` and a name to this. It is false on the server and until mounted, and follows the
 * element and its children as they resize. A React port of vue-ecosphere's
 * `composables/useScrollable.ts`. Not exported from the package.
 *
 * `el` must be mounted for as long as the component is: the observer is attached once.
 */
export function useScrollable(el: RefObject<HTMLElement | null>): boolean {
	const [scrollable, setScrollable] = useState(false);
	useEffect(() => {
		const e = el.current;
		const measure = () => setScrollable(!!e && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1));
		measure();
		if (!e || typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(measure);
		ro.observe(e);
		for (const child of Array.from(e.children)) ro.observe(child);
		return () => ro.disconnect();
	}, [el]);
	return scrollable;
}
