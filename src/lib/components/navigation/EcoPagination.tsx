import { useEffect, useRef, useState, type ChangeEvent, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useWatch } from "../../internal/layout-watch";
import { useEcoId } from "../../hooks/useEcoId";
import type { EcoPaginationForm } from "./types";

/** Scope of `renderCount`. */
export interface EcoPaginationCountScope {
	from: number;
	to: number;
	total: number;
	page: number;
	pages: number;
}

export interface EcoPaginationProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
	/** Total number of items. */
	total: number;
	form?: EcoPaginationForm;
	/** Rows-per-page choices; shows the `pager__size` select when set. */
	pageSizes?: number[];
	/** Show the go-to-page field (`pager__jump`). */
	jump?: boolean;
	/** Text before the range, e.g. "Showing". */
	prefix?: string;
	sizeLabel?: string;
	jumpLabel?: string;
	/** Current page, 1-based (controlled; v-model:page). */
	page?: number;
	defaultPage?: number;
	onPageChange?: (page: number) => void;
	/** Items per page (controlled; v-model:pageSize). */
	pageSize?: number;
	defaultPageSize?: number;
	onPageSizeChange?: (pageSize: number) => void;
	/** Replaces the range text in `pager__c`. */
	renderCount?: (scope: EcoPaginationCountScope) => ReactNode;
}

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Pagination — paging for a table or a list: the range and total ("51–75 of 187"), an optional
 * rows-per-page or go-to-page control, and the page row. `bar` sits inside a table or card
 * footer, `row` under a list, `compact` is prev / position / next. At most seven page buttons,
 * the rest elided with `pg--gap`; prev and next disable at the ends rather than disappear.
 */
export function EcoPagination({
	total,
	form = "row",
	pageSizes,
	jump = false,
	prefix,
	sizeLabel = "Rows",
	jumpLabel = "Go to",
	page: pageProp,
	defaultPage = 1,
	onPageChange,
	pageSize: pageSizeProp,
	defaultPageSize = 25,
	onPageSizeChange,
	renderCount,
	className,
	...rest
}: EcoPaginationProps) {
	const [page, setPage] = useControllableState(pageProp, defaultPage, onPageChange);
	const [pageSize, setPageSize] = useControllableState(pageSizeProp, defaultPageSize, onPageSizeChange);
	const sizeId = useEcoId("pg-size");
	const jumpId = useEcoId("pg-jump");

	const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
	const current = Math.min(Math.max(1, page), pages);
	const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
	const to = Math.min(total, current * pageSize);
	const range = `${fmt(from)}–${fmt(to)} of ${fmt(total)}`;
	const rangeText = prefix ? `${prefix} ${range}` : range;

	/** Up to seven slots: numbers and `gap` markers. */
	let slots: (number | "gap")[];
	if (pages <= 7) slots = Array.from({ length: pages }, (_, i) => i + 1);
	else if (current <= 4) slots = [1, 2, 3, 4, 5, "gap", pages];
	else if (current >= pages - 3) slots = [1, "gap", pages - 4, pages - 3, pages - 2, pages - 1, pages];
	else slots = [1, "gap", current - 1, current, current + 1, "gap", pages];

	const go = (p: number) => {
		const next = Math.min(Math.max(1, Math.round(p)), pages);
		if (next !== page) setPage(next);
	};

	/** Keep the first row the reader was looking at when the size changes. */
	const setSize = (e: ChangeEvent<HTMLSelectElement>) => {
		const size = Number(e.target.value);
		const firstRow = (current - 1) * pageSize;
		setPageSize(size);
		setPage(Math.floor(firstRow / size) + 1);
	};

	const [jumpValue, setJumpValue] = useState(String(current));
	useWatch(current, (v) => setJumpValue(String(v)));
	const jumpEl = useRef<HTMLInputElement | null>(null);
	const commitJump = () => {
		const n = Number.parseInt(jumpEl.current?.value ?? jumpValue, 10);
		if (Number.isFinite(n)) go(n);
		setJumpValue(String(current));
	};
	/* The native `change` event (on blur or commit), as Vue's `@change`; React's onChange is `input`. */
	const commitRef = useRef(commitJump);
	commitRef.current = commitJump;
	useEffect(() => {
		const el = jumpEl.current;
		if (!el) return;
		const onChange = () => commitRef.current();
		el.addEventListener("change", onChange);
		return () => el.removeEventListener("change", onChange);
	}, [jump, form]);

	return (
		<div className={cx("pager", { "pager--bar": form === "bar", "pager--compact": form === "compact" }, className)} {...rest}>
			{form !== "compact" && (
				<>
					<p className="pager__c">{renderCount ? renderCount({ from, to, total, page: current, pages }) : rangeText}</p>
					{!!pageSizes?.length && (
						<span className="pager__size">
							<label htmlFor={sizeId}>{sizeLabel}</label>
							<span className="pgsize">
								<select id={sizeId} className="pgsel" value={pageSize} onChange={setSize}>
									{pageSizes.map((s) => (
										<option key={s} value={s}>
											{s}
										</option>
									))}
								</select>
								<i className="pgsize__i ri-arrow-down-s-line" aria-hidden="true"></i>
							</span>
						</span>
					)}
					{jump && (
						<span className="pager__jump">
							<label htmlFor={jumpId}>{jumpLabel}</label>
							<input
								ref={jumpEl}
								id={jumpId}
								className="input"
								type="text"
								inputMode="numeric"
								value={jumpValue}
								onChange={(e) => setJumpValue(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										e.preventDefault();
										commitJump();
									}
								}}
							/>
							<span>{`of ${pages}`}</span>
						</span>
					)}
				</>
			)}
			<div className="pager__n">
				<button className="pg" type="button" disabled={current <= 1} aria-label="Previous page" onClick={() => go(current - 1)}>
					<i className="ri-arrow-left-s-line" aria-hidden="true"></i>
				</button>
				{form === "compact" ? (
					<span className="pager__c">{`Page ${current} of ${pages}`}</span>
				) : (
					slots.map((s, i) =>
						s === "gap" ? (
							<span key={`${i}-${s}`} className="pg pg--gap" aria-hidden="true">
								…
							</span>
						) : (
							<button
								key={`${i}-${s}`}
								className={cx("pg", { on: s === current })}
								type="button"
								aria-current={s === current ? "page" : undefined}
								onClick={() => go(s)}
							>
								{s}
							</button>
						),
					)
				)}
				<button className="pg" type="button" disabled={current >= pages} aria-label="Next page" onClick={() => go(current + 1)}>
					<i className="ri-arrow-right-s-line" aria-hidden="true"></i>
				</button>
			</div>
		</div>
	);
}
