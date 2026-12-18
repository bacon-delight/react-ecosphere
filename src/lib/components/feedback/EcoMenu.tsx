import {
	forwardRef,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactNode,
} from "react";
import { cx } from "../../internal/cx";
import { focusables, moveFocus, useOutsideClick, useViewportFit } from "../../internal/overlay";
import { useControllableState } from "../../internal/useControllableState";
import { hasNode, isText } from "../../internal/feedback-node";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoIcon } from "../general/EcoIcon";
import type { EcoMenuItem } from "./types";

type MenuValue = string | number;

/** Props to spread on your trigger button (`{...attrs}`). */
export interface EcoMenuTriggerAttrs {
	id: string;
	"aria-haspopup": "menu";
	"aria-expanded": "true" | "false";
	"aria-controls": string;
	onClick: () => void;
	onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/** What `renderTrigger` receives. */
export interface EcoMenuTriggerScope {
	attrs: EcoMenuTriggerAttrs;
	open: boolean;
	toggle: () => void;
}

/** What a function child and `renderFoot` receive. */
export interface EcoMenuScope {
	/** Close the menu; focus returns to the trigger unless `restore` is false. */
	close: (restore?: boolean) => void;
}

/** The methods on an `EcoMenu` ref. */
export interface EcoMenuHandle {
	/** Open, and move focus to the first (or last) entry, or nowhere. */
	show: (focus?: "first" | "last" | "none") => void;
	/** Close; focus returns to the trigger unless `restore` is false. */
	close: (restore?: boolean) => void;
	toggle: () => void;
}

export interface EcoMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect" | "defaultChecked" | "children"> {
	/** Entries; or use `children` for hand-written `menu__opt` buttons. */
	items?: EcoMenuItem[];
	/** Align to the trigger's right edge (`menu--right`). */
	align?: "left" | "right";
	/** 320px wide (`menu--wide`). */
	wide?: boolean;
	/** Long checklist that scrolls under a fixed `menu__foot` (`menu--scroll`). */
	scroll?: boolean;
	/**
	 * Uppercase caption at the top: a label renders `menu__head`; any other node replaces it (the
	 * `#head` slot, e.g. a `menu__who` block).
	 */
	head?: ReactNode;
	/** Accessible name when the trigger does not label the menu. */
	label?: string;
	/** Whether the menu is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** Values of the checked `checkbox` entries (controlled; v-model:checked). */
	checked?: MenuValue[];
	defaultChecked?: MenuValue[];
	onCheckedChange?: (checked: MenuValue[]) => void;
	/** Value of the chosen `radio` entry (controlled; v-model:selected). */
	selected?: MenuValue;
	defaultSelected?: MenuValue;
	onSelectedChange?: (selected: MenuValue | undefined) => void;
	/** An entry was chosen. */
	onSelect?: (item: EcoMenuItem) => void;
	/** The control that opens the menu (the `#trigger` slot): spread `attrs` on it. */
	renderTrigger?: (scope: EcoMenuTriggerScope) => ReactNode;
	/** `menu__foot` content (split layout unless `scroll`). */
	renderFoot?: (scope: EcoMenuScope) => ReactNode;
	/** Hand-written entries after `items`, or a function of `{ close }`. */
	children?: ReactNode | ((scope: EcoMenuScope) => ReactNode);
}

const NONE: MenuValue[] = [];

/**
 * Menu — a popup list anchored to the control that opened it: actions, a checklist,
 * a single choice with a tick, or a long checklist that scrolls under a fixed footer.
 * Actions close the menu; checklist entries toggle without closing. A menu is never the
 * only way to reach something the page needs often.
 */
