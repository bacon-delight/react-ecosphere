import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";

export interface EcoPlaceholderProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
	/** CSS width (e.g. "120px"). Omit to size it from the layout. */
	width?: string;
	/** CSS height. */
	height?: string;
	/** CSS border radius, e.g. "var(--r-md)". */
	radius?: string;
	/** Render the `scan` viewport with this caption ("Scanned sheet · page 2 of 4"). */
	caption?: string;
	children?: ReactNode;
}

/**
 * Placeholder — the `ph` hatch for space that is empty (a book spine, an image slot), and with
 * `caption` the `scan` viewport a scanned page sits in, captioned on an ink plate. A hatch reads
 * as "nothing is here"; use `EcoSkeleton` for "something is loading". Put the page and question
 * in the caption so a marker knows which sheet a cropped answer came from.
 */
export function EcoPlaceholder({ width, height, radius, caption, className, style, children, ...rest }: EcoPlaceholderProps) {
	const box = { width, height, borderRadius: radius, ...style };
	if (caption)
		return (
			<div className={cx("scan", "ph", className)} style={box} {...rest}>
				{children}
				<span className="scan__cap">{caption}</span>
			</div>
		);
	return (
		<span className={cx("ph", className)} style={box} {...rest}>
			{children}
		</span>
	);
}
