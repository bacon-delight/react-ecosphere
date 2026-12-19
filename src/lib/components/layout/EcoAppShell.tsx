import { useEffect, useRef, useState, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useWatch } from "../../internal/layout-watch";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoIcon } from "../general/EcoIcon";

export interface EcoAppShellProps extends HTMLAttributes<HTMLDivElement> {
	/** Product name in the lockup. */
	brand?: string;
	/** Qualifier after the name, set in `--text-muted` ("Campus"). */
	brandSuffix?: string;
	/** Letter on the accent tile; defaults to the first letter of `brand`. */
	brandLetter?: string;
	/** Where you are, in the topbar (`topbar__where`). `topbar` replaces it. */
	where?: string;
	/** Accessible name of the sidebar landmark. */
	sidebarLabel?: string;
	/** Accessible name of the primary navigation. */
	navLabel?: string;
	/**
	 * Element of the work area. `main` gives the screen its main landmark; pass `div` only
	 * when `children` render their own `<main>`, so there is never more than one.
	 */
	contentTag?: "main" | "div";
	/**
	 * Topbar style: `inset` (default, recommended: lifts into a floating glass bar on scroll),
	 * `island` (lifts into a centred glass capsule), `static` (in flow, frosted) or `none` (no
	 * topbar on desktop; `user` sits in the sidebar foot).
	 */
	topbarStyle?: "static" | "inset" | "island" | "none";
	/**
	 * Where `user` goes. `auto` (default): the sidebar foot beside the rail button when `topbarStyle`
	 * is `none`, the end of the topbar otherwise. `sidebar`: always the foot, even with a topbar.
	 * `topbar`: always the topbar.
	 */
	userPlacement?: "auto" | "sidebar" | "topbar";
	/**
	 * With `inset` or `island`: hide the bar while scrolling down, show it on any scroll up.
	 * Turn it on per page (long reading, long forms), for example from the route's data.
	 */
	topbarAutoHide?: boolean;
	/**
	 * The element that scrolls, or a CSS selector for it, for the floating topbar to follow.
	 * Omit for the document.
	 */
	scroller?: HTMLElement | string | null;
	/** Collapsed to the rail (controlled; v-model:rail). Mirrored onto `document.body` as `data-rail`. */
	rail?: boolean;
	defaultRail?: boolean;
	onRailChange?: (rail: boolean) => void;
	/** The off-canvas drawer below 1024px (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** Replaces the lockup (`span.brand`) with your own mark (vue-ecosphere's `#brand` slot). */
	lockup?: ReactNode;
	/** `EcoNavSection` and `EcoNavItem` children of the primary navigation. */
	nav?: ReactNode;
	/** Content in the sidebar foot, before the rail button. */
	sidebarFoot?: ReactNode;
	/** Replaces `topbar__where`. */
	topbar?: ReactNode;
	/** Controls at the end of the topbar (notifications, account). */
	topbarEnd?: ReactNode;
	/** The signed-in user (avatar, account menu): after `topbarEnd`, or in the sidebar foot with `topbarStyle="none"` or `userPlacement="sidebar"` (vue-ecosphere's `#user` slot). */
	user?: ReactNode;
	/** The work area. */
	children?: ReactNode;
}

/**
 * AppShell — the frame every screen sits in: a fixed sidebar, a topbar, and the work area
 * between them. The brand lockup is type, not an asset: an accent tile with one letter, then
 * the product name with its qualifier muted. Collapsing to the rail is a layout state
 * (`data-rail` on `body`), not a theme. Below 1024px the sidebar becomes an off-canvas
 * drawer opened from the topbar burger.
 *
 * The topbar has four styles. `inset`, the default and the recommended one, sticks to the top:
 * transparent at rest, it lifts into a floating glass bar once the page scrolls, with a lit
 * hairline instead of a shadow. `island` does the same as a centred glass capsule, and `static`
 * is the older in-flow bar with a frosted veil. `topbarAutoHide` slides a floating bar away while
 * you scroll down and brings it back the moment you scroll up: turn it on for the pages that need
 * the room (long reading, long forms), not app-wide. `none` drops the topbar on desktop: `user` moves to the sidebar foot,
 * beside the rail button (below 1024px a slim bar keeps the burger).
 *
 * It renders three siblings (sidebar, scrim, main): `className`, `style` and other attributes
 * land on `.main`.
 */
