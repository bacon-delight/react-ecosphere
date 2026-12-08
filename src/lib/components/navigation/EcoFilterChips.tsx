import { useEffect, useRef, useState, type FormEvent, type HTMLAttributes, type KeyboardEvent } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { focusables, moveFocus, useOutsideClick, useViewportFit } from "../../internal/overlay";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoFilter, EcoFilterRange, EcoFilterValue, EcoFilterValues } from "./types";

export interface EcoFilterChipsProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange" | "defaultValue"> {
	filters: EcoFilter[];
	/** Accessible name of the row ("Filter requests"). */
	label?: string;
	clearAllLabel?: string;
	/** Current values, keyed by filter key (controlled; v-model). */
	value?: EcoFilterValues;
	defaultValue?: EcoFilterValues;
	/** The values changed (every change, Clear filters included). */
	onChange?: (values: EcoFilterValues) => void;
	/** One filter changed (vue-ecosphere's `change` event). Clear filters calls it for each filter it clears. */
	onFilterChange?: (key: string, value: EcoFilterValue | undefined) => void;
}

const EMPTY: EcoFilterValues = {};
const kindOf = (f: EcoFilter) => f.kind ?? "options";
const nounOf = (f: EcoFilter) => f.noun ?? `${f.label.toLowerCase()}s`;
const has = (n: number | null | undefined) => n != null && Number.isFinite(n);
const cut = (s: string) => (s.length > 15 ? `${s.slice(0, 15)}…` : s);
const num = (n: number) => n.toLocaleString("en-US");
const parse = (s: string) => (s.trim() === "" ? null : Number(s));

/**
 * FilterChips — one chip per filterable column, each opening its own menu: a checklist of
 * options, a minimum and maximum, or one exact value. An idle chip is the column name and a
 * chevron; once it has a value it shows the column, the first value (cut to 15 characters),
 * "+N" for the rest and a × that clears it. Keep the chips in the table's column order;
 * "Clear filters" shows only while something is filtered.
 */
