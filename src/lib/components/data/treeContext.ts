import { createContext, type ReactNode } from "react";
import type { EcoTreeNode } from "./types";

/** Shared state between `EcoTreeView` and its recursive `EcoTreeViewNode`s. */
export interface EcoTreeContext {
	selectable: boolean;
	maxDepth: number;
	tabId: string | null;
	isOpen(id: string): boolean;
	isSelected(id: string): boolean;
	canSelect(node: EcoTreeNode): boolean;
	toggle(node: EcoTreeNode): void;
	activate(node: EcoTreeNode): void;
	retry(node: EcoTreeNode): void;
	more(node: EcoTreeNode): void;
	/** Replaces a branch's "show more" button (vue-ecosphere's `#more` slot). */
	renderMore?: (node: EcoTreeNode) => ReactNode;
	register(id: string, el: HTMLElement | null): void;
}

export const TreeContext = createContext<EcoTreeContext | null>(null);

export const hasKids = (n: EcoTreeNode) => !!(n.hasChildren || n.children?.length || n.state);