export const EcoMenu = forwardRef<EcoMenuHandle, EcoMenuProps>(function EcoMenu(
	{
		items = NONE as EcoMenuItem[],
		align = "left",
		wide = false,
		scroll = false,
		head,
		label,
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		checked: checkedProp,
		defaultChecked = NONE,
		onCheckedChange,
		selected: selectedProp,
		defaultSelected,
		onSelectedChange,
		onSelect,
		renderTrigger,
		renderFoot,
		children,
		style,
		...rest
	},
	ref,
) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const [checked, setChecked] = useControllableState(checkedProp, defaultChecked, onCheckedChange);
	const [selected, setSelected] = useControllableState<MenuValue | undefined>(selectedProp, defaultSelected, onSelectedChange);

	const root = useRef<HTMLDivElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const menuId = useEcoId("menu");
	const triggerId = useEcoId("menu-trigger");
	/* Where to move focus once the opened menu has rendered (Vue: nextTick). */
	const [focusReq, setFocusReq] = useState<{ where: "first" | "last" } | null>(null);

	const valueOf = (it: EcoMenuItem) => it.value ?? it.label ?? "";
	const isOn = (it: EcoMenuItem) =>
		it.type === "checkbox" ? checked.includes(valueOf(it)) : it.type === "radio" ? selected === valueOf(it) : false;

	/** A single-choice menu (radio entries with a tick) is the artifact's `rangemenu`: ticks sit at the right edge. */
	const isRange = items.some((it) => it.type === "radio");

	const options = (): HTMLElement[] =>
		menu.current ? focusables(menu.current).filter((el) => el.classList.contains("menu__opt")) : [];

	const triggerEl = () => root.current?.querySelector<HTMLElement>(`[aria-controls="${menuId}"]`) ?? null;

	const show = (focus: "first" | "last" | "none" = "first") => {
		setOpen(true);
		if (focus === "none") return;
		setFocusReq({ where: focus });
	};

	useEffect(() => {
		if (!focusReq || !open) return;
		const list = options();
		(focusReq.where === "last" ? list[list.length - 1] : list[0])?.focus();
	}, [focusReq]);

	const close = (restore = true) => {
		if (!open) return;
		setOpen(false);
		if (restore) triggerEl()?.focus();
	};

	const toggle = () => {
		if (open) close();
		else show();
	};

	const choose = (it: EcoMenuItem) => {
		if (it.disabled) return;
		if (it.type === "checkbox") {
			const v = valueOf(it);
			setChecked((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));
			onSelect?.(it);
			return;
		}
		if (it.type === "radio") setSelected(valueOf(it));
		onSelect?.(it);
		close();
	};

	const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			close();
			return;
		}
		if (e.key === "Tab") {
			close(false);
			return;
		}
		const target = e.target as HTMLElement;
		if (target.tagName === "INPUT" && (e.key === "Home" || e.key === "End")) return;
		if (moveFocus(options(), e.key)) e.preventDefault();
	};

	const onTriggerKeyDown = (e: KeyboardEvent<HTMLElement>) => {
		if (e.key === "ArrowDown") {
			e.preventDefault();
			show("first");
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			show("last");
		}
	};

	useOutsideClick(open, root, () => close(false));
	useViewportFit(open, root);
	useImperativeHandle(ref, () => ({ show, close, toggle }));

	const attrs: EcoMenuTriggerAttrs = {
		id: triggerId,
		"aria-haspopup": "menu",
		"aria-expanded": open ? "true" : "false",
		"aria-controls": menuId,
		onClick: toggle,
		onKeyDown: onTriggerKeyDown,
	};

	/** The `items` prop rendered as the artifact's entries. */
	const entries = items.map((it, i) => {
		if (it.type === "separator") return <div key={i} className="menu__sep" role="separator"></div>;
		if (it.type === "head")
			return (
				<p key={i} className="menu__head">
					{it.label}
				</p>
			);
		const base = { type: "button" as const, disabled: it.disabled, tabIndex: -1, onClick: () => choose(it) };
		if (it.type === "checkbox") {
			const on = isOn(it);
			return (
				<button key={i} {...base} className={cx("menu__opt", { on })} role="menuitemcheckbox" aria-checked={on ? "true" : "false"}>
					<span className="check" aria-hidden="true">
						<i className="ri-check-line"></i>
					</span>
					<span className="lbl">{it.label}</span>
				</button>
			);
		}
		if (it.type === "radio") {
			const on = isOn(it);
			return (
				<button key={i} {...base} className={cx("menu__opt", { on })} role="menuitemradio" aria-checked={on ? "true" : "false"}>
					{it.label}
					<i className="tick ri-check-line" aria-hidden="true"></i>
				</button>
			);
		}
		return (
			<button key={i} {...base} className={cx("menu__opt", { "menu__opt--danger": it.danger })} role="menuitem">
				{it.icon ? <EcoIcon name={it.icon} /> : null}
				<span className="lbl">{it.label}</span>
			</button>
		);
	});

	const own = typeof children === "function" ? children({ close }) : children;

	return (
		<div ref={root} style={{ position: "relative", display: "inline-block", ...style }} {...rest}>
			{renderTrigger?.({ attrs, open, toggle })}
			<div
				id={menuId}
				ref={menu}
				className={cx("menu", {
					rangemenu: isRange,
					"menu--right": align === "right",
					"menu--wide": wide,
					"menu--scroll": scroll,
					"is-open": open,
				})}
				role="menu"
				aria-label={label}
				aria-labelledby={label || !renderTrigger ? undefined : triggerId}
				onKeyDown={onMenuKeyDown}
			>
				{hasNode(head) && (isText(head) ? <p className="menu__head">{head}</p> : head)}
				{scroll ? (
					<div className="menu__scroll">
						{entries}
						{own}
					</div>
				) : (
					<>
						{entries}
						{own}
					</>
				)}
				{renderFoot && <div className={cx("menu__foot", { "menu__foot--split": !scroll })}>{renderFoot({ close })}</div>}
			</div>
		</div>
	);
});
