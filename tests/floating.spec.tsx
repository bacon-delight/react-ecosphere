/**
 * Open menus float over the scroll areas that hold them, Escape in a dialog's select, and pages
 * that a table or card fills. Ported from vue-ecosphere's tests/floating.spec.ts (1.6.0).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { Component, forwardRef, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { floatPanel } from "../src/lib/internal/overlay";
import { scrollIntoList } from "../src/lib/internal/forms-popover";
import { EcoCard, EcoDataTable, EcoDialog, EcoSelect, EcoTable, useFillHeight, type EcoFillMode } from "../src/lib";

/** A DOMRect-like box from its top-left corner and size. */
const rect = (top: number, left: number, width: number, height: number) =>
	({ top, left, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

function at<T extends HTMLElement>(el: T, box: DOMRect): T {
	el.getBoundingClientRect = () => box;
	return el;
}

const restores: (() => void)[] = [];
function viewport(width: number, height: number) {
	const w = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(width);
	const hgt = vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(height);
	restores.push(() => (w.mockRestore(), hgt.mockRestore()));
}
afterEach(() => {
	restores.splice(0).forEach((r) => r());
	cleanup();
	document.body.innerHTML = "";
	delete (document.body as Partial<HTMLElement>).getBoundingClientRect;
});

/**
 * Stands in for the browser's layout: a fixed box with `inset: 0` fills the box that fixed
 * descendants are placed against, which is the viewport unless an ancestor holds them.
 */
function fixedAgainst(box: DOMRect) {
	const spy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
		return this.style.position === "fixed" && this.style.inset === "0px" ? box : rect(0, 0, 0, 0);
	});
	restores.push(() => spy.mockRestore());
}

/** `scroller > [container >] anchor > panel(.menu) > list(.menu__list)`, laid out by the given boxes. */
function scene(o: { anchor: DOMRect; panel: DOMRect; list?: DOMRect; container?: { box: DOMRect; style: string } }) {
	const scroller = document.createElement("div");
	scroller.style.overflow = "auto";
	let parent: HTMLElement = scroller;
	if (o.container) {
		const c = at(document.createElement("div"), o.container.box);
		c.setAttribute("style", o.container.style);
		scroller.appendChild(c);
		parent = c;
	}
	const anchor = at(document.createElement("div"), o.anchor);
	const panel = at(document.createElement("div"), o.panel);
	panel.className = "menu menu--select is-open";
	const list = at(document.createElement("div"), o.list ?? rect(0, 0, 0, 0));
	list.className = "menu__list";
	panel.appendChild(list);
	anchor.appendChild(panel);
	parent.appendChild(anchor);
	document.body.appendChild(scroller);
	return { panel, list };
}

