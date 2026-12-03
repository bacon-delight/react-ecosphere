import { forwardRef, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useNextTick } from "../../internal/forms-hooks";
import { usePopover } from "../../internal/forms-popover";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";
import type { EcoDialCode } from "./types";

export interface EcoPhoneFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children" | "id" | "placeholder"> {
	/** Field label. Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	error?: string;
	invalid?: boolean;
	first?: boolean;
	disabled?: boolean;
	/** Id of the number input; generated when omitted. */
	id?: string;
	placeholder?: string;
	/** Dial codes offered in the menu. Without them the code is shown but not changeable. */
	codes?: EcoDialCode[];
	numberLabel?: string;
	/** The number as typed (controlled; v-model). */
	value?: string;
	/** Initial number when uncontrolled. */
	defaultValue?: string;
	/** The number changed (receives the value, not the event). */
	onChange?: (value: string) => void;
	/** The dial code (controlled; v-model:code). */
	code?: string;
	/** Initial dial code when uncontrolled. */
	defaultCode?: string;
	/** The dial code changed. */
	onCodeChange?: (code: string) => void;
}

const NO_CODES: EcoDialCode[] = [];

/**
 * PhoneField — a dial code and a number in one box: one border, one focus ring. The number keeps
 * its formatting as typed. On an invalid number the whole `phonefield` turns, and the error says
 * what a valid number looks like in that country.
 * `value` is the number, `code` the dial code; `codes` fills the dial-code menu. The ref goes to
 * the number `<input>`; other attributes to the field.
 * Without `codes` the dial code is plain text (not a button, not in the tab order) and the number
 * is described by it, so a fixed code is read out but never offered as a control that does nothing.
 */
export const EcoPhoneField = forwardRef<HTMLInputElement, EcoPhoneFieldProps>(function EcoPhoneField(
	{
		label,
		required,
		hint,
		error,
		invalid,
		first,
		disabled,
		id,
		placeholder,
		codes = NO_CODES,
		numberLabel = "Phone number",
		value,
		defaultValue = "",
		onChange,
		code: codeProp,
		defaultCode = "+1",
		onCodeChange,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const [code, setCode] = useControllableState(codeProp, defaultCode, onCodeChange);

	const autoId = useEcoId("ph");
	const inputId = id ?? autoId;
	const describedId = `${autoId}-d`;
	const menuId = `${autoId}-m`;
	const codeId = `${autoId}-cc`;
	const isInvalid = invalid || !!error;
	/* With no codes to choose from the dial code is fixed: text, not a trigger. */
	const fixed = !codes.length;
	const describedBy = [fixed ? codeId : null, error || hint ? describedId : null].filter(Boolean).join(" ") || undefined;

	const [open, setOpen] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const { close } = usePopover(open, setOpen, root, trigger);
	const nextTick = useNextTick();

	const items = () => Array.from(menu.current?.querySelectorAll<HTMLButtonElement>(".menu__opt") ?? []);

	function toggle() {
		if (!codes.length || disabled) return;
		if (open) {
			setOpen(false);
			return;
		}
		setOpen(true);
		nextTick(() => {
			const all = items();
			(all.find((b) => b.classList.contains("on")) ?? all[0])?.focus();
		});
	}

	function pick(c: EcoDialCode) {
		setCode(c.code);
		close();
	}

	function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
		const all = items();
		const i = all.indexOf(document.activeElement as HTMLButtonElement);
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			const n = all.length;
			all[(i + (e.key === "ArrowDown" ? 1 : -1) + n) % n]?.focus();
		} else if (e.key === "Home" || e.key === "End") {
			e.preventDefault();
			(e.key === "Home" ? all[0] : all[all.length - 1])?.focus();
		} else if (e.key === "Escape") {
			e.preventDefault();
			close();
		} else if (e.key === "Tab") {
			close(false);
		}
	}

	function onTriggerKey(e: KeyboardEvent<HTMLButtonElement>) {
		if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
			e.preventDefault();
			toggle();
		}
	}

	return (
		<EcoField {...rest} label={label} required={required} hint={hint} error={error} first={first} htmlFor={inputId} describedId={describedId}>
			<div ref={root} style={{ position: "relative" }}>
				<span className="phonefield" aria-invalid={isInvalid ? "true" : undefined}>
					{fixed ? (
						<span id={codeId} className="phonefield__cc phonefield__cc--fixed">
							{code}
						</span>
					) : (
						<button
							ref={trigger}
							className="phonefield__cc"
							type="button"
							aria-haspopup="menu"
							aria-expanded={open ? "true" : "false"}
							aria-controls={menuId}
							aria-label={`Dial code, currently ${code}`}
							disabled={disabled}
							onClick={toggle}
							onKeyDown={onTriggerKey}
						>
							{code}
							<i className="ri-arrow-down-s-line" aria-hidden="true"></i>
						</button>
					)}
					<span className="phonefield__sep" aria-hidden="true"></span>
					<input
						ref={ref}
						id={inputId}
						value={model}
						onChange={(e) => setModel(e.target.value)}
						className="phonefield__in"
						type="tel"
						inputMode="tel"
						autoComplete="tel"
						placeholder={placeholder}
						disabled={disabled}
						aria-label={label ? undefined : numberLabel}
						aria-invalid={isInvalid ? "true" : undefined}
						aria-describedby={describedBy}
					/>
				</span>
				{codes.length > 0 && (
					<div id={menuId} ref={menu} className={cx("menu", { "is-open": open })} role="menu" aria-label="Dial codes" onKeyDown={onMenuKey}>
						<div className="menu__list">
							{codes.map((c) => (
								<button
									key={c.code + (c.label ?? "")}
									className={cx("menu__opt", { on: c.code === code })}
									type="button"
									role="menuitemradio"
									aria-checked={c.code === code ? "true" : "false"}
									tabIndex={-1}
									onClick={() => pick(c)}
								>
									<span className="lbl">{c.label ?? c.code}</span>
									{c.label && <span className="menu__n">{c.code}</span>}
									<i className="tick ri-check-line" aria-hidden="true"></i>
								</button>
							))}
						</div>
					</div>
				)}
			</div>
		</EcoField>
	);
});