export function EcoAppShell({
	brand = "Ecosphere",
	brandSuffix,
	brandLetter,
	where,
	sidebarLabel = "Main",
	navLabel = "Primary",
	contentTag = "main",
	topbarStyle = "inset",
	userPlacement = "auto",
	topbarAutoHide = false,
	scroller = null,
	rail: railProp,
	defaultRail = false,
	onRailChange,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	lockup,
	nav,
	sidebarFoot,
	topbar,
	topbarEnd,
	user,
	className,
	children,
	...rest
}: EcoAppShellProps) {
	const [rail, setRail] = useControllableState(railProp, defaultRail, onRailChange);
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const sidebarId = useEcoId("sidebar");
	const letter = brandLetter ?? brand.charAt(0).toUpperCase();
	const railLabel = rail ? "Expand sidebar" : "Collapse sidebar";

	const sidebarEl = useRef<HTMLElement | null>(null);
	const burgerEl = useRef<HTMLButtonElement | null>(null);
	const ownsRail = useRef(false);
	const setOpenRef = useRef(setOpen);
	setOpenRef.current = setOpen;

	/* Escape closes the drawer; one stable listener, added while it is open. */
	const onKey = useRef((e: KeyboardEvent) => {
		if (e.key === "Escape") {
			e.stopPropagation();
			setOpenRef.current(false);
		}
	}).current;

	// The rail is a body-scoped state: the stylesheet re-points --sidebar-w under body[data-rail].
	const syncRail = (on: boolean) => {
		if (typeof document === "undefined") return;
		document.body.toggleAttribute("data-rail", on);
		ownsRail.current = on;
	};
	// Mount collapsed only when asked; a shell mounting expanded leaves another shell's rail alone.
	useEffect(() => {
		if (rail) syncRail(true);
	}, []); // eslint-disable-line react-hooks/exhaustive-deps
	useWatch(rail, syncRail);

	/* A shell that mounts with the drawer open (a controlled `open` already true) still moves focus
	   into it and listens for Escape (Vue: an immediate watch). */
	useEffect(() => {
		if (!open) return;
		document.addEventListener("keydown", onKey);
		sidebarEl.current?.querySelector<HTMLElement>("a[href], button:not([disabled])")?.focus();
	}, []); // eslint-disable-line react-hooks/exhaustive-deps
	useWatch(open, (isOpen) => {
		if (isOpen) {
			document.addEventListener("keydown", onKey);
			sidebarEl.current?.querySelector<HTMLElement>("a[href], button:not([disabled])")?.focus();
		} else {
			document.removeEventListener("keydown", onKey);
			// Return focus to the burger only if it was inside the drawer.
			if (sidebarEl.current?.contains(document.activeElement)) burgerEl.current?.focus();
		}
	});

	useEffect(
		() => () => {
			document.removeEventListener("keydown", onKey);
			if (ownsRail.current) document.body.removeAttribute("data-rail");
		},
		[onKey],
	);

	/* Floating topbar: lifted once the page leaves the top; hidden while scrolling down. */
	const floating = topbarStyle === "inset" || topbarStyle === "island";
	const [lifted, setLifted] = useState(false);
	const [hidden, setHidden] = useState(false);
	const autoHideRef = useRef(topbarAutoHide);
	autoHideRef.current = topbarAutoHide;
	useEffect(() => {
		if (!topbarAutoHide) setHidden(false);
	}, [topbarAutoHide]);
	useEffect(() => {
		setLifted(false);
		setHidden(false);
		if (typeof window === "undefined" || !floating) return;
		const custom = typeof scroller === "string" ? document.querySelector<HTMLElement>(scroller) : scroller;
		const target: HTMLElement | Window = custom ?? window;
		const read = () => (target instanceof Window ? target.scrollY : target.scrollTop);
		let lastY = read();
		let frame = 0;
		setLifted(lastY > 8);
		const onFrame = () => {
			frame = 0;
			const y = read();
			const dy = y - lastY;
			setLifted(y > 8);
			if (!autoHideRef.current || y <= 8) setHidden(false);
			else if (dy > 6 && y > 160) setHidden(true);
			else if (dy < -4) setHidden(false);
			lastY = y;
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(onFrame);
		};
		target.addEventListener("scroll", onScroll, { passive: true });
		return () => {
			target.removeEventListener("scroll", onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, [floating, topbarStyle, scroller]);

	const railButton = (
		<button
			className="railbtn"
			type="button"
			data-tip={railLabel}
			aria-label={railLabel}
			aria-expanded={!rail}
			aria-controls={sidebarId}
			onClick={() => setRail(!rail)}
		>
			<EcoIcon name="arrow-left-s-line" />
		</button>
	);
	const userPlacedInSidebar = userPlacement === "sidebar" || (userPlacement === "auto" && topbarStyle === "none");
	const userInSidebar = userPlacedInSidebar && user != null && user !== false;

	/** Following a link inside the drawer closes it. */
	const onNavClick = (e: MouseEvent<HTMLElement>) => {
		if (open && (e.target as HTMLElement | null)?.closest("a")) setOpen(false);
	};

	return (
		<>
			<aside id={sidebarId} ref={sidebarEl} className={cx("sidebar", { "is-open": open, "is-rail": rail })} aria-label={sidebarLabel}>
				<div className="sidebar__brand">
					{lockup ?? (
						<span className="brand">
							<span className="brand__t" aria-hidden="true">
								{letter}
							</span>
							<span className="brand__w">
								{brand}
								{brandSuffix && (
									<>
										{" "}
										<em>{brandSuffix}</em>
									</>
								)}
							</span>
						</span>
					)}
				</div>
				<nav className="sidebar__nav" aria-label={navLabel} onClick={onNavClick}>
					{nav}
				</nav>
				<div className="sidebar__spacer"></div>
				<div className="sidebar__foot">
					{sidebarFoot}
					{userInSidebar ? (
						<div className="sidebar__me">
							<div className="sidebar__user">{user}</div>
							{railButton}
						</div>
					) : (
						railButton
					)}
				</div>
			</aside>
			<div className={cx("scrim", { "is-open": open })} aria-hidden="true" onClick={() => setOpen(false)}></div>
			<div className={cx("main", className)} {...rest}>
				<header
					className={cx("topbar", {
						[`topbar--${topbarStyle}`]: topbarStyle !== "static",
						"is-lifted": floating && lifted,
						"is-hidden": floating && hidden,
					})}
				>
					<button
						ref={burgerEl}
						className="iconbtn topbar__burger"
						type="button"
						aria-label="Open navigation"
						aria-expanded={open}
						aria-controls={sidebarId}
						onClick={() => setOpen(true)}
					>
						<EcoIcon name="menu-line" />
					</button>
					{topbar ?? <p className="topbar__where">{where}</p>}
					{topbarEnd}
					{!userPlacedInSidebar && user}
				</header>
				{contentTag === "div" ? <div className="work">{children}</div> : <main className="work">{children}</main>}
			</div>
		</>
	);
}
