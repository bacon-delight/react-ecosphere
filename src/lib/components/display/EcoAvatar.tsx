import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import type { AvatarSize } from "./types";

export interface EcoAvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
	/** Full name; initials are taken from its first and last words. */
	name?: string;
	size?: AvatarSize;
	/** Photo URL, shown in place of the initials. */
	src?: string;
	/** Accessible name. Omit when the name is already on screen beside it. */
	label?: string;
	/** Replaces the initials. */
	children?: ReactNode;
}

/**
 * Avatar — initials (or a photo) in four sizes. Initials are word initials, not the first two
 * letters: Alex Jordan is AJ, Analytics warehouse AW. Decorative by default (`aria-hidden`)
 * because the name is usually already on screen; pass `label` when the avatar stands alone.
 */
export function EcoAvatar({ name, size = "md", src, label, className, children, ...rest }: EcoAvatarProps) {
	const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
	const initials = words.length ? (words[0].charAt(0) + (words.length > 1 ? words[words.length - 1].charAt(0) : "")).toUpperCase() : "";
	return (
		<span
			className={cx("avatar", { [`avatar--${size}`]: size !== "md" }, className)}
			role={label ? "img" : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : "true"}
			{...rest}
		>
			{src ? <img src={src} alt="" /> : (children ?? initials)}
		</span>
	);
}
