import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import type { EcoOption } from "../../types";

export interface EcoChoicePillsProps<V extends string | number = string | number>
	extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children"> {
	options: EcoOption<V>[];
	/** Accessible name of the group. */
	label?: string;
	/** Show the trailing `pill--add`. */
	addable?: boolean;
	addLabel?: string;
	/** Content of the `pill--add` button (vue-ecosphere's `#add` slot); defaults to `addLabel`. */
	add?: ReactNode;
	disabled?: boolean;
	/** The picked values (controlled; v-model). */
	value?: V[];
	/** Initial picked values when uncontrolled. */
	defaultValue?: V[];
	/** The picked values changed. */
	onChange?: (value: V[]) => void;
	/** The `pill--add` button was pressed. */
	onAdd?: () => void;
}

const NONE: never[] = [];

/**
 * ChoicePills — many small values chosen at once: sections, working days, periods.
 * Short values, a closed set, several picked. `addable` puts one dashed `pill--add` at the end:
 * the escape from the enumeration ("Stream instead"), not another value in it.
 */
export function EcoChoicePills<V extends string | number>({
	options,
	label,
	addable,
	addLabel = "Add",
	add,
	disabled,
	value,
	defaultValue = NONE,
	onChange,
	onAdd,
	className,
	...rest
}: EcoChoicePillsProps<V>) {
	const [model, setModel] = useControllableState<V[]>(value, defaultValue, onChange);

	function toggle(v: V) {
		setModel(model.includes(v) ? model.filter((x) => x !== v) : [...model, v]);
	}

	return (
		<div className={cx("pills", className)} role="group" aria-label={label} {...rest}>
			{options.map((o) => (
				<button
					key={String(o.value)}
					className={cx("pill", { on: model.includes(o.value) })}
					type="button"
					aria-pressed={model.includes(o.value) ? "true" : "false"}
					disabled={disabled || o.disabled}
					onClick={() => toggle(o.value)}
				>
					{o.label}
				</button>
			))}
			{addable && (
				<button className="pill pill--add" type="button" disabled={disabled} onClick={() => onAdd?.()}>
					{add ?? addLabel}
				</button>
			)}
		</div>
	);
}
