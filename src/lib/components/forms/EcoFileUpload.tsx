import { useRef, useState, type DragEvent, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { useEcoId } from "../../hooks/useEcoId";
import { EcoField } from "./EcoField";
import type { IconName } from "../../types";
import type { EcoFileState, EcoFileStatus } from "./types";

export interface EcoFileUploadProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children"> {
	/** Field label. Text or a node (`#label`). */
	label?: ReactNode;
	required?: boolean;
	hint?: string;
	/** Panel-level error, e.g. "Choose at least one valid PDF to upload." */
	error?: string;
	first?: boolean;
	disabled?: boolean;
	/** Native `accept`, e.g. ".pdf,application/pdf". */
	accept?: string;
	multiple?: boolean;
	/** Largest file in bytes; bigger files are queued as "Check file". */
	maxSize?: number;
	/** File-type tile and row icon. */
	icon?: IconName;
	emptyTitle?: string;
	emptyHint?: string;
	chosenHint?: string;
	chooseLabel?: string;
	addLabel?: string;
	listLabel?: string;
	/** Upload state per file (waiting when undefined). */
	status?: (file: File) => EcoFileStatus | undefined;
	/** Your own validation: return the problem in the reader's terms, or nothing. */
	validate?: (file: File) => string | undefined;
	/** The queued files (controlled; v-model). */
	value?: File[];
	/** Initial queue when uncontrolled. */
	defaultValue?: File[];
	/** The queue changed. */
	onChange?: (files: File[]) => void;
	/** Files just picked or dropped (after de-duplication). */
	onFiles?: (files: File[]) => void;
	/** A file was removed from the queue. */
	onRemove?: (file: File) => void;
}

const NONE: File[] = [];

const TONE: Record<EcoFileState, string> = {
	waiting: "neutral",
	uploading: "accent",
	saved: "success",
	failed: "danger",
	invalid: "danger",
};
const TEXT: Record<EcoFileState, string> = {
	waiting: "Waiting",
	uploading: "Uploading",
	saved: "Saved",
	failed: "Failed",
	invalid: "Check file",
};

const key = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

