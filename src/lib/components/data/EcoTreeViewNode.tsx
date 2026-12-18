import { useContext } from "react";
import { cx } from "../../internal/cx";
import { DataBadge } from "../../internal/data-slot";
import { useEcoId } from "../../hooks/useEcoId";
import { TreeContext, hasKids } from "./treeContext";
import type { EcoTreeNode } from "./types";

interface EcoTreeViewNodeProps {
	node: EcoTreeNode;
	depth: number;
	setsize: number;
	posinset: number;
	ancestors: string[];
}

/**
 * TreeViewNode — one `tree__node` of an EcoTreeView, rendering its own branch recursively.
 * Internal: use `EcoTreeView`.
 */
export function EcoTreeViewNode({ node, depth, setsize, posinset, ancestors }: EcoTreeViewNodeProps) {
	const ctx = useContext(TreeContext)!;
	const uid = useEcoId("tree");
	const branchId = `${uid}-b`;

	const sel = ctx.selectable;
	const repeat = ancestors.includes(node.id);
	const tooDeep = depth + 1 >= ctx.maxDepth;
	const kids = hasKids(node);
	/** Shows a toggle (nav) or is an expandable treeitem (select). */
	const expandable = kids && !repeat && !tooDeep && (sel || !node.path);
	const isPath = !sel && !!node.path && kids && !repeat && !tooDeep;
	const open = isPath || (expandable && ctx.isOpen(node.id));
	const selectableNode = sel && ctx.canSelect(node);

	let markIcon: string;
	if (repeat) markIcon = "ri-loop-left-line";
	else if (sel && expandable) markIcon = "ri-arrow-right-s-line";
	else {
		const i = node.icon ?? "building-4-line";
		markIcon = i.startsWith("ri-") ? i : `ri-${i}`;
	}
	const note = node.note
		? node.note
		: repeat
			? "This unit repeats in the hierarchy, so it is not expanded again."
			: kids && tooDeep
				? "Open this unit to explore deeper levels."
				: undefined;
	const childAncestors = [...ancestors, node.id];

	const itemAttrs = sel
		? {
				role: "treeitem",
				"aria-level": depth + 1,
				"aria-setsize": setsize,
				"aria-posinset": posinset,
				"aria-expanded": expandable ? (open ? ("true" as const) : ("false" as const)) : undefined,
				"aria-selected": selectableNode ? (ctx.isSelected(node.id) ? ("true" as const) : ("false" as const)) : undefined,
				/* The item is the row, so its name is what the row shows (label, badges, meta, note)
				   and never the branch under it: the branch is the row's sibling, and `aria-level`,
				   `aria-setsize` and `aria-posinset` carry the hierarchy. No `aria-owns`, which
				   would put the branch's text back inside the item. */
				tabIndex: ctx.tabId === node.id ? 0 : -1,
			}
		: {};

	return (
		<li className="tree__node" role={sel ? "none" : undefined}>
			<div
				className={cx("tree__item", { "is-current": node.current })}
				{...itemAttrs}
				ref={(el) => ctx.register(node.id, el)}
				onClick={() => {
					if (sel) ctx.activate(node);
				}}
			>
				{!sel && expandable ? (
					<button
						className="iconbtn iconbtn--sm tree__tog"
						type="button"
						aria-expanded={open ? "true" : "false"}
						aria-controls={branchId}
						aria-label={`${open ? "Collapse" : "Expand"} children for ${node.label}`}
						onClick={() => ctx.toggle(node)}
					>
						<i className="ri-arrow-right-s-line" aria-hidden="true"></i>
					</button>
				) : (
					<span className="tree__mark" aria-hidden="true">
						<i className={markIcon}></i>
					</span>
				)}
				<div className="tree__body">
					<div className="tree__name">
						{node.current ? (
							<span className="tree__label" aria-current="page">
								{node.label}
							</span>
						) : !sel && node.href ? (
							<a className="link" href={node.href}>
								{node.label}
							</a>
						) : (
							<span className="tree__label">
								{node.label}
							</span>
						)}
						{node.badges?.map((b) => <DataBadge key={b.label} badge={b} dot={b.dot !== false} />)}
					</div>
					{node.meta && <p className="tree__meta">{node.meta}</p>}
					{note && (
						<p className="tree__note">
							<i className="ri-information-line" aria-hidden="true"></i>
							{note}
						</p>
					)}
				</div>
			</div>
			{expandable || isPath ? (
				<ul
					className="tree__branch"
					id={branchId}
					role={sel ? "group" : undefined}
					hidden={!open}
					aria-busy={open && node.state === "loading" ? "true" : undefined}
				>
					{open && (
						<>
							{node.state === "loading" ? (
								<>
									<li className="tree__state">
										<span className="sr" role="status">
											{node.stateText ?? `Loading children of ${node.label}`}
										</span>
										<span className="tree__skel" aria-hidden="true">
											<span className="skel"></span>
											<span className="skel" style={{ width: "54%" }}></span>
											<span className="skel" style={{ width: "32%" }}></span>
										</span>
									</li>
									<li className="tree__state" aria-hidden="true">
										<span className="tree__skel">
											<span className="skel"></span>
											<span className="skel" style={{ width: "42%" }}></span>
											<span className="skel" style={{ width: "28%" }}></span>
										</span>
									</li>
									<li className="tree__state" aria-hidden="true">
										<span className="tree__skel">
											<span className="skel"></span>
											<span className="skel" style={{ width: "60%" }}></span>
											<span className="skel" style={{ width: "30%" }}></span>
										</span>
									</li>
								</>
							) : node.state === "error" ? (
								<li className="tree__state">
									<div className="notice" role="alert">
										<i className="notice__i ri-error-warning-line" aria-hidden="true"></i>
										<p className="notice__b">
											<b>Children did not load.</b> {node.stateText ?? "The server did not answer in time."}
										</p>
										<span className="notice__a">
											<button className="btn btn--secondary btn--sm" type="button" onClick={() => ctx.retry(node)}>
												Retry
											</button>
										</span>
									</div>
								</li>
							) : node.state === "empty" || (node.children && !node.children.length && !node.hasChildren) ? (
								<li className="tree__state">
									<p className="tree__msg">{node.stateText ?? "No child units to show."}</p>
								</li>
							) : (
								node.children?.map((c, i) => (
									<EcoTreeViewNode
										key={c.id}
										node={c}
										depth={depth + 1}
										setsize={node.children?.length ?? 0}
										posinset={i + 1}
										ancestors={childAncestors}
									/>
								))
							)}
							{node.more && node.state !== "loading" && node.state !== "error" && (
								<li className="tree__state">
									<p className="tree__msg">{node.more.message}</p>
									{ctx.renderMore ? (
										ctx.renderMore(node)
									) : (
										<button className="btn btn--secondary btn--sm" type="button" onClick={() => ctx.more(node)}>
											{node.more.label}
										</button>
									)}
								</li>
							)}
						</>
					)}
				</ul>
			) : null}
		</li>
	);
}
