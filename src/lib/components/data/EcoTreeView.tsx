import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx";
import { useControllableState } from "../../internal/useControllableState";
import { EcoTreeViewNode } from "./EcoTreeViewNode";
import { TreeContext, hasKids, type EcoTreeContext } from "./treeContext";
import type { EcoTreeNode } from "./types";

export interface EcoTreeViewProps extends Omit<HTMLAttributes<HTMLUListElement>, "children" | "onToggle" | "onSelect"> {
	nodes: EcoTreeNode[];
	/** Accessible name: whose hierarchy this is ("Hierarchy of North region"). */
	label?: string;
	/** Id of a visible element naming the tree. */
	labelledby?: string;
	/** Narrow container spacing (`tree--tight`). */
	tight?: boolean;
	/** Selection widget (`role="tree"`) instead of navigation. */
	selectable?: boolean;
	/** Allow several selected items (`selected` is an array). */
	multiple?: boolean;
	/** In a selectable tree, let nodes with children be selected too. */
	selectParents?: boolean;
	/** Levels shown before deeper nodes stop offering a toggle. */
	maxDepth?: number;
	/** Ids of the open branches (controlled; v-model:expanded). */
	expanded?: string[];
	defaultExpanded?: string[];
	onExpandedChange?: (expanded: string[]) => void;
	/** The selected id, or ids with `multiple` (controlled; v-model:selected). */
	selected?: string | string[] | null;
	defaultSelected?: string | string[] | null;
	onSelectedChange?: (selected: string | string[] | null) => void;
	/** A branch was opened or closed. Load it the first time it opens. */
	onToggle?: (node: EcoTreeNode, open: boolean) => void;
	/** A node was selected (or, with `multiple`, toggled). */
	onSelect?: (node: EcoTreeNode) => void;
	/** Retry was pressed in a branch that failed to load. */
	onRetry?: (node: EcoTreeNode) => void;
	/** A branch's "show more" button was pressed. */
	onMore?: (node: EcoTreeNode) => void;
	/** Replaces the "show more" button of every branch that has `more` (the `#more` slot), e.g. a link to the next page. */
	renderMore?: (node: EcoTreeNode) => ReactNode;
}

/** Visible items in order, for keyboard movement (selectable mode). */
interface Vis {
	node: EcoTreeNode;
	parent: string | null;
	expandable: boolean;
}

const NONE: string[] = [];

/**
 * TreeView — a hierarchy: the path of ancestors down to the current node, then that node's
 * children in branches that open with a disclosure button, tied to their parent by connector
 * lines. By default it follows the ARIA disclosure pattern (names are links, toggles are
 * buttons, Tab moves through them). With `selectable` it becomes a selection widget on the
 * full ARIA tree pattern: `role="tree"`, one roving tab stop, Up/Down, Right/Left to open,
 * close or move, Home/End, type-ahead, and Enter/Space to select (`selected`).
 * Open branches live in `expanded`; listen to `onToggle` to load a branch the first
 * time it opens. A node that repeats among its ancestors is never expanded again.
 */
