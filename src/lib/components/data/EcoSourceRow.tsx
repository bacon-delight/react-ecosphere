import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { DataBadge, has } from "../../internal/data-slot";
import type { EcoDataBadge } from "./types";

export interface EcoSourceRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
	title: string;
	/** Pages, chapters, question count — "412 pages · chapters 1–12". */
	extent?: string;
	/** Indexed / Indexing / Not uploaded. */
	status?: EcoDataBadge;
	/** Replaces the status badge (`#badge`). */
	badge?: ReactNode;
	/** Spine colour (any CSS colour or token). Without it or `coverImage` the spine is a `ph` placeholder. */
	coverColor?: string;
	/** Spine image URL. */
	coverImage?: string;
}

/**
 * SourceRow — a document the system has ingested: a spine, the title, its extent, and
 * whether it is indexed yet. A stack of spines reads as a shelf. For a general file or
 * attachment row, use ListRow; this one is for sources a system reasons over.
 */
export function EcoSourceRow({ title, extent, status, badge, coverColor, coverImage, className, ...rest }: EcoSourceRowProps) {
	const spineStyle: CSSProperties | undefined = coverImage
		? { backgroundImage: `url("${coverImage}")`, backgroundSize: "cover" }
		: coverColor
			? { background: coverColor }
			: undefined;
	return (
		<div className={cx("src", className)} {...rest}>
			<span className={cx("src__t", { ph: !coverColor && !coverImage })} style={spineStyle} aria-hidden="true"></span>
			<span className="src__b">
				<span className="src__n">{title}</span>
				<span className="src__h">{extent ?? "—"}</span>
			</span>
			{has(badge) ? badge : status ? <DataBadge badge={status} dot={status.dot !== false} /> : null}
		</div>
	);
}
