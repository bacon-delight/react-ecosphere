import { Fragment, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { KeyValueItem } from "./types";

export interface EcoKeyValueProps extends Omit<HTMLAttributes<HTMLDListElement>, "title" | "children"> {
	/** The facts, already formatted. `children` (raw `dt`/`dd`) override them. */
	items?: KeyValueItem[];
	/** Facts grid (`kv--grid`). */
	grid?: boolean;
	/** Section heading (`kv__h`) above the list. */
	title?: string;
	/** Heading level for `title`. */
	as?: "h2" | "h3" | "h4";
	/** Screen-reader words for an empty value. */
	emptyText?: string;
	/** Raw `dt`/`dd` pairs, in place of `items`. */
	children?: ReactNode;
}

/**
 * KeyValue — a real `<dl>` for the facts of one record: term muted, value primary. Plain `kv`
 * for up to about six facts; `grid` (`kv--grid`) for a full record, term over value in columns.
 * Empty values show a muted dash with "Not recorded" for screen readers — never a blank `dd`.
 * Booleans read "Yes" or "No". Keep it to facts that are read, not edited.
 * `className` and other attributes land on the `dl`.
 */
export function EcoKeyValue({ items = [], grid, title, as: As = "h3", emptyText = "Not recorded", className, children, ...rest }: EcoKeyValueProps) {
	const rows = items.map((it) => {
		const empty = it.value === null || it.value === undefined || it.value === "";
		const text = typeof it.value === "boolean" ? (it.value ? "Yes" : "No") : String(it.value ?? "");
		return { ...it, empty, text };
	});
	return (
		<>
			{title && <As className="kv__h">{title}</As>}
			<dl {...rest} className={cx("kv", { "kv--grid": grid }, className)}>
				{children ??
					rows.map((r) => {
						const dd = r.empty ? (
							<dd className="kv__empty">
								<span aria-hidden="true">—</span>
								<span className="sr">{emptyText}</span>
							</dd>
						) : (
							<dd className={r.num ? "num" : undefined}>{r.text}</dd>
						);
						return grid ? (
							<div key={r.term}>
								<dt>{r.term}</dt>
								{dd}
							</div>
						) : (
							<Fragment key={r.term}>
								<dt>{r.term}</dt>
								{dd}
							</Fragment>
						);
					})}
			</dl>
		</>
	);
}
