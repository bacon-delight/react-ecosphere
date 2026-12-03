import { useRef, type HTMLAttributes, type KeyboardEvent } from "react";
import { cx } from "../../internal/cx";
import { useNextTick } from "../../internal/forms-hooks";
import { usePopover } from "../../internal/forms-popover";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoOption } from "../../types";

export interface EcoCycleSelectProps<V extends string | number = string | number>
	extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children"> {
	options: EcoOption<V>[];
	/** The scope's key, e.g. "Cycle", "Term", "Year". */
	label: string;
	disabled?: boolean;
	/** The chosen value, or `null` (controlled; v-model). */
	value?: V | null;
	/** Initial value when uncontrolled. */
	defaultValue?: V | null;
	/** A value was chosen. */
	onChange?: (value: V | null) => void;
	/** Whether the menu is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
}

/**
 * CycleSelect — the header control that says which cycle, year or term the whole screen shows.
 * The key sits inside the button in small caps ("Cycle 2027–28"), so it reads as a statement
 * about the page, not a filter. It opens a `Menu` widened by `cycmenu`. Put it first in `pacts`.
 */
export function EcoCycleSelect<V extends string | number>({
	options,
	label,
	disabled,
	value,
	defaultValue = null,
	onChange,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	className,
	...rest
}: EcoCycleSelectProps<V>) {
	const [model, setModel] = useControllableState<V | null>(value, defaultValue, onChange);
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);

	const menuId = useEcoId("cyc");
	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const { close } = usePopover(open, setOpen, root, trigger);
	const nextTick = useNextTick();

	const selected = options.find((o) => o.value === model);

	const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>(".menu__opt:not(:disabled)") ?? []);

	function show(focusLast = false) {
		if (disabled) return;
		setOpen(true);
		nextTick(() => {
			const all = items();
			const i = options.filter((o) => !o.disabled).findIndex((o) => o.value === model);
			(i >= 0 ? all[i] : focusLast ? all[all.length - 1] : all[0])?.focus();
		});
	}

	function choose(o: EcoOption<V>) {
		setModel(o.value);
		close();
	}

	function onTriggerKey(e: KeyboardEvent<HTMLButtonElement>) {
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			show(e.key === "ArrowUp");
		}
	}

	function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
		const all = items();
		const i = all.indexOf(document.activeElement as HTMLButtonElement);
		const n = all.length;
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			all[(i + (e.key === "ArrowDown" ? 1 : -1) + n) % n]?.focus();
		} else if (e.key === "Home" || e.key === "End") {
			e.preventDefault();
			(e.key === "Home" ? all[0] : all[n - 1])?.focus();
		} else if (e.key === "Escape") {
			e.preventDefault();
			close();
		} else if (e.key === "Tab") {
			close(false);
		}
	}

	return (
		<div ref={root} className={cx("cycsel", className)} {...rest}>
			<button
				ref={trigger}
				className="cycbtn"
				type="button"
				aria-haspopup="menu"
				aria-expanded={open ? "true" : "false"}
				aria-controls={menuId}
				disabled={disabled}
				onClick={() => (open ? close() : show())}
				onKeyDown={onTriggerKey}
			>
				<span className="cycbtn__k">{label}</span>
				<span>{selected?.label}</span>
				<svg className="cycbtn__c" viewBox="0 0 24 24" aria-hidden="true">
					<path d="m6 9 6 6 6-6" />
				</svg>
			</button>
			<div
				id={menuId}
				ref={menu}
				className="menu cycmenu"
				data-open={open ? "" : undefined}
				role="menu"
				aria-label={label}
				style={{ position: "absolute", top: "46px", left: 0 }}
				onKeyDown={onMenuKey}
			>
				{options.map((o) => (
					<button
						key={String(o.value)}
						className="menu__opt"
						type="button"
						role="menuitemradio"
						aria-checked={o.value === model ? "true" : "false"}
						disabled={o.disabled}
						tabIndex={-1}
						onClick={() => choose(o)}
					>
						<span className="menu__n">{o.label}</span>
						{o.value === model && <i className="ri-check-line" aria-hidden="true"></i>}
					</button>
				))}
			</div>
		</div>
	);
}