describe("an open menu floats above the scroll areas that hold it", () => {
	it("is fixed under its trigger, at the width and left edge it has in place", () => {
		viewport(1200, 800);
		const { panel } = scene({ anchor: rect(300, 100, 200, 32), panel: rect(340, 100, 200, 150) });
		floatPanel(panel);
		expect(panel.style.position).toBe("fixed");
		expect(panel.style.top).toBe("340px");
		expect(panel.style.bottom).toBe("auto");
		expect(panel.style.left).toBe("100px");
		expect(panel.style.width).toBe("200px");
		// A percentage min-width (the select menu's `max(100%,180px)`) would resolve against the
		// window once fixed, so the width it had in place is pinned as its minimum too.
		expect(panel.style.minWidth).toBe("200px");
	});

	it("opens upward when it does not fit below and there is more room above", () => {
		viewport(1200, 800);
		const { panel } = scene({ anchor: rect(700, 100, 200, 32), panel: rect(740, 100, 200, 150) });
		floatPanel(panel);
		expect(panel.style.top).toBe("auto");
		// 800 - (700 - 8): the panel's bottom edge sits 8px above the trigger.
		expect(panel.style.bottom).toBe("108px");
	});

	it("shortens its list when it fits neither below nor above", () => {
		viewport(1200, 420);
		const { panel, list } = scene({
			anchor: rect(300, 100, 200, 32),
			panel: rect(340, 100, 200, 400),
			list: rect(350, 106, 188, 368),
		});
		floatPanel(panel);
		// Above has 300 - 8 - 8 = 284px, more than below's 64px; 116px too tall, so the list loses 116px.
		expect(panel.style.bottom).toBe("128px");
		expect(list.style.maxHeight).toBe("252px");
	});

	it("measures from the ancestor that holds fixed descendants (a transformed dialog)", () => {
		viewport(1200, 800);
		const { panel } = scene({
			container: { box: rect(100, 200, 600, 500), style: "transform: translate(-50%, -50%)" },
			anchor: rect(300, 260, 200, 32),
			panel: rect(340, 260, 200, 150),
		});
		fixedAgainst(rect(100, 200, 600, 500));
		floatPanel(panel);
		expect(panel.style.top).toBe("240px");
		expect(panel.style.left).toBe("60px");
	});

	it("opening upward there, measures from that ancestor's bottom edge", () => {
		viewport(1200, 800);
		const { panel } = scene({
			container: { box: rect(100, 200, 600, 680), style: "transform: translate(-50%, -50%)" },
			anchor: rect(700, 260, 200, 32),
			panel: rect(740, 260, 200, 150),
		});
		fixedAgainst(rect(100, 200, 600, 680));
		floatPanel(panel);
		expect(panel.style.top).toBe("auto");
		// The ancestor ends at 780; the panel's bottom edge sits 8px above the trigger, at 692.
		expect(panel.style.bottom).toBe("88px");
	});

	it("stays at its trigger inside a container that does not hold fixed descendants", () => {
		// A `container-type` ancestor holds fixed descendants in some browsers and not in others.
		// Here it does not: the panel is placed against the window, so the card's place on the page
		// must not be taken off the panel's.
		viewport(1440, 900);
		const { panel } = scene({
			container: { box: rect(339, 281, 1126, 260), style: "container-type: inline-size" },
			anchor: rect(459, 1289, 98, 32),
			panel: rect(499, 1123, 264, 123),
		});
		fixedAgainst(rect(0, 0, 1440, 900));
		floatPanel(panel);
		expect(panel.style.top).toBe("499px");
		expect(panel.style.left).toBe("1123px");
	});

	it("measures from a container in a browser where it does hold fixed descendants", () => {
		viewport(1440, 900);
		const { panel } = scene({
			container: { box: rect(339, 281, 1126, 260), style: "container-type: inline-size" },
			anchor: rect(459, 1289, 98, 32),
			panel: rect(499, 1123, 264, 123),
		});
		fixedAgainst(rect(339, 281, 1126, 260));
		floatPanel(panel);
		expect(panel.style.top).toBe("160px");
		expect(panel.style.left).toBe("842px");
	});

	it("measures from an ancestor that holds fixed descendants by a property the panel does not know", () => {
		viewport(1200, 800);
		const { panel } = scene({
			container: { box: rect(100, 200, 600, 500), style: "content-visibility: auto" },
			anchor: rect(300, 260, 200, 32),
			panel: rect(340, 260, 200, 150),
		});
		fixedAgainst(rect(100, 200, 600, 500));
		floatPanel(panel);
		expect(panel.style.top).toBe("240px");
		expect(panel.style.left).toBe("60px");
	});

	it("leaves nothing behind in the page after measuring", () => {
		viewport(1200, 800);
		const { panel } = scene({ anchor: rect(300, 100, 200, 32), panel: rect(340, 100, 200, 150) });
		const before = document.body.innerHTML.replace(/ style="[^"]*"/g, "");
		floatPanel(panel);
		expect(document.body.innerHTML.replace(/ style="[^"]*"/g, "")).toBe(before);
	});

	it("leaves a panel with no box alone", () => {
		viewport(1200, 800);
		const { panel } = scene({ anchor: rect(0, 0, 0, 0), panel: rect(0, 0, 0, 0) });
		floatPanel(panel);
		expect(panel.style.position).toBe("");
	});

	it("keeping the highlight in view scrolls the list only, never the page or the table", () => {
		const list = at(document.createElement("div"), rect(0, 0, 200, 100));
		list.style.overflowY = "auto";
		const group = document.createElement("div");
		const item = at(document.createElement("div"), rect(150, 0, 200, 30));
		group.appendChild(item);
		list.appendChild(group);
		document.body.appendChild(list);
		const into = vi.fn();
		item.scrollIntoView = into;
		scrollIntoList(item);
		expect(list.scrollTop).toBe(80);
		expect(into).not.toHaveBeenCalled();
	});

	it("floats an EcoSelect's menu when it opens", () => {
		viewport(1200, 800);
		const { container } = render(<EcoSelect label="Permission" options={[{ value: "a", label: "A" }]} />);
		const menu = container.querySelector<HTMLElement>(".menu--select")!;
		at(menu, rect(340, 100, 200, 150));
		act(() => container.querySelector<HTMLButtonElement>("button.selbtn")!.click());
		expect(menu.classList.contains("is-open")).toBe(true);
		expect(menu.style.position).toBe("fixed");
		expect(menu.style.width).toBe("200px");
	});
});

describe("Escape in an open select inside a dialog", () => {
	it("closes the select and leaves the dialog open", () => {
		const onOpenChange = vi.fn();
		function Harness() {
			const [open, setOpen] = useState(true);
			return (
				<EcoDialog
					open={open}
					onOpenChange={(v) => {
						onOpenChange(v);
						setOpen(v);
					}}
					title="Grant"
				>
					<EcoSelect label="Permission" options={[{ value: "a", label: "A" }]} />
				</EcoDialog>
			);
		}
		render(<Harness />);
		const trigger = document.querySelector<HTMLButtonElement>("button.selbtn")!;
		act(() => trigger.click());
		expect(document.querySelector(".menu--select")!.classList.contains("is-open")).toBe(true);
		const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
		act(() => {
			trigger.dispatchEvent(esc);
		});
		expect(esc.defaultPrevented).toBe(true);
		expect(document.querySelector(".menu--select")!.classList.contains("is-open")).toBe(false);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(document.querySelector(".dlg")).not.toBeNull();
	});

	it("still closes the dialog on an Escape nothing inside it used", () => {
		const onOpenChange = vi.fn();
		render(
			<EcoDialog open onOpenChange={onOpenChange} title="Grant">
				<EcoSelect label="Permission" options={[{ value: "a", label: "A" }]} />
			</EcoDialog>,
		);
		act(() => {
			document.querySelector<HTMLButtonElement>("button.selbtn")!.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
			);
		});
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});
});

