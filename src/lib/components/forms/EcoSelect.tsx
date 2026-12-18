import { useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useNextTick, useOnChange } from "../../internal/forms-hooks";
import { scrollIntoList, usePopover } from "../../internal/forms-popover";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";
import type { EcoOption } from "../../types";
import type { EcoSelectFilter } from "./types";

export interface EcoSelectProps<V extends string | number = string | number>
	extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children" | "id" | "placeholder"> {
	options: EcoOption<V>[];
	/** Field label. Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	error?: string;
	invalid?: boolean;
	first?: boolean;
	disabled?: boolean;
	placeholder?: string;
	/** `sm` (32px) for toolbars and table headers; keep `md` inside forms. */
	size?: "md" | "sm";
	/** Id of an external label, when there is no `label` (e.g. a caption in a toolbar). */
	labelledby?: string;
	/** Id of the trigger button; generated when omitted. */
	id?: string;
	/**
	 * A search box (`menu__find`) at the top of the open list. It takes focus when the list
	 * opens and filters as you type; the query resets when the list closes.
	 */
	searchable?: boolean;
	/** Placeholder of the search box. */
	searchPlaceholder?: string;
	/**
	 * How a `searchable` list filters: `true` keeps options whose `label` or `hint` contains
	 * the query (case-insensitive), `false` keeps `options` as given (the parent filters on
	 * `onSearch`, for server-side search), or a function `(option, query) => boolean`.
	 */
	filter?: boolean | EcoSelectFilter<V>;
	/**
	 * A × inside the trigger while a value is chosen. It, and Delete or Backspace on the closed
	 * trigger, set the value to `null` and call `onClear`. Leave it off a required choice.
	 */
	clearable?: boolean;
	/** Accessible name of the × button. */
	clearLabel?: string;
	/** The open list shows `loadingText` in a status row instead of the options, and the listbox is `aria-busy`. */
	loading?: boolean;
	/** Text of the status row while `loading`. */
	loadingText?: string;
	/** Shown in the open list when there is nothing to choose. Defaults to "No matches" while a query is typed, "No options" otherwise. */
	emptyText?: string;
	/** The chosen value, or `null` (controlled; v-model). */
	value?: V | null;
	/** Initial value when uncontrolled. */
	defaultValue?: V | null;
	/** A value was chosen, or cleared (`null`). */
	onChange?: (value: V | null) => void;
	/** Whether the list is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** The search box's query as it is typed; `""` when the list closes and the query resets. */
	onSearch?: (query: string) => void;
	/** The value was cleared with the × or Delete/Backspace. */
	onClear?: () => void;
	/** Trigger content for the chosen option (`#value`); `option` is undefined while nothing is chosen. */
	renderValue?: (scope: { option: EcoOption<V> | undefined }) => ReactNode;
	/** Content of each option row (`#option`). */
	renderOption?: (scope: { option: EcoOption<V>; selected: boolean }) => ReactNode;
}

const NO_OPTIONS: never[] = [];

function matches<V>(o: EcoOption<V>, q: string) {
	const needle = q.toLocaleLowerCase();
	return o.label.toLocaleLowerCase().includes(needle) || !!o.hint?.toLocaleLowerCase().includes(needle);
}

/** Same rows as before (a re-rendered parent passing an equal `options` array is not a change). */
function sameRows<V>(a: EcoOption<V>[], b: EcoOption<V>[]) {
	if (a === b) return true;
	if (a.length !== b.length) return false;
	return a.every((o, i) => o === b[i] || (o.value === b[i].value && o.label === b[i].label && o.hint === b[i].hint && !!o.disabled === !!b[i].disabled));
}

/**
 * Select — a single choice from a short list: the `selbtn` combobox opens a `menu--select`
 * listbox under it. Arrow keys move the highlight, Enter chooses, Escape closes, typing jumps.
 * A disabled option stays in the list with a `hint` saying why. While nothing is chosen the
 * placeholder says what to choose ("Choose a region"), not "Select…".
 *
 * Past about twenty options, or when they come from a server, make it `searchable`: the open
 * list gets a `menu__find` box that takes focus and filters as you type. For server-side search
 * set `filter={false}`, answer `onSearch` by replacing `options`, and show `loading` meanwhile.
 * `clearable` adds a × while a value is chosen; use it only where "nothing" is a valid answer.
 */