export function EcoTreeView({
	nodes,
	label,
	labelledby,
	tight,
	selectable,
	multiple,
	selectParents,
	maxDepth = 8,
	expanded: expandedProp,
	defaultExpanded = NONE,
	onExpandedChange,
	selected: selectedProp,
	defaultSelected = null,
	onSelectedChange,
	onToggle,
	onSelect,
	onRetry,
	onMore,
	renderMore,
	className,
	onKeyDown,
	onFocus,
	...rest
}: EcoTreeViewProps) {
	const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
	const [selected, setSelected] = useControllableState<string | string[] | null>(selectedProp, defaultSelected, onSelectedChange);
	const [focusId, setFocusId] = useState<string | null>(null);
	const els = useRef(new Map<string, HTMLElement>());
	const pendingFocus = useRef<string | null>(null);

	const openSet = useMemo(() => new Set(expanded), [expanded]);
	const isOpen = (id: string) => openSet.has(id);
	const selArr = Array.isArray(selected) ? selected : selected ? [selected] : [];
	const isSelected = (id: string) => selArr.includes(id);
	const canSelect = (n: EcoTreeNode) => n.selectable ?? (!!selectParents || !hasKids(n));

	const visible = useMemo(() => {
		const out: Vis[] = [];
		const walk = (list: EcoTreeNode[], depth: number, anc: string[], parent: string | null) => {
			for (const n of list) {
				const expandable = hasKids(n) && !anc.includes(n.id) && depth + 1 < maxDepth;
				out.push({ node: n, parent, expandable });
				if (expandable && openSet.has(n.id) && !n.state && n.children?.length) walk(n.children, depth + 1, [...anc, n.id], n.id);
			}
		};
		walk(nodes, 0, [], null);
		return out;
	}, [nodes, maxDepth, openSet]);

	const ids = visible.map((v) => v.node.id);
	const tabId = focusId && ids.includes(focusId) ? focusId : (selArr.find((id) => ids.includes(id)) ?? ids[0] ?? null);

	/* Focus moves after the render that gives the item its tab stop (Vue's nextTick). */
	useEffect(() => {
		const id = pendingFocus.current;
		if (!id) return;
		pendingFocus.current = null;
		els.current.get(id)?.focus();
	});

	function setOpen(node: EcoTreeNode, open: boolean) {
		if (isOpen(node.id) === open) return;
		setExpanded(open ? [...expanded, node.id] : expanded.filter((x) => x !== node.id));
		onToggle?.(node, open);
	}
	function toggle(node: EcoTreeNode) {
		setOpen(node, !isOpen(node.id));
	}
	function select(node: EcoTreeNode) {
		if (multiple) setSelected(selArr.includes(node.id) ? selArr.filter((x) => x !== node.id) : [...selArr, node.id]);
		else setSelected(node.id);
		onSelect?.(node);
	}
	function activate(node: EcoTreeNode) {
		setFocusId(node.id);
		const v = visible.find((x) => x.node.id === node.id);
		if (canSelect(node)) select(node);
		else if (v?.expandable) toggle(node);
	}
	function focusItem(id: string | undefined) {
		if (!id) return;
		setFocusId(id);
		const el = els.current.get(id);
		if (el) el.focus();
		else pendingFocus.current = id;
	}

	function handleKeyDown(e: KeyboardEvent<HTMLUListElement>) {
		if (!selectable) return;
		// Only keys pressed on a treeitem move through the tree; a Retry or Show-more button inside a
		// branch keeps its own Enter and Space.
		if (![...els.current.values()].includes(e.target as HTMLElement)) return;
		const list = visible;
		const i = list.findIndex((v) => v.node.id === tabId);
		if (i < 0) return;
		const cur = list[i];
		let handled = true;
		switch (e.key) {
			case "ArrowDown":
				focusItem(list[i + 1]?.node.id);
				break;
			case "ArrowUp":
				focusItem(list[i - 1]?.node.id);
				break;
			case "Home":
				focusItem(list[0]?.node.id);
				break;
			case "End":
				focusItem(list[list.length - 1]?.node.id);
				break;
			case "ArrowRight":
				if (cur.expandable && !isOpen(cur.node.id)) setOpen(cur.node, true);
				else if (cur.expandable && list[i + 1]?.parent === cur.node.id) focusItem(list[i + 1].node.id);
				break;
			case "ArrowLeft":
				if (cur.expandable && isOpen(cur.node.id)) setOpen(cur.node, false);
				else if (cur.parent) focusItem(cur.parent);
				break;
			case "Enter":
			case " ":
				activate(cur.node);
				break;
			default:
				if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
					const ch = e.key.toLowerCase();
					const order = [...list.slice(i + 1), ...list.slice(0, i + 1)];
					focusItem(order.find((v) => v.node.label.toLowerCase().startsWith(ch))?.node.id);
				} else handled = false;
		}
		if (handled) {
			e.preventDefault();
			e.stopPropagation();
		}
	}

	const ctx: EcoTreeContext = {
		selectable: !!selectable,
		maxDepth,
		tabId,
		isOpen,
		isSelected,
		canSelect,
		toggle,
		activate,
		retry: (n) => onRetry?.(n),
		more: (n) => onMore?.(n),
		renderMore,
		register: (id, el) => {
			if (el) els.current.set(id, el);
			else els.current.delete(id);
		},
	};

	return (
		<TreeContext.Provider value={ctx}>
			<ul
				className={cx("tree", { "tree--tight": tight }, className)}
				role={selectable ? "tree" : undefined}
				aria-label={label}
				aria-labelledby={labelledby}
				aria-multiselectable={selectable && multiple ? "true" : undefined}
				{...rest}
				onKeyDown={(e) => {
					handleKeyDown(e);
					onKeyDown?.(e);
				}}
				onFocus={(e) => {
					for (const [id, el] of els.current) if (el === e.target) setFocusId(id);
					onFocus?.(e);
				}}
			>
				{nodes.map((n, i) => (
					<EcoTreeViewNode key={n.id} node={n} depth={0} setsize={nodes.length} posinset={i + 1} ancestors={NONE} />
				))}
			</ul>
		</TreeContext.Provider>
	);
}