export function EcoFilterChips({
	filters,
	label = "Filters",
	clearAllLabel = "Clear filters",
	value,
	defaultValue = EMPTY,
	onChange,
	onFilterChange,
	className,
	...rest
}: EcoFilterChipsProps) {
	const [model, setModel] = useControllableState(value, defaultValue, onChange);
	const uid = useEcoId("fil");
	const root = useRef<HTMLDivElement | null>(null);
	const [openKey, setOpenKey] = useState<string | null>(null);
	/* The menu to focus once it has rendered, and the chip to return focus to once it has closed. */
	const focusMenu = useRef<string | null>(null);

	/* Per-menu working state. */
	const [search, setSearch] = useState<Record<string, string>>({});
	const [draftOptions, setDraftOptions] = useState<Record<string, (string | number)[]>>({});
	const [draftRange, setDraftRange] = useState<Record<string, { min: string; max: string }>>({});
	const [draftExact, setDraftExact] = useState<Record<string, string>>({});

	const optionValues = (f: EcoFilter): (string | number)[] => {
		const v = model[f.key];
		return Array.isArray(v) ? v : [];
	};
	const rangeValue = (f: EcoFilter): EcoFilterRange => {
		const v = model[f.key];
		return v && typeof v === "object" && !Array.isArray(v) ? v : {};
	};
	const exactValue = (f: EcoFilter): string => {
		const v = model[f.key];
		return typeof v === "string" ? v : "";
	};

	const isActive = (f: EcoFilter): boolean => {
		const k = kindOf(f);
		if (k === "options") return optionValues(f).length > 0;
		if (k === "range") {
			const r = rangeValue(f);
			return has(r.min) || has(r.max);
		}
		return exactValue(f) !== "";
	};

	const summary = (f: EcoFilter): { v: string; n: number } => {
		const k = kindOf(f);
		if (k === "options") {
			const vals = optionValues(f);
			const first = f.options?.find((o) => o.value === vals[0])?.label ?? String(vals[0] ?? "");
			return { v: cut(first), n: Math.max(0, vals.length - 1) };
		}
		if (k === "range") {
			const { min, max } = rangeValue(f);
			if (has(min) && has(max)) return { v: `${num(min!)}–${num(max!)}`, n: 0 };
			if (has(min)) return { v: `≥ ${num(min!)}`, n: 0 };
			return { v: `≤ ${num(max!)}`, n: 0 };
		}
		return { v: cut(exactValue(f)), n: 0 };
	};

	const set = (key: string, v: EcoFilterValue | undefined) => {
		const next = { ...model };
		if (v === undefined) delete next[key];
		else next[key] = v;
		setModel(next);
		onFilterChange?.(key, v);
	};

	/** Seed the working state of `f`'s menu from the current values (`values` when given). */
	const syncDraft = (f: EcoFilter, values: EcoFilterValues = model) => {
		const k = kindOf(f);
		const v = values[f.key];
		if (k === "options") setDraftOptions((d) => ({ ...d, [f.key]: Array.isArray(v) ? [...v] : [] }));
		else if (k === "range") {
			const r: EcoFilterRange = v && typeof v === "object" && !Array.isArray(v) ? v : {};
			setDraftRange((d) => ({ ...d, [f.key]: { min: has(r.min) ? String(r.min) : "", max: has(r.max) ? String(r.max) : "" } }));
		} else setDraftExact((d) => ({ ...d, [f.key]: typeof v === "string" ? v : "" }));
	};

	const clear = (f: EcoFilter) => {
		set(f.key, undefined);
		if (openKey === f.key) syncDraft(f, {});
	};
	const clearAll = () => {
		const next = { ...model };
		const cleared = filters.filter((f) => f.key in next);
		for (const f of cleared) delete next[f.key];
		setModel(next);
		setOpenKey(null);
		// Each filter that was set reports its clearing, as clearing it on its own does.
		for (const f of cleared) onFilterChange?.(f.key, undefined);
	};

	const menuId = (f: EcoFilter) => `${uid}-${f.key}`;
	const labelBtn = (key: string) => root.current?.querySelector<HTMLElement>(`[aria-controls="${uid}-${key}"]`) ?? null;

	const close = (restore = true) => {
		const key = openKey;
		setOpenKey(null);
		if (restore && key) labelBtn(key)?.focus();
	};

	const toggle = (f: EcoFilter) => {
		if (openKey === f.key) {
			close();
			return;
		}
		syncDraft(f);
		setSearch((s) => ({ ...s, [f.key]: "" }));
		setOpenKey(f.key);
		focusMenu.current = f.key;
	};

	/* Once the menu has rendered its content: focus the search or first field, or the first option. */
	useEffect(() => {
		const key = focusMenu.current;
		if (!key || key !== openKey) return;
		focusMenu.current = null;
		const menu = document.getElementById(`${uid}-${key}`);
		if (!menu) return;
		const first = menu.querySelector<HTMLElement>("input") ?? focusables(menu)[0];
		first?.focus();
	}, [openKey, uid]);

	useOutsideClick(openKey !== null, root, () => close(false));
	/* Keyed on the open chip, so moving from one chip's menu to the next fits the new one. */
	useViewportFit(openKey, root);

	/* Options */
	const visibleOptions = (f: EcoFilter) => {
		const q = (search[f.key] ?? "").trim().toLowerCase();
		const opts = f.options ?? [];
		return q ? opts.filter((o) => o.label.toLowerCase().includes(q)) : opts;
	};
	const chosen = (f: EcoFilter): (string | number)[] => (f.apply ? (draftOptions[f.key] ?? []) : optionValues(f));
	const toggleOption = (f: EcoFilter, v: string | number) => {
		const cur = chosen(f);
		const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
		if (f.apply) setDraftOptions((d) => ({ ...d, [f.key]: next }));
		else set(f.key, next.length ? next : undefined);
	};
	const clearOptions = (f: EcoFilter) => {
		if (f.apply) setDraftOptions((d) => ({ ...d, [f.key]: [] }));
		else set(f.key, undefined);
	};
	const applyOptions = (f: EcoFilter) => {
		const next = draftOptions[f.key] ?? [];
		set(f.key, next.length ? next : undefined);
		close();
	};

	/* Range */
	const rangeInvalid = (f: EcoFilter) => {
		const d = draftRange[f.key];
		if (!d) return false;
		const lo = parse(d.min);
		const hi = parse(d.max);
		return lo != null && hi != null && lo > hi;
	};
	const applyRange = (f: EcoFilter) => {
		if (rangeInvalid(f)) return;
		const d = draftRange[f.key];
		const min = parse(d.min);
		const max = parse(d.max);
		set(f.key, min == null && max == null ? undefined : { min, max });
		close();
	};
	const clearRange = (f: EcoFilter) => {
		setDraftRange((d) => ({ ...d, [f.key]: { min: "", max: "" } }));
		set(f.key, undefined);
	};

	/* Exact */
	const applyExact = (f: EcoFilter) => {
		const v = (draftExact[f.key] ?? "").trim();
		set(f.key, v === "" ? undefined : v);
		close();
	};
	const clearExact = (f: EcoFilter) => {
		setDraftExact((d) => ({ ...d, [f.key]: "" }));
		set(f.key, undefined);
	};

	const onMenuKeydown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			close();
			return;
		}
		const menu = e.currentTarget;
		if (!menu.classList.contains("menu--form") && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
			const opts = Array.from(menu.querySelectorAll<HTMLElement>(".menu__opt"));
			if (moveFocus(opts, e.key)) e.preventDefault();
		}
	};

	const submit = (fn: () => void) => (e: FormEvent) => {
		e.preventDefault();
		fn();
	};

	const anyActive = filters.some(isActive);

	return (
		<div ref={root} className={cx("filters", className)} role="group" aria-label={label} {...rest}>
			{filters.map((f) => {
				const active = isActive(f);
				const open = openKey === f.key;
				const sum = active ? summary(f) : null;
				const kind = kindOf(f);
				const invalid = rangeInvalid(f);
				return (
					<div key={f.key} className="fil">
						<span className={cx("chip", { "is-on": active })}>
							{active && (
								<button className="chip__x" type="button" aria-label={`Clear ${f.label}`} onClick={() => clear(f)}>
									<i className="ri-close-line" aria-hidden="true"></i>
								</button>
							)}
							<button
								className="chip__lbl"
								type="button"
								aria-haspopup={kind === "options" ? "menu" : "dialog"}
								aria-expanded={open ? "true" : "false"}
								aria-controls={menuId(f)}
								onClick={() => toggle(f)}
							>
								{sum ? (
									<>
										<span className="chip__k">{f.label}</span>
										<span className="chip__v">{sum.v}</span>
										{!!sum.n && <span className="chip__n">+{sum.n}</span>}
									</>
								) : (
									<span>{f.label}</span>
								)}
								<i className="ri-arrow-down-s-line" aria-hidden="true"></i>
							</button>
						</span>

						{kind === "options" ? (
							<div id={menuId(f)} className={cx("menu", { "is-open": open })} role="menu" aria-label={f.label} onKeyDown={onMenuKeydown}>
								{open && (
									<>
										{(f.options?.length ?? 0) > 10 && (
											<div className="menu__find">
												<i className="ri-search-line" aria-hidden="true"></i>
												<input
													type="text"
													placeholder={`Search ${nounOf(f)}…`}
													aria-label={`Search ${nounOf(f)}`}
													value={search[f.key] ?? ""}
													onChange={(e) => setSearch((s) => ({ ...s, [f.key]: e.target.value }))}
												/>
											</div>
										)}
										<div className="menu__list">
											{visibleOptions(f).map((o) => {
												const on = chosen(f).includes(o.value);
												return (
													<button
														key={o.value}
														className={cx("menu__opt", { on })}
														role="menuitemcheckbox"
														aria-checked={on ? "true" : "false"}
														type="button"
														onClick={() => toggleOption(f, o.value)}
													>
														<span className="check" aria-hidden="true">
															<i className="ri-check-line"></i>
														</span>
														<span className="lbl">{o.label}</span>
													</button>
												);
											})}
											{!visibleOptions(f).length && <p className="menu__empty">{`No ${nounOf(f)} match “${search[f.key] ?? ""}”.`}</p>}
										</div>
										{f.apply ? (
											<div className="menu__foot menu__foot--split">
												<button className="link link--ul" type="button" onClick={() => clearOptions(f)}>
													Clear all
												</button>
												<button className="btn btn--primary btn--sm" type="button" onClick={() => applyOptions(f)}>
													Apply
												</button>
											</div>
										) : (
											<div className="menu__foot menu__foot--split">
												<span className="caption" style={{ color: "var(--text-secondary)" }}>{`${chosen(f).length} selected`}</span>
												<button className="link link--ul" type="button" disabled={!chosen(f).length} onClick={() => clearOptions(f)}>
													Clear
												</button>
											</div>
										)}
									</>
								)}
							</div>
						) : kind === "range" ? (
							<div id={menuId(f)} className={cx("menu", "menu--form", { "is-open": open })} role="dialog" aria-label={f.label} onKeyDown={onMenuKeydown}>
								{open && draftRange[f.key] && (
									<form className="fform fform--pair" noValidate onSubmit={submit(() => applyRange(f))}>
										{(["min", "max"] as const).map((end) => (
											<label key={end} className="field">
												<span className="field__l">{end === "min" ? "Minimum" : "Maximum"}</span>
												<input
													className="input input--num"
													type="number"
													step="any"
													aria-invalid={invalid ? "true" : undefined}
													aria-describedby={invalid ? `${menuId(f)}-e` : undefined}
													value={draftRange[f.key][end]}
													onChange={(e) => setDraftRange((d) => ({ ...d, [f.key]: { ...d[f.key], [end]: e.target.value } }))}
												/>
											</label>
										))}
										{invalid && (
											<p id={`${menuId(f)}-e`} className="field__err fform__row">
												<i className="ri-error-warning-line" aria-hidden="true"></i>The minimum is above the maximum.
											</p>
										)}
										<div className="menu__foot menu__foot--split fform__row">
											<button className="link link--ul" type="button" onClick={() => clearRange(f)}>
												Clear
											</button>
											<button className="btn btn--primary btn--sm" type="submit" disabled={invalid}>
												Apply
											</button>
										</div>
									</form>
								)}
							</div>
						) : (
							<div id={menuId(f)} className={cx("menu", "menu--form", { "is-open": open })} role="dialog" aria-label={f.label} onKeyDown={onMenuKeydown}>
								{open && (
									<form className="fform" onSubmit={submit(() => applyExact(f))}>
										<label className="field">
											<span className="field__l">{`${f.label} equals`}</span>
											<input
												className="input"
												type="text"
												aria-describedby={f.hint ? `${menuId(f)}-h` : undefined}
												value={draftExact[f.key] ?? ""}
												onChange={(e) => setDraftExact((d) => ({ ...d, [f.key]: e.target.value }))}
											/>
											{f.hint && (
												<span id={`${menuId(f)}-h`} className="field__hint">
													{f.hint}
												</span>
											)}
										</label>
										<div className="menu__foot menu__foot--split">
											<button className="link link--ul" type="button" onClick={() => clearExact(f)}>
												Clear
											</button>
											<button className="btn btn--primary btn--sm" type="submit">
												Apply
											</button>
										</div>
									</form>
								)}
							</div>
						)}
					</div>
				);
			})}
			{anyActive && (
				<button className="link link--ul" type="button" style={{ marginLeft: "4px" }} onClick={clearAll}>
					{clearAllLabel}
				</button>
			)}
		</div>
	);
}
