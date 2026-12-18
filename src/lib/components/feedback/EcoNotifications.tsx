import { Fragment, useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useOutsideClick, useViewportFit } from "../../internal/overlay";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoIcon } from "../general/EcoIcon";
import type { EcoNotification, EcoNotificationTab } from "./types";

/** Props to spread on your own trigger (`{...attrs}`). */
export interface EcoNotificationsTriggerAttrs {
	"aria-haspopup": "dialog";
	"aria-expanded": "true" | "false";
	"aria-controls": string;
	onClick: () => void;
}

/** What `renderTrigger` receives. */
export interface EcoNotificationsTriggerScope {
	attrs: EcoNotificationsTriggerAttrs;
	open: boolean;
	toggle: () => void;
}

export interface EcoNotificationsProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "onSelect" | "children"> {
	items: EcoNotification[];
	/** One tab per category. Use the key `all` for the grouped overview. Omit for no tab row. */
	tabs?: EcoNotificationTab[];
	title?: string;
	markAllLabel?: string;
	/** Footer link label (calls `onViewAll`). Empty string hides the footer. */
	viewAllLabel?: string;
	/** Accessible name of the bell button. */
	bellLabel?: string;
	/** Whether the popover is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** Key of the selected tab (controlled; v-model:tab). */
	tab?: string;
	defaultTab?: string;
	onTabChange?: (tab: string) => void;
	/** A row was clicked. */
	onSelect?: (item: EcoNotification) => void;
	/** "Mark all as read" was pressed. */
	onMarkAll?: () => void;
	/** The footer link was pressed. */
	onViewAll?: () => void;
	/** Replaces the bell icon button (the `#trigger` slot): spread `attrs` on it. */
	renderTrigger?: (scope: EcoNotificationsTriggerScope) => ReactNode;
	/** Content for a tab with no rows (the `#empty` slot). */
	renderEmpty?: (scope: { tab: string }) => ReactNode;
}

const ICONS: Record<NonNullable<EcoNotification["kind"]>, string> = {
	reply: "reply-line",
	fup: "time-line",
	err: "error-warning-line",
	sys: "settings-3-line",
};

interface Group {
	heading?: string;
	rows: EcoNotification[];
}

const NO_TABS: EcoNotificationTab[] = [];

/**
 * Notifications — the popover under the bell: a heading with "Mark all as read", a tab per
 * category, rows (`nrow`) grouped under section labels, and a footer link to the full list.
 * Opens from its own bell icon button (or `renderTrigger`), closes on Escape and outside click.
 */