function sizeOf(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * FileUpload — the `upload` panel opens a hidden file input from a real button, and the `uplist`
 * queue under it shows each file with its size, status, any error and a remove control.
 * Drag and drop is an enhancement (`is-dragover`); the Choose button always stays.
 * While a file uploads, remove and Add more are disabled so the queue cannot change under it.
 * Uploading is your code: report each file's state through `status`.
 */
export function EcoFileUpload({
	label,
	required,
	hint,
	error,
	first,
	disabled,
	accept,
	multiple = true,
	maxSize,
	icon = "file-line",
	emptyTitle = "Choose your files",
	emptyHint = "Select one or more files from your computer",
	chosenHint = "Add more files or review your selection below",
	chooseLabel = "Choose files",
	addLabel = "Add more",
	listLabel = "Selected files",
	status,
	validate,
	value,
	defaultValue = NONE,
	onChange,
	onFiles,
	onRemove,
	...rest
}: EcoFileUploadProps) {
	const [model, setModel] = useControllableState<File[]>(value, defaultValue, onChange);
	const autoId = useEcoId("up");
	const labelId = `${autoId}-l`;
	const btnId = `${autoId}-b`;
	const describedId = `${autoId}-d`;
	const picker = useRef<HTMLInputElement>(null);
	const [dragCount, setDragCount] = useState(0);
	const [dragDepth, setDragDepth] = useState(0);
	const glyph = `ri-${icon.replace(/^ri-/, "")}`;

	function accepts(f: File) {
		if (!accept) return true;
		const name = f.name.toLowerCase();
		return accept
			.split(",")
			.map((s) => s.trim().toLowerCase())
			.filter(Boolean)
			.some((a) => (a.startsWith(".") ? name.endsWith(a) : a.endsWith("/*") ? f.type.startsWith(a.slice(0, -1)) : f.type === a));
	}

	function problem(f: File): string | undefined {
		const own = validate?.(f);
		if (own) return own;
		if (!accepts(f)) return "This type of file is not accepted here.";
		if (f.size === 0) return "Choose a non-empty file.";
		if (maxSize != null && f.size > maxSize) return `Choose a file under ${sizeOf(maxSize)}.`;
		return undefined;
	}

	const rows = model.map((file) => {
		const bad = problem(file);
		const s: EcoFileStatus = bad ? { state: "invalid", error: bad } : (status?.(file) ?? { state: "waiting" });
		return { file, key: key(file), ...s };
	});
	const busy = rows.some((r) => r.state === "uploading");
	const saved = rows.filter((r) => r.state === "saved").length;
	const ran = rows.some((r) => r.state === "saved" || r.state === "failed");
	const count = model.length;
	const locked = !!disabled || busy;

	const title =
		dragDepth > 0
			? dragCount
				? `Drop to add ${dragCount} ${dragCount === 1 ? "file" : "files"}`
				: "Drop to add files"
			: count
				? `${count} ${count === 1 ? "file" : "files"} selected`
				: emptyTitle;
	const sub = dragDepth > 0 ? "Release anywhere on this panel" : count ? chosenHint : emptyHint;

	function add(list: FileList | File[] | null | undefined) {
		const incoming = Array.from(list ?? []);
		if (!incoming.length) return;
		const seen = new Set(model.map(key));
		const fresh: File[] = [];
		for (const f of incoming) {
			if (seen.has(key(f))) continue;
			seen.add(key(f));
			fresh.push(f);
		}
		if (!fresh.length) return;
		setModel(multiple ? [...model, ...fresh] : [fresh[0]]);
		onFiles?.(multiple ? fresh : [fresh[0]]);
	}

	function remove(f: File) {
		setModel(model.filter((x) => x !== f));
		onRemove?.(f);
	}

	function onDragEnter(e: DragEvent<HTMLDivElement>) {
		if (locked || !e.dataTransfer?.types.includes("Files")) return;
		e.preventDefault();
		setDragDepth((d) => d + 1);
		setDragCount(e.dataTransfer.items?.length ?? 0);
	}
	function onDragOver(e: DragEvent<HTMLDivElement>) {
		if (dragDepth > 0) e.preventDefault();
	}
	function onDragLeave() {
		if (dragDepth > 0) setDragDepth((d) => Math.max(0, d - 1));
	}
	function onDrop(e: DragEvent<HTMLDivElement>) {
		if (dragDepth === 0) return;
		e.preventDefault();
		setDragDepth(0);
		add(e.dataTransfer?.files);
	}

	const after = (
		<>
			{rows.length > 0 && (
				<ul className="uplist" aria-label={listLabel}>
					{rows.map((r) => (
						<li key={r.key} className="uplist__item">
							<i className={`uplist__ico ${glyph}`} aria-hidden="true"></i>
							<div className="uplist__b">
								<span className="uplist__n">{r.file.name}</span>
								<span className="uplist__h">
									{sizeOf(r.file.size)}
									{r.state === "uploading" && r.progress != null ? ` · ${Math.round(r.progress)}%` : null}
								</span>
								{r.state === "uploading" && r.progress != null && (
									<span
										className="bar uplist__bar"
										role="progressbar"
										aria-label={`Uploading ${r.file.name}`}
										aria-valuemin={0}
										aria-valuemax={100}
										aria-valuenow={Math.round(r.progress)}
									>
										<span style={{ width: `${Math.round(r.progress)}%` }}></span>
									</span>
								)}
								{r.error && (r.state === "failed" || r.state === "invalid") && (
									<span className="uplist__err" role="alert">
										<i className="ri-error-warning-line" aria-hidden="true"></i>
										{r.error}
									</span>
								)}
							</div>
							<span className={`badge badge--${TONE[r.state]}`}>
								<span className="badge__dot"></span>
								{r.label ?? TEXT[r.state]}
							</span>
							{r.state !== "saved" && (
								<button className="iconbtn iconbtn--sm" type="button" aria-label={`Remove ${r.file.name}`} disabled={locked} onClick={() => remove(r.file)}>
									<i className="ri-close-line" aria-hidden="true"></i>
								</button>
							)}
						</li>
					))}
				</ul>
			)}
			{ran && (
				<p className="uplist__sum" role="status">
					<b>
						{saved} of {rows.length}
					</b>{" "}
					{rows.length === 1 ? "file" : "files"} saved.
				</p>
			)}
		</>
	);

	return (
		<EcoField {...rest} label={label} labelId={labelId} required={required} hint={hint} error={error} first={first} describedId={describedId} after={after}>
			<div
				className={cx("upload", { "is-invalid": !!error, "is-dragover": dragDepth > 0 })}
				onDragEnter={onDragEnter}
				onDragOver={onDragOver}
				onDragLeave={onDragLeave}
				onDrop={onDrop}
			>
				<span className="upload__ico" aria-hidden="true">
					<i className={glyph}></i>
				</span>
				<div className="upload__b" role="status" aria-atomic="true">
					<span className="upload__t">{title}</span>
					<span className="upload__h">{sub}</span>
				</div>
				<button
					id={btnId}
					className="btn btn--secondary btn--sm"
					type="button"
					aria-labelledby={label ? `${btnId} ${labelId}` : undefined}
					aria-describedby={error || hint ? describedId : undefined}
					aria-invalid={error ? "true" : undefined}
					disabled={locked}
					onClick={() => picker.current?.click()}
				>
					{count ? addLabel : chooseLabel}
				</button>
				<input
					ref={picker}
					type="file"
					hidden
					multiple={multiple}
					accept={accept}
					disabled={locked}
					onChange={(e) => {
						add(e.target.files);
						e.target.value = ""; // so picking the same file again still fires change
					}}
				/>
			</div>
		</EcoField>
	);
}
