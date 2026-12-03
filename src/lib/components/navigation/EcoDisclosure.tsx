import { useContext, useRef, type DetailsHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useWatch } from "../../internal/layout-watch";
import { useEcoId } from "../../hooks/useEcoId";
import { DisclosureGroup } from "./disclosure";

export interface EcoDisclosureProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "title" | "open" | "name" | "onToggle"> {
	/** The summary line (`disc__t`): text or a node. */
	title: ReactNode;
	/** Small pill for how many items the body holds (`disc__n`). */
	count?: number | string;
	/** A figure or short fact at the end of the line (`disc__m`): "Total 4,539.25". Text or a node. */
	meta?: ReactNode;
	/** Disabled-looking: nothing to show yet. Say why in `meta` ("None recorded"). */
	disabled?: boolean;
	/** Native exclusive-group name; normally set by `EcoDisclosureGroup exclusive`. */
	name?: string;
	/** Whether it is open (controlled; v-model:open). */
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** The reader opened or closed it. */
	onToggle?: (open: boolean) => void;
	/** The detail (`disc__b`). */
	children?: ReactNode;
}

/**
 * Disclosure — a section that shows its summary line and hides its detail until opened, built on
 * native `<details>`/`<summary>`. Use it for secondary detail most readers skip (timing, notes, a
 * breakdown behind a total); never hide something needed to finish the task. Keep the summary to
 * one short line of plain text: the whole summary is already the control.
 * Stack several inside `EcoDisclosureGroup` for the bordered `discs` accordion.
 */
export function EcoDisclosure({
	title,
	count,
	meta,
	disabled = false,
	name,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	onToggle,
	className,
	children,
	...rest
}: EcoDisclosureProps) {
	const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
	const group = useContext(DisclosureGroup);
	const uid = useEcoId("disc");
	const metaId = `${uid}-m`;
	const el = useRef<HTMLDetailsElement | null>(null);

	const onSummaryClick = (e: MouseEvent<HTMLElement>) => {
		if (disabled) e.preventDefault();
	};

	const handleToggle = () => {
		const v = !!el.current?.open;
		if (v === open) return;
		setOpen(v);
		onToggle?.(v);
		if (v && group?.name) group.setOpenId(uid);
	};

	/* Fallback for browsers without exclusive `<details name>`: close when a sibling opens. */
	useWatch(group?.openId ?? null, (id) => {
		if (group?.name && id && id !== uid && open) setOpen(false);
	});
	useWatch(open, (v) => {
		if (v && group?.name) group.setOpenId(uid);
	});

	return (
		<details ref={el} className={cx("disc", className)} name={name ?? group?.name} open={open} onToggle={handleToggle} {...rest}>
			<summary
				className="disc__s"
				aria-disabled={disabled ? "true" : undefined}
				aria-describedby={disabled && meta ? metaId : undefined}
				onClick={onSummaryClick}
			>
				<svg className="disc__c" viewBox="0 0 24 24" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
				<span className="disc__t">{title}</span>
				{count != null && <span className="disc__n">{count}</span>}
				{meta && (
					<span id={disabled ? metaId : undefined} className="disc__m">
						{meta}
					</span>
				)}
			</summary>
			<div className="disc__b">{children}</div>
		</details>
	);
}
