import { forwardRef, useImperativeHandle, useRef, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";

export interface EcoSearchFieldProps
	extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "defaultValue" | "value" | "children" | "type" | "placeholder" | "disabled"> {
	variant?: "search" | "finder";
	placeholder?: string;
	/** Accessible name of the input. */
	label?: string;
	clearLabel?: string;
	/** Finder only: show the filter button. */
	filter?: boolean;
	/** Finder only: a filter is applied (`filb is-on`). */
	filterActive?: boolean;
	filterLabel?: string;
	/** Finder only: the filter menu is open (`aria-expanded`). */
	filterOpen?: boolean;
	disabled?: boolean;
	/** Finder only: replaces the filter button, e.g. with a menu trigger (vue-ecosphere's `#filter` slot). */
	filterButton?: ReactNode;
	/** The query (controlled; v-model). */
	value?: string;
	/** Initial query when uncontrolled. */
	defaultValue?: string;
	/** The query changed (receives the value, not the event). */
	onChange?: (value: string) => void;
	/** Enter in the field. */
	onSearch?: (value: string) => void;
	/** The clear button (or Escape) emptied the field. */
	onClear?: () => void;
	/** The filter button was pressed. */
	onFilter?: () => void;
}

/**
 * SearchField — `search` is the full-width page bar; `finder` is the compact one that sits in a
 * toolbar and carries its own filter button. The clear button shows only while there is a value.
 * Enter calls `onSearch`; Escape clears. The ref goes to the `<input>`. Other attributes (id, role,
 * aria-*, handlers) go to the `<input>` too, so the field can be the input of a combobox;
 * `className` and `style` stay on the wrapper. An `onKeyDown` you pass runs first: call
 * `preventDefault()` to keep Enter or Escape for yourself.
 */
export const EcoSearchField = forwardRef<HTMLInputElement, EcoSearchFieldProps>(function EcoSearchField(
	{
		variant = "search",
		placeholder,
		label,
		clearLabel = "Clear search",
		filter = true,
		filterActive,
		filterLabel = "Filter",
		filterOpen,
		disabled,
		filterButton,
		value,
		defaultValue = "",
		onChange,
		onSearch,
		onClear,
		onFilter,
		className,
		style,
		onKeyDown,
		...rest
	},
	ref,
) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const input = useRef<HTMLInputElement>(null);
	useImperativeHandle(ref, () => input.current as HTMLInputElement);
	const b = variant;

	function clear() {
		setModel("");
		onClear?.();
		input.current?.focus();
	}

	function onKey(e: KeyboardEvent<HTMLInputElement>) {
		onKeyDown?.(e);
		// A handler passed by the parent (e.g. a combobox choosing an option) already used the key.
		if (e.defaultPrevented) return;
		if (e.key === "Enter") {
			e.preventDefault();
			onSearch?.(model);
		} else if (e.key === "Escape" && model) {
			e.preventDefault();
			clear();
		}
	}

	return (
		<div className={cx(b, { "has-value": !!model }, className)} style={style}>
			<i className={`${b}__ico ri-search-line`} aria-hidden="true"></i>
			<input
				ref={input}
				value={model}
				onChange={(e) => setModel(e.target.value)}
				className={`${b}__in`}
				type="search"
				autoComplete="off"
				spellCheck={false}
				placeholder={placeholder}
				aria-label={label ?? placeholder}
				disabled={disabled}
				{...rest}
				onKeyDown={onKey}
			/>
			<button className={`${b}__x`} type="button" data-tip={clearLabel} aria-label={clearLabel} onClick={clear}>
				<i className="ri-close-line" aria-hidden="true"></i>
			</button>
			{variant === "finder" && filter && (
				<>
					<span className="finder__sep" aria-hidden="true"></span>
					<span className={cx("filb", { "is-on": filterActive })}>
						{filterButton ?? (
							<button
								className="iconbtn iconbtn--sm"
								type="button"
								data-tip={filterLabel}
								aria-label={filterLabel}
								aria-haspopup="menu"
								aria-expanded={filterOpen ? "true" : "false"}
								disabled={disabled}
								onClick={() => onFilter?.()}
							>
								<i className="ri-filter-3-line" aria-hidden="true"></i>
							</button>
						)}
					</span>
				</>
			)}
		</div>
	);
});
