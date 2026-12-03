import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import type { EcoSegmentedOption } from "./types";

export interface EcoSegmentedProps<V extends string | number = string | number>
	extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children"> {
	options: EcoSegmentedOption<V>[];
	/** Accessible name of the group. */
	label?: string;
	/** Narrow padding (`seg--tight`). */
	tight?: boolean;
	disabled?: boolean;
	/** The chosen value, or `null` (controlled; v-model). */
	value?: V | null;
	/** Initial value when uncontrolled. */
	defaultValue?: V | null;
	/** An option was chosen. */
	onChange?: (value: V | null) => void;
}

/**
 * Segmented — one choice over a few exclusive options (up to about six), all visible at once.
 * Put the count inside the option ("Received 78") so the control doubles as the summary.
 * `mark` colours the selected option in a register (present, absent, late); `tight` narrows it
 * for a control that repeats down a column.
 */
export function EcoSegmented<V extends string | number>({ options, label, tight, disabled, value, defaultValue = null, onChange, className, ...rest }: EcoSegmentedProps<V>) {
	const [model, setModel] = useControllableState<V | null>(value, defaultValue, onChange);
	return (
		<div className={cx("seg", { "seg--tight": tight }, className)} role="group" aria-label={label} {...rest}>
			{options.map((o) => (
				<button
					key={String(o.value)}
					className={cx({ on: o.value === model, [`on--${o.mark}`]: o.value === model && !!o.mark }) || undefined}
					type="button"
					aria-pressed={o.value === model ? "true" : "false"}
					disabled={disabled || o.disabled}
					onClick={() => setModel(o.value)}
				>
					{o.count != null ? `${o.label} ${o.count}` : o.label}
				</button>
			))}
		</div>
	);
}