describe("a table that fills the page", () => {
	/** Lay out `el` at `top`..`top + height` in a page whose content ends `trailing` px below it. */
	function page(el: HTMLElement, top: number, height: number, trailing: number) {
		at(el, rect(top, 0, 600, height));
		at(document.body, rect(0, 0, 1200, top + height + trailing));
	}

	function Probe({ mode = "min" }: { mode?: EcoFillMode }) {
		const el = useRef<HTMLDivElement>(null);
		useFillHeight(el, mode);
		return <div ref={el} className="probe" />;
	}
	const probe = () => document.querySelector<HTMLElement>(".probe")!;
	const resize = () => act(() => void window.dispatchEvent(new Event("resize")));

	it("grows to the bottom of the window, leaving the page's own bottom spacing", () => {
		viewport(1200, 800);
		render(<Probe />);
		page(probe(), 200, 100, 64);
		resize();
		expect(probe().style.minHeight).toBe("536px");
	});

	it("takes exactly that height in `height` mode, so a long table scrolls inside it", () => {
		viewport(1200, 800);
		render(<Probe mode="height" />);
		page(probe(), 200, 900, 64);
		resize();
		expect(probe().style.height).toBe("536px");
	});

	it("never shrinks below 320px", () => {
		viewport(1200, 400);
		render(<Probe mode="height" />);
		page(probe(), 300, 900, 64);
		resize();
		expect(probe().style.height).toBe("320px");
	});

	it("lets go when the mode turns off, and stops listening", () => {
		viewport(1200, 800);
		const { rerender } = render(<Probe />);
		page(probe(), 200, 100, 64);
		resize();
		expect(probe().style.minHeight).toBe("536px");
		rerender(<Probe mode={false} />);
		expect(probe().style.minHeight).toBe("");
		resize();
		expect(probe().style.minHeight).toBe("");
	});

	it("is a `fill` prop on DataTable, Table and Card", () => {
		const t = render(<EcoDataTable title="Quotes" fill columns={[]} rows={[]} />);
		expect(t.container.querySelector("section.dtable")!.classList.contains("dtable--fill")).toBe(true);
		t.unmount();
		const tb = render(<EcoTable fill columns={[{ key: "name", label: "Name" }]} rows={[]} />);
		expect(tb.container.querySelector(".tablewrap")!.classList.contains("tablewrap--fill")).toBe(true);
		tb.unmount();
		const c = render(<EcoCard title="Logs" fill />);
		expect(c.container.querySelector(".card")!.classList.contains("card--fill")).toBe(true);
	});

	/** Stands in for a router's link component: renders an anchor and hands its ref on to it. */
	const LinkStub = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(function RouterLink({ to, ...rest }, ref) {
		return <a ref={ref} href={to} {...rest} />;
	});
	/** A link whose ref is its own instance, not an element: a component that does not forward the ref. */
	class InstanceLink extends Component<{ to: string; children?: ReactNode; className?: string }> {
		render() {
			return (
				<a href={this.props.to} className={this.props.className}>
					{this.props.children}
				</a>
			);
		}
	}

	it("works on a card whose tag is a component (tag={RouterLink})", () => {
		viewport(1200, 800);
		const plain = render(<EcoCard title="Campus" tag={LinkStub} {...{ to: "/products/campus" }} />);
		expect(plain.container.querySelector("a.card")!.getAttribute("href")).toBe("/products/campus");
		plain.unmount();

		const filled = render(<EcoCard title="Campus" tag={LinkStub} fill {...{ to: "/products/campus" }} />);
		const a = filled.container.querySelector<HTMLElement>("a.card")!;
		page(a, 200, 100, 64);
		resize();
		expect(a.style.minHeight).toBe("536px");
		filled.unmount();

		// A ref with no element behind it (a component instance) is left alone, and nothing throws.
		const noRef = render(<EcoCard title="Campus" tag={InstanceLink} fill {...{ to: "/products/campus" }} />);
		const b = noRef.container.querySelector<HTMLElement>("a.card")!;
		page(b, 200, 100, 64);
		resize();
		expect(b.style.minHeight).toBe("");
	});

	it("leaves a card's own height alone unless it fills, and gives it back when fill goes off", () => {
		viewport(1200, 800);
		const own = render(<EcoCard title="Plan" style={{ minHeight: 240, height: "50%" }} />);
		const card = own.container.querySelector<HTMLElement>(".card")!;
		expect(card.style.minHeight).toBe("240px");
		expect(card.style.height).toBe("50%");
		own.unmount();

		const w = render(<EcoCard title="Logs" fill style={{ minHeight: 240 }} />);
		const filled = w.container.querySelector<HTMLElement>(".card")!;
		page(filled, 200, 100, 64);
		resize();
		expect(filled.style.minHeight).toBe("536px");
		w.rerender(<EcoCard title="Logs" style={{ minHeight: 240 }} />);
		expect(filled.style.minHeight).toBe("240px");
	});

	it("gives a filling DataTable the height down to the bottom of the window, and lets go without fill", () => {
		viewport(1200, 600);
		const { container, rerender } = render(<EcoDataTable title="Quotes" fill columns={[]} rows={[]} />);
		const frame = container.querySelector<HTMLElement>("section.dtable")!;
		// Nothing above it and nothing after it in this page: the whole window.
		expect(frame.style.height).toBe("600px");
		rerender(<EcoDataTable title="Quotes" columns={[]} rows={[]} />);
		expect(frame.style.height).toBe("");
		expect(frame.classList.contains("dtable--fill")).toBe(false);
	});
});