export function EcoNotifications({
	items,
	tabs = NO_TABS,
	title = "Notifications",
	markAllLabel = "Mark all as read",
	viewAllLabel = "View all notifications",
	bellLabel = "Notifications",
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	tab: tabProp,
	defaultTab = "all",
	onTabChange,
	onSelect,
	onMarkAll,
	onViewAll,
	renderTrigger,
	renderEmpty,
	className,
	style,
	onKeyDown,
	...rest
}: EcoNotificationsProps) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const [tab, setTab] = useControllableState(tabProp, defaultTab, onTabChange);

	const root = useRef<HTMLDivElement>(null);
	const panelEl = useRef<HTMLDivElement>(null);
	const bell = useRef<HTMLButtonElement>(null);
	const baseId = useEcoId("notif");
	const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
	/* Move focus into the panel once it has rendered open (Vue: nextTick). */
	const [focusReq, setFocusReq] = useState<object | null>(null);

	const hasUnread = items.some((n) => n.unread);

	/** Rows for a tab, grouped: by category on `all`, by `section` inside a category tab. */
	const groups = (key: string): Group[] => {
		const rows = key === "all" || !tabs.length ? items : items.filter((n) => n.category === key);
		const by = key === "all" ? (n: EcoNotification) => n.category : (n: EcoNotification) => n.section;
		const out: Group[] = [];
		for (const n of rows) {
			const h = by(n);
			const last = out[out.length - 1];
			if (last && last.heading === h) last.rows.push(n);
			else out.push({ heading: h, rows: [n] });
		}
		return out;
	};

	const labelFor = (key: string) => tabs.find((t) => t.key === key)?.label ?? key;
	/** On `all`, section headings are the category's tab label. */
	const headingText = (key: string, h?: string) => (key === "all" && h ? labelFor(h) : h);

	const panels = tabs.length ? tabs.map((t) => t.key) : ["all"];

	const close = (restore = true) => {
		if (!open) return;
		setOpen(false);
		if (restore) trigger()?.focus();
	};
	/** The opener: the default bell, or the element `renderTrigger` spread `attrs` on. */
	const trigger = () =>
		bell.current ?? root.current?.querySelector<HTMLElement>(`[aria-controls="${baseId}-pop"]`) ?? null;
	const toggle = () => {
		const next = !open;
		setOpen(next);
		if (next) setFocusReq({});
	};

	useEffect(() => {
		if (!focusReq || !open) return;
		panelEl.current?.querySelector<HTMLElement>(".tab.is-active, .nrow")?.focus();
	}, [focusReq]);

	const onRootKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			close();
		}
		onKeyDown?.(e);
	};

	const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
		const n = tabs.length;
		let j = -1;
		if (e.key === "ArrowRight") j = (i + 1) % n;
		else if (e.key === "ArrowLeft") j = (i - 1 + n) % n;
		else if (e.key === "Home") j = 0;
		else if (e.key === "End") j = n - 1;
		if (j < 0) return;
		e.preventDefault();
		setTab(tabs[j].key);
		tabRefs.current[j]?.focus();
	};

	useOutsideClick(open, root, () => close(false));
	useViewportFit(open, root);

	const attrs: EcoNotificationsTriggerAttrs = {
		"aria-haspopup": "dialog",
		"aria-expanded": open ? "true" : "false",
		"aria-controls": `${baseId}-pop`,
		onClick: toggle,
	};

	return (
		<div ref={root} className={cx("topbar__pop", className)} style={{ display: "inline-block", ...style }} onKeyDown={onRootKeyDown} {...rest}>
			{renderTrigger ? (
				renderTrigger({ attrs, open, toggle })
			) : (
				<button ref={bell} className="iconbtn" type="button" aria-label={bellLabel} {...attrs}>
					<i className="ri-notification-3-line" aria-hidden="true"></i>
					{hasUnread && <span className="iconbtn__dot" aria-hidden="true"></span>}
				</button>
			)}
			<div id={`${baseId}-pop`} ref={panelEl} className={cx("notif", { "is-open": open })} role="dialog" aria-label={title}>
				<div className="notif__head">
					<h2 className="notif__t">{title}</h2>
					{markAllLabel && (
						<button className="link" type="button" onClick={() => onMarkAll?.()}>
							{markAllLabel}
						</button>
					)}
				</div>
				{tabs.length > 0 && (
					<div className="tabs" role="tablist" aria-label="Notification categories">
						{tabs.map((t, i) => (
							<button
								id={`${baseId}-${t.key}-t`}
								key={t.key}
								ref={(el) => {
									tabRefs.current[i] = el;
								}}
								className={cx("tab", { "is-active": tab === t.key })}
								type="button"
								role="tab"
								aria-selected={tab === t.key ? "true" : "false"}
								aria-controls={`${baseId}-${t.key}`}
								tabIndex={tab === t.key ? 0 : -1}
								onClick={() => setTab(t.key)}
								onKeyDown={(e) => onTabKeyDown(e, i)}
							>
								{t.label}
								{t.count != null && <span className="tab__n">{t.count}</span>}
							</button>
						))}
					</div>
				)}
				<div className="notif__body">
					{panels.map((key) => {
						const gs = groups(key);
						return (
							<div
								id={`${baseId}-${key}`}
								key={key}
								className="notif__panel"
								role={tabs.length ? "tabpanel" : undefined}
								aria-labelledby={tabs.length ? `${baseId}-${key}-t` : undefined}
								hidden={tabs.length ? tab !== key : undefined}
							>
								{gs.map((g, gi) => (
									<Fragment key={gi}>
										{g.heading && <p className="notif__sec">{headingText(key, g.heading)}</p>}
										{g.rows.map((n) => (
											<button key={n.id} className="nrow" type="button" onClick={() => onSelect?.(n)}>
												<span className={cx("nrow__ico", `nrow__ico--${n.kind ?? "sys"}`)} aria-hidden="true">
													<EcoIcon name={n.icon ?? ICONS[n.kind ?? "sys"]} />
												</span>
												<span className="nrow__b">
													<span className="nrow__t">{n.title}</span>
													{n.text && <span className="nrow__h">{n.text}</span>}
													{n.date && <span className="nrow__d">{n.date}</span>}
												</span>
												{n.unread && <span className="nrow__unread" role="img" aria-label="Unread"></span>}
											</button>
										))}
									</Fragment>
								))}
								{!gs.length && renderEmpty?.({ tab: key })}
							</div>
						);
					})}
				</div>
				{viewAllLabel && (
					<div className="notif__foot">
						<button className="link" type="button" onClick={() => onViewAll?.()}>
							{viewAllLabel}{" "}
							<i className="arr ri-arrow-right-line" aria-hidden="true"></i>
						</button>
					</div>
				)}
			</div>
		</div>
	);
}
