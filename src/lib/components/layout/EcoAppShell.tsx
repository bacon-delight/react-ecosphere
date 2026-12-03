import { useEffect, useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";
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
				</div>
			</aside>
			<div className={cx("scrim", { "is-open": open })} aria-hidden="true" onClick={() => setOpen(false)}></div>
			<div className={cx("main", className)} {...rest}>
				<header className="topbar">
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
				</header>
				{contentTag === "div" ? <div className="work">{children}</div> : <main className="work">{children}</main>}
			</div>
		</>
	);
}
