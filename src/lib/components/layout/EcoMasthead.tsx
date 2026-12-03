import { useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoMastheadProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
	/** Institution name (`mast__school`): text or a node. */
	title?: ReactNode;
	/** Year and term (`mast__eyebrow`): text or a node. */
	eyebrow?: ReactNode;
	/** Heading level of the name. */
	as?: "h1" | "h2" | "p";
	/**
	 * The element that scrolls, or a CSS selector for it. Omit for the document; set it when
	 * the masthead sits inside a scrolling pane.
	 */
	scroller?: HTMLElement | string | null;
	/** Pin the tightened state regardless of scroll. */
	tight?: boolean;
	/** Pin the at-rest state regardless of scroll (a static preview of the tall header). */
	rest?: boolean;
	/** Content beside the name, inside `mast__in`. */
	children?: ReactNode;
}

function supportsTimeline(): boolean {
	return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline: scroll()");
}

/**
 * Pause the stylesheet's own keyframes and seek them to the scroll progress. Setting the
 * `animation` shorthand inline also resets `animation-timeline`, so the CSS timeline steps aside.
 */
function seek(el: HTMLElement | null, name: string, progress: number) {
	if (!el) return;
	const p = Math.min(Math.max(progress, 0), 1);
	el.style.animation = `${name} 1s linear both paused`;
	el.style.animationDelay = `${-p * 0.999}s`;
}

/**
 * Masthead — the institution's name where a topbar would be: tall at rest, tightening into a
 * navbar as the page scrolls (the eyebrow collapses, the padding closes, the name drops to
 * 16px over the first 96px). Put the year and term in the eyebrow and nothing else — it is
 * the first thing to disappear. The name truncates rather than wrapping.
 *
 * The stylesheet drives the tightening with a root scroll timeline. When the page scrolls
 * inside a container instead (pass `scroller`), or the browser has no scroll-driven
 * animation, the component drives the same keyframes from the scroll position.
 */
export function EcoMasthead({ title, eyebrow, as: As = "h1", scroller = null, tight = false, rest = false, className, children, ...attrs }: EcoMastheadProps) {
	const root = useRef<HTMLElement | null>(null);
	const inner = useRef<HTMLDivElement | null>(null);
	const eyebrowEl = useRef<HTMLParagraphElement | null>(null);
	const nameEl = useRef<HTMLHeadingElement | null>(null);

	useEffect(() => {
		if (typeof window === "undefined") return;
		let target: HTMLElement | Window | null = null;
		let frame = 0;
		const scrollTop = () => (!target ? 0 : target instanceof Window ? target.scrollY : target.scrollTop);
		const update = () => {
			frame = 0;
			const y = tight ? 96 : rest ? 0 : scrollTop();
			seek(root.current, "mast-pin", y / 96);
			seek(inner.current, "mast-tight", y / 96);
			seek(eyebrowEl.current, "mast-fade", y / 56);
			seek(nameEl.current, "mast-name", y / 96);
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		const custom = typeof scroller === "string" ? document.querySelector<HTMLElement>(scroller) : scroller;
		if (!custom && !tight && !rest && supportsTimeline()) {
			/* Root scrolling in a browser with scroll timelines: the stylesheet does it all. */
			for (const el of [root.current, inner.current, eyebrowEl.current, nameEl.current]) {
				if (el) {
					el.style.animation = "";
					el.style.animationDelay = "";
				}
			}
		} else if (tight || rest) {
			/* A pinned state follows nothing: seek the keyframes once and stay put. */
			update();
		} else {
			target = custom ?? window;
			target.addEventListener("scroll", onScroll, { passive: true });
			update();
		}
		return () => {
			target?.removeEventListener("scroll", onScroll);
			target = null;
			if (frame) cancelAnimationFrame(frame);
			frame = 0;
		};
	}, [scroller, tight, rest]);

	return (
		<header ref={root} className={cx("mast", className)} {...attrs}>
			<div ref={inner} className="mast__in">
				<div className="mast__id">
					{eyebrow && (
						<p ref={eyebrowEl} className="mast__eyebrow">
							{eyebrow}
						</p>
					)}
					<As ref={nameEl} className="mast__school">
						{title}
					</As>
				</div>
				{children}
			</div>
		</header>
	);
}