export function EcoSelect<V extends string | number>({
	options = NO_OPTIONS,
	label,
	required,
	hint,
	error,
	invalid,
	first,
	disabled,
	placeholder = "Choose an option",
	size = "md",
	labelledby: labelledbyProp,
	id,
	searchable,
	searchPlaceholder = "Search",
	filter = true,
	clearable,
	clearLabel = "Clear",
	loading,
	loadingText = "Loading options…",
	emptyText,
	value,
	defaultValue = null,
	onChange,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	onSearch,
	onClear,
	renderValue,
	renderOption,
	className,
	...rest
}: EcoSelectProps<V>) {
	const [model, setModel] = useControllableState<V | null>(value, defaultValue, onChange);
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);

	const autoId = useEcoId("sel");
	const triggerId = id ?? autoId;
	const labelId = `${autoId}-l`;
	const valueId = `${autoId}-v`;
	const listId = `${autoId}-list`;
	const describedId = `${autoId}-d`;
	const optId = (i: number) => `${autoId}-o${i}`;

	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const list = useRef<HTMLDivElement>(null);
	const findInput = useRef<HTMLInputElement>(null);
	const { close } = usePopover(open, setOpen, root, trigger);
	const nextTick = useNextTick();

	const [hi, setHi] = useState(-1);
	const [query, setQuery] = useState("");

	/* What the list shows: nothing while loading, otherwise the options the query keeps. */
	const rows = useMemo<EcoOption<V>[]>(() => {
		if (loading) return [];
		const q = query.trim();
		if (!searchable || !q || filter === false) return options;
		const keep = typeof filter === "function" ? filter : matches;
		return options.filter((o) => keep(o, q));
	}, [loading, query, searchable, filter, options]);

	const enabledIn = (list: EcoOption<V>[], i: number) => !!list[i] && !list[i].disabled;
	const moveIn = (list: EcoOption<V>[], from: number, dir: 1 | -1) => {
		const n = list.length;
		for (let k = 1; k <= n; k++) {
			const i = from + dir * k;
			if (i < 0 || i >= n) break;
			if (enabledIn(list, i)) return i;
		}
		return from;
	};
	const firstIn = (list: EcoOption<V>[]) => moveIn(list, -1, 1);
	const initialIn = (list: EcoOption<V>[]) => {
		const s = list.findIndex((o) => o.value === model);
		return s >= 0 && enabledIn(list, s) ? s : firstIn(list);
	};

	/* watch(open): the query resets when the list closes. */
	const [seenOpen, setSeenOpen] = useState(open);
	if (seenOpen !== open) {
		setSeenOpen(open);
		if (!open && query !== "") setQuery("");
	}
	/* watch(view): a new query, new options or the end of loading highlights the first match (or
	   the chosen one). A parent re-rendering an equal `options` array is not a change. */
	const viewKey = loading ? "loading" : !searchable || !query.trim() || filter === false ? "options" : `query:${query}`;
	const [seenView, setSeenView] = useState({ rows, key: viewKey });
	if (seenView.rows !== rows || seenView.key !== viewKey) {
		setSeenView({ rows, key: viewKey });
		if (open && (seenView.key !== viewKey || !sameRows(seenView.rows, rows))) setHi(query.trim() ? firstIn(rows) : initialIn(rows));
	}

	const enabled = (i: number) => enabledIn(rows, i);
	const move = (from: number, dir: 1 | -1) => moveIn(rows, from, dir);
	const firstIdx = () => firstIn(rows);
	const lastIdx = () => moveIn(rows, rows.length, -1);
	const initialIdx = () => initialIn(rows);

	/* The chosen option is remembered, so the trigger keeps its label while a server-side search
	   replaces `options` with results that leave it out. */
	const remembered = useRef<EcoOption<V> | undefined>(undefined);
	let selected: EcoOption<V> | undefined;
	if (model != null) selected = options.find((x) => x.value === model) ?? (remembered.current?.value === model ? remembered.current : undefined);
	if (selected) remembered.current = selected;

	const selectedIndex = rows.findIndex((o) => o.value === model);
	const isInvalid = invalid || !!error;
	const hasField = !!(label || hint || error);
	const listLabelledby = label ? labelId : labelledbyProp;
	/* The searchable trigger is a plain button, so its name has to hold what it shows: the label and
	   the value, or the label and the placeholder while nothing is chosen. */
	const showsValue = selected || (searchable && listLabelledby);
	const labelledby = [listLabelledby, showsValue ? valueId : undefined].filter(Boolean).join(" ") || undefined;
	const canClear = !!clearable && !disabled && model != null;
	const status = !open ? "" : loading ? loadingText : rows.length ? "" : (emptyText ?? (query.trim() ? "No matches" : "No options"));

	useOnChange(hi, (i) => nextTick(() => scrollIntoList(list.current?.children[i])));
	useOnChange(open, (isOpen) => {
		if (isOpen && searchable) findInput.current?.focus();
	});
	useOnChange(query, (q) => onSearch?.(q));

	function show(at?: number) {
		if (disabled) return;
		setOpen(true);
		setHi(at ?? initialIdx());
	}

	function choose(i: number) {
		if (!enabled(i)) return;
		const o = rows[i];
		remembered.current = o;
		setModel(o.value);
		close();
	}

	function clear() {
		setModel(null);
		onClear?.();
		close(false);
		trigger.current?.focus();
	}

	const typed = useRef({ text: "", at: 0 });
	function typeAhead(ch: string) {
		const now = Date.now();
		const t = typed.current;
		t.text = now - t.at > 600 ? ch : t.text + ch;
		t.at = now;
		const n = rows.length;
		const start = t.text.length === 1 ? hi + 1 : hi;
		for (let k = 0; k < n; k++) {
			const i = (Math.max(0, start) + k) % n;
			if (enabled(i) && rows[i].label.toLowerCase().startsWith(t.text.toLowerCase())) return i;
		}
		return -1;
	}

	const isChar = (e: KeyboardEvent) => e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

	/** Keys that work the same from the trigger and the search box while the list is open. */
	function navigate(e: KeyboardEvent) {
		const k = e.key;
		if (k === "ArrowDown") {
			e.preventDefault();
			setHi(move(hi, 1));
		} else if (k === "ArrowUp") {
			e.preventDefault();
			setHi(move(hi, -1));
		} else if (k === "Home") {
			e.preventDefault();
			setHi(firstIdx());
		} else if (k === "End") {
			e.preventDefault();
			setHi(lastIdx());
		} else if (k === "Escape") {
			e.preventDefault();
			close();
		} else if (k === "Tab") {
			close(false);
		} else {
			return false;
		}
		return true;
	}

	function onKey(e: KeyboardEvent<HTMLButtonElement>) {
		if (disabled) return;
		const k = e.key;
		if (!open) {
			if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
				e.preventDefault();
				show(k === "ArrowUp" && selectedIndex < 0 ? lastIdx() : undefined);
			} else if ((k === "Delete" || k === "Backspace") && canClear) {
				e.preventDefault();
				clear();
			} else if (isChar(e) && searchable) {
				// Typing on a searchable trigger opens the list with the character already in the box.
				e.preventDefault();
				show();
				setQuery(k);
			} else if (isChar(e)) {
				const i = typeAhead(k);
				if (i >= 0) show(i);
			}
			return;
		}
		if (navigate(e)) return;
		if (k === "Enter" || (k === " " && Date.now() - typed.current.at > 600)) {
			e.preventDefault();
			choose(hi);
		} else if (isChar(e)) {
			const i = typeAhead(k);
			if (i >= 0) setHi(i);
		}
	}

	function onFindKey(e: KeyboardEvent<HTMLInputElement>) {
		if (e.nativeEvent.isComposing || navigate(e)) return;
		if (e.key === "Enter") {
			e.preventDefault();
			choose(hi);
		}
	}

	function onClick() {
		if (open) close();
		else show();
	}

	const body = (
		<div ref={root} className={cx("select", { "has-clear": canClear })}>
			<button
				id={triggerId}
				ref={trigger}
				className={cx("selbtn", { "selbtn--sm": size === "sm" })}
				type="button"
				role={searchable ? undefined : "combobox"}
				aria-haspopup="listbox"
				aria-expanded={open ? "true" : "false"}
				aria-controls={listId}
				aria-labelledby={labelledby}
				aria-activedescendant={!searchable && open && hi >= 0 ? optId(hi) : undefined}
				aria-describedby={error || hint ? describedId : undefined}
				aria-invalid={isInvalid ? "true" : undefined}
				data-placeholder={selected ? undefined : ""}
				disabled={disabled}
				onClick={onClick}
				onKeyDown={onKey}
			>
				<span id={valueId} className="selbtn__v">
					{renderValue ? renderValue({ option: selected }) : selected ? selected.label : placeholder}
				</span>
				<svg className="selbtn__c" viewBox="0 0 24 24" aria-hidden="true">
					<path d="m6 9 6 6 6-6" />
				</svg>
			</button>
			{canClear && (
				<button className="select__x" type="button" aria-label={clearLabel} onClick={clear}>
					<i className="ri-close-line" aria-hidden="true"></i>
				</button>
			)}
			<div className={cx("menu menu--select", { "menu--sm": size === "sm", "is-open": open })}>
				{searchable && (
					<div className="menu__find">
						<i className="ri-search-line" aria-hidden="true"></i>
						<input
							ref={findInput}
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							type="text"
							role="combobox"
							autoComplete="off"
							spellCheck={false}
							placeholder={searchPlaceholder}
							aria-label={listLabelledby ? undefined : searchPlaceholder}
							aria-labelledby={listLabelledby}
							aria-autocomplete="list"
							aria-expanded={open ? "true" : "false"}
							aria-controls={listId}
							aria-activedescendant={open && hi >= 0 ? optId(hi) : undefined}
							onKeyDown={onFindKey}
						/>
					</div>
				)}
				<div id={listId} ref={list} className="menu__list" role="listbox" aria-labelledby={listLabelledby} aria-busy={loading ? "true" : undefined}>
					{rows.map((o, i) => (
						<div
							id={optId(i)}
							key={String(o.value)}
							className={cx("menu__opt", { "is-hi": open && i === hi })}
							role="option"
							aria-selected={i === selectedIndex ? "true" : "false"}
							aria-disabled={o.disabled ? "true" : undefined}
							onMouseDown={(e) => e.preventDefault()}
							onMouseMove={() => {
								if (enabled(i)) setHi(i);
							}}
							onClick={() => choose(i)}
						>
							{renderOption ? (
								renderOption({ option: o, selected: i === selectedIndex })
							) : (
								<>
									<span className="lbl">{o.label}</span>
									{o.hint ? <span className="menu__n">{o.hint}</span> : <span className="menu__dot" aria-hidden="true"></span>}
								</>
							)}
						</div>
					))}
				</div>
				<div className={cx("select__status", status ? "menu__empty" : "sr")} role="status">
					{status}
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
