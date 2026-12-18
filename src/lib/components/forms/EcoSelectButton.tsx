import { useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useNextTick } from "../../internal/forms-hooks";
import { usePopover } from "../../internal/forms-popover";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";
import type { EcoOption } from "../../types";

export interface EcoSelectButtonProps<V extends string | number = string | number>
	extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children" | "placeholder" | "aria-label"> {
	options: EcoOption<V>[];
	/** Field label. Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	error?: string;
	first?: boolean;
	disabled?: boolean;
	placeholder?: string;
	/** Accessible name of the trigger when there is no `label`. */
	"aria-label"?: string;
	/** Join between an option's label and hint in the trigger. */
	separator?: string;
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
	/** Trigger content for the chosen option (`#value`); `option` is undefined while nothing is chosen. */
	renderValue?: (scope: { option: EcoOption<V> | undefined }) => ReactNode;
	/** Content of each menu row before the tick (`#option`). */
	renderOption?: (scope: { option: EcoOption<V>; selected: boolean }) => ReactNode;
}

/**
 * SelectButton — a disclosure button opening a `Menu`, for a choice a native select cannot show:
 * "Block A · 9 rooms, 4 unassigned" is the decision, "Block A" a guess at it. It matches `input`
 * exactly, so it sits in an `fgrid` beside real inputs. The trigger shows the chosen value; the
 * label sits above it.
 */
export function EcoSelectButton<V extends string | number>({
	options,
	label,
	required,
	hint,
	error,
	first,
	disabled,
	placeholder = "Choose an option",
	"aria-label": ariaLabel,
	separator = " · ",
	value,
	defaultValue = null,
	onChange,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	renderValue,
	renderOption,
	className,
	...rest
}: EcoSelectButtonProps<V>) {
	const [model, setModel] = useControllableState<V | null>(value, defaultValue, onChange);
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);

	const autoId = useEcoId("sb");
	const labelId = `${autoId}-l`;
	const textId = `${autoId}-t`;
	const triggerId = `${autoId}-b`;
	const menuId = `${autoId}-m`;
	const describedId = `${autoId}-d`;

	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const { close } = usePopover(open, setOpen, root, trigger);
	const nextTick = useNextTick();

	const selected = options.find((o) => o.value === model);
	const text = selected ? [selected.label, selected.hint].filter(Boolean).join(separator) : placeholder;
	const hasField = !!(label || hint || error);

	const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>(".menu__opt:not(:disabled)") ?? []);

	function show(focusLast = false) {
		if (disabled) return;
		setOpen(true);
		nextTick(() => {
			const all = items();
			const on = all.find((b) => b.classList.contains("on"));
			(on ?? (focusLast ? all[all.length - 1] : all[0]))?.focus();
		});
	}

	function choose(o: EcoOption<V>) {
		if (o.disabled) return;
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
		} else if (e.key.length === 1) {
			const ch = e.key.toLowerCase();
			const j = all.findIndex((b, k) => k > i && b.textContent?.trim().toLowerCase().startsWith(ch));
			const k = j >= 0 ? j : all.findIndex((b) => b.textContent?.trim().toLowerCase().startsWith(ch));
			if (k >= 0) all[k].focus();
		}
	}

	const body = (
		<div ref={root} className="select">
			{!label && ariaLabel && (
				<span id={labelId} className="sr">
					{ariaLabel}
				</span>
			)}
			<button
				ref={trigger}
				className="selbtn"
				type="button"
				aria-haspopup="menu"
				aria-expanded={open ? "true" : "false"}
				aria-controls={menuId}
				id={!label && !ariaLabel ? triggerId : undefined}
				aria-labelledby={label || ariaLabel ? `${labelId} ${textId}` : undefined}
				aria-describedby={error || hint ? describedId : undefined}
				aria-invalid={error ? "true" : undefined}
				data-placeholder={selected ? undefined : ""}
				disabled={disabled}
				onClick={() => (open ? close() : show())}
				onKeyDown={onTriggerKey}
			>
				<span id={textId}>{renderValue ? renderValue({ option: selected }) : text}</span>
				<svg className="selbtn__c" viewBox="0 0 24 24" aria-hidden="true">
					<path d="m6 9 6 6 6-6" />
				</svg>
			</button>
			<div
				id={menuId}
				ref={menu}
				className={cx("menu menu--select", { "is-open": open })}
				role="menu"
				aria-labelledby={label ? labelId : ariaLabel ? undefined : triggerId}
				aria-label={label ? undefined : ariaLabel}
				onKeyDown={onMenuKey}
			>
				<div className="menu__list">
					{options.map((o) => (
						<button
							key={String(o.value)}
							className={cx("menu__opt", { on: o.value === model })}
							type="button"
							role="menuitemradio"
							aria-checked={o.value === model ? "true" : "false"}
							disabled={o.disabled}
							tabIndex={-1}
							onClick={() => choose(o)}
						>
							{renderOption ? (
								renderOption({ option: o, selected: o.value === model })
							) : (
								<>
									<span className="lbl">{o.label}</span>
									{o.hint && <span className="menu__n">{o.hint}</span>}
									{o.count != null && <span className="menu__n">{o.count}</span>}
								</>
							)}
							<i className="tick ri-check-line" aria-hidden="true"></i>
						</button>
					))}
				</div>
			</div>
		</div>
	);

	if (hasField)
		return (
			<EcoField className={className} {...rest} label={label} required={required} hint={hint} error={error} first={first} labelId={labelId} describedId={describedId}>
				{body}
			</EcoField>
		);
	return (
		<div className={className} {...rest}>
			{body}
		</div>
	);
}
