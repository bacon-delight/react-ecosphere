import { useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoIcon } from "../general/EcoIcon";
import type { EcoTabItem } from "./types";

/** Scope of a tab panel renderer. */
export interface EcoTabPanelScope {
	item: EcoTabItem;
}

export type EcoTabPanelRender = (scope: EcoTabPanelScope) => ReactNode;

export interface EcoTabsProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "onChange" | "defaultValue"> {
	items: EcoTabItem[];
	/** `page` for the screen's main views (`tabs--page`); `section` shares the width equally. */
	size?: "page" | "section";
	/** Accessible name of the row, e.g. "Views". */
	label?: string;
	/** Key of the active tab (controlled; v-model). Defaults to the first enabled tab. */
	value?: string;
	defaultValue?: string;
	/** A tab was chosen (click, arrows, Home / End). */
	onChange?: (key: string) => void;
	/**
	 * The `tabpanel` under the row, for the active tab: one function for every tab (`#panel`), or
	 * a record of functions keyed by tab key (`#panel-<key>`). Without it no panel renders.
	 */
	renderPanel?: EcoTabPanelRender | Record<string, EcoTabPanelRender>;
}

/**
 * Tabs — a row of views of one thing, the active one underlined in `--accent`: page tabs across
 * the top of a screen (`size="page"`), or section tabs inside a card or drawer. When every tab has
 * an `href` the row renders as links (`nav.tabs`, `aria-current`), for views worth a URL;
 * otherwise it is a `tablist` that switches content in place with arrow keys.
 * A count goes in `tab__n`; one that asks for attention (`notify`) is `badge--notification`.
 * `className` and other attributes land on the row, not the panel.
 */
export function EcoTabs({ items, size = "section", label, value, defaultValue, onChange, renderPanel, className, ...rest }: EcoTabsProps) {
	const [active, setActive] = useControllableState<string | undefined>(value, defaultValue, onChange as (v: string | undefined) => void);
	const base = useEcoId("tabs");
	const tabEls = useRef<(HTMLElement | null)[]>([]);

	const asLinks = items.length > 0 && items.every((t) => !!t.href);
	const current = active ?? items.find((t) => !t.disabled)?.key;
	const tabId = (k: string) => `${base}-tab-${k}`;
	const panelId = (k: string) => `${base}-panel-${k}`;

	const panelFor = (t: EcoTabItem): EcoTabPanelRender | undefined =>
		typeof renderPanel === "function" ? renderPanel : renderPanel?.[t.key];
	const hasPanel = typeof renderPanel === "function" || items.some((t) => !!panelFor(t));

	const select = (t: EcoTabItem) => {
		if (t.disabled || t.key === current) return;
		setActive(t.key);
	};

	const onKeydown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
		const enabled = items.map((t, j) => (t.disabled ? -1 : j)).filter((j) => j >= 0);
		const pos = enabled.indexOf(i);
		let next: number | undefined = -1;
		if (e.key === "ArrowRight") next = enabled[(pos + 1) % enabled.length];
		else if (e.key === "ArrowLeft") next = enabled[(pos - 1 + enabled.length) % enabled.length];
		else if (e.key === "Home") next = enabled[0];
		else if (e.key === "End") next = enabled[enabled.length - 1];
		if (next == null || next < 0) return;
		e.preventDefault();
		select(items[next]);
		tabEls.current[next]?.focus();
	};

	const content = (t: EcoTabItem) => (
		<>
			{t.icon && <EcoIcon name={t.icon} />}
			{t.label}
			{t.count != null && t.notify ? (
				<span className="badge badge--notification">{t.count}</span>
			) : t.count != null ? (
				<span className="tab__n">{t.count}</span>
			) : null}
		</>
	);

	const classes = cx("tabs", { "tabs--page": size === "page" }, className);
	const row = asLinks ? (
		<nav {...rest} className={classes} aria-label={label}>
			{items.map((t) => (
				<a
					key={t.key}
					className={cx("tab", { "is-active": t.key === current })}
					href={t.href}
					aria-current={t.key === current ? "page" : undefined}
					onClick={() => select(t)}
				>
					{content(t)}
				</a>
			))}
		</nav>
	) : (
		<div {...rest} className={classes} role="tablist" aria-label={label}>
			{items.map((t, i) => (
				<button
					key={t.key}
					ref={(el) => {
						tabEls.current[i] = el;
					}}
					id={tabId(t.key)}
					className={cx("tab", { "is-active": t.key === current })}
					role="tab"
					type="button"
					aria-selected={t.key === current ? "true" : "false"}
					aria-controls={hasPanel ? panelId(t.key) : undefined}
					tabIndex={t.key === current ? 0 : -1}
					disabled={t.disabled}
					onClick={() => select(t)}
					onKeyDown={(e) => onKeydown(e, i)}
				>
					{content(t)}
				</button>
			))}
		</div>
	);

	const activeItem = hasPanel ? items.find((t) => t.key === current) : undefined;
	return (
		<>
			{row}
			{activeItem && (
				<div
					id={asLinks ? undefined : panelId(activeItem.key)}
					className="tabpanel"
					role={asLinks ? undefined : "tabpanel"}
					aria-labelledby={asLinks ? undefined : tabId(activeItem.key)}
					tabIndex={asLinks ? undefined : 0}
				>
					{panelFor(activeItem)?.({ item: activeItem })}
				</div>
			)}
		</>
	);
}
