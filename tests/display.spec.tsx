import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EcoAvatar, EcoBadge, EcoEmptyState, EcoKeyValue, EcoMeter, EcoPlaceholder, EcoPlanCard, EcoScore, EcoSkeleton, EcoTag, EcoTags } from "../src/lib";

const classes = (el: Element | null) => Array.from(el?.classList ?? []);

describe("EcoBadge", () => {
	it("renders a status badge with a dot", () => {
		const { container } = render(<EcoBadge tone="success" label="Resolved" />);
		const b = container.firstElementChild!;
		expect(classes(b)).toEqual(["badge", "badge--success"]);
		expect(b.querySelector(".badge__dot")?.getAttribute("aria-hidden")).toBe("true");
		expect(b.textContent).toBe("Resolved");
	});

	it("drops the dot for neutral, the default tone", () => {
		const { container } = render(<EcoBadge label="Archived" />);
		expect(classes(container.firstElementChild)).toEqual(["badge", "badge--neutral"]);
		expect(container.querySelector(".badge__dot")).toBeNull();
	});

	it("renders a notification count, capped by max", () => {
		const { container } = render(<EcoBadge count={128} max={99} />);
		expect(classes(container.firstElementChild)).toEqual(["badge", "badge--notification"]);
		expect(container.textContent).toBe("99+");
		const a = render(<EcoBadge count={9} tone="accent" />);
		expect(classes(a.container.firstElementChild)).toContain("badge--accent");
		expect(a.container.querySelector(".badge__dot")).toBeNull();
	});

	it("prefers children over label", () => {
		render(<EcoBadge tone="warning" label="Ignored">Due today</EcoBadge>);
		expect(screen.getByText("Due today")).toBeTruthy();
	});
});

describe("EcoAvatar", () => {
	it("takes word initials, not the first two letters", () => {
		expect(render(<EcoAvatar name="Alex Jordan" />).container.textContent).toBe("AJ");
		expect(render(<EcoAvatar name="Analytics warehouse" />).container.textContent).toBe("AW");
		expect(render(<EcoAvatar name="Aarav Nilesh Shah" />).container.textContent).toBe("AS");
	});

	it("is decorative by default and sized by modifier", () => {
		const { container } = render(<EcoAvatar name="Kim Cho" size="xs" />);
		const a = container.firstElementChild!;
		expect(a.getAttribute("aria-hidden")).toBe("true");
		expect(classes(a)).toEqual(["avatar", "avatar--xs"]);
		render(<EcoAvatar name="Felipe Alfaro" label="Felipe Alfaro" />);
		const l = screen.getByRole("img", { name: "Felipe Alfaro" });
		expect(l.hasAttribute("aria-hidden")).toBe(false);
	});

	it("shows a photo in place of the initials", () => {
		const { container } = render(<EcoAvatar name="Kim Cho" src="/kim.jpg" />);
		expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
		expect(container.textContent).toBe("");
	});
});

describe("EcoScore", () => {
	it("maps level to scN and formats a number as a percentage", () => {
		const { container } = render(<EcoScore level={4} value={72} />);
		expect(classes(container.firstElementChild)).toEqual(["score", "sc4"]);
		expect(container.textContent).toBe("72%");
	});
});

describe("EcoTags", () => {
	it("renders items as tags, or children instead", () => {
		const { container, rerender } = render(<EcoTags items={["Grade 8", "Bus 14"]} />);
		expect(Array.from(container.querySelectorAll(".tags > .tag")).map((t) => t.textContent)).toEqual(["Grade 8", "Bus 14"]);
		rerender(
			<EcoTags items={["ignored"]}>
				<EcoTag label="Robotics" />
			</EcoTags>,
		);
		expect(container.textContent).toBe("Robotics");
	});
});

describe("EcoMeter", () => {
	it("renders a bar with its width and figure", () => {
		const { container } = render(<EcoMeter value={61} state="warn" />);
		expect(classes(container.querySelector(".bar"))).toContain("bar--warn");
		expect(container.querySelector<HTMLElement>(".bar > span")!.style.width).toBe("61%");
		expect(container.querySelector(".num")?.textContent).toBe("61%");
	});

	it("clamps and renders a ring", () => {
		const { container } = render(<EcoMeter value={140} form="ring" state="ok" />);
		const ring = container.firstElementChild as HTMLElement;
		expect(classes(ring)).toEqual(["ring", "ring--ok"]);
		expect(ring.style.getPropertyValue("--v")).toBe("100%");
		expect(ring.querySelector("b")?.textContent).toBe("100%");
	});

	it("captions a ring with its label, and drops the figure from a bare bar", () => {
		const { container, rerender } = render(<EcoMeter value={92} form="ring" label="Attendance" />);
		expect(container.querySelector(".eyebrow")?.textContent).toBe("Attendance");
		rerender(<EcoMeter value={40} showValue={false} />);
		expect(classes(container.firstElementChild)).toEqual(["bar"]);
		expect(container.querySelector(".num")).toBeNull();
	});
});

describe("EcoKeyValue", () => {
	it("renders facts and a muted dash for an empty value", () => {
		const { container } = render(
			<EcoKeyValue
				grid
				items={[
					{ term: "Fragile", value: true },
					{ term: "Supplier", value: null },
				]}
			/>,
		);
		expect(classes(container.querySelector("dl"))).toEqual(["kv", "kv--grid"]);
		expect(container.querySelectorAll("dd")[0].textContent).toBe("Yes");
		expect(container.querySelector(".kv__empty .sr")?.textContent).toBe("Not recorded");
	});

	it("puts the title above the list and attributes on the dl", () => {
		const { container } = render(<EcoKeyValue title="Shipment" items={[{ term: "Units", value: 12, num: true }]} aria-label="Facts" />);
		expect(container.querySelector("h3.kv__h")?.textContent).toBe("Shipment");
		expect(container.querySelector("dl")?.getAttribute("aria-label")).toBe("Facts");
		expect(container.querySelector("dd")?.className).toBe("num");
	});
});

describe("EcoSkeleton", () => {
	it("wraps labelled shapes in a status region", () => {
		const { container } = render(<EcoSkeleton shape="row" count={3} label="Loading invoices…" heading />);
		const root = container.querySelector(".loading")!;
		expect(root.getAttribute("role")).toBe("status");
		expect(root.getAttribute("aria-label")).toBe("Loading invoices…");
		expect(container.querySelectorAll(".skelrow")).toHaveLength(3);
		expect(container.querySelector(".sr")?.textContent).toBe("Loading invoices…");
	});

	it("renders bare shapes without a label, and a visible line inline", () => {
		const { container, rerender } = render(<EcoSkeleton count={2} />);
		expect(container.querySelectorAll(":scope > .skel")).toHaveLength(2);
		expect(container.querySelector("[role=status]")).toBeNull();
		rerender(<EcoSkeleton label="Loading members…" layout="inline" />);
		const region = container.querySelector(".loading.loading--inline")!;
		expect(region.hasAttribute("aria-label")).toBe(false);
		expect(region.querySelector(".body-sm")?.textContent).toBe("Loading members…");
		rerender(<EcoSkeleton label="Loading options…" layout="line" />);
		expect(container.querySelector("p.loading.loading--line[role=status]")).toBeTruthy();
	});
});

describe("EcoEmptyState", () => {
	it("calls onAction from its primary button", () => {
		const onAction = vi.fn();
		render(<EcoEmptyState title="Nothing here yet." actionLabel="Add a record" actionIcon="add-line" onAction={onAction} />);
		fireEvent.click(screen.getByRole("button", { name: "Add a record" }));
		expect(onAction).toHaveBeenCalledTimes(1);
		expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Nothing here yet.");
	});

	it("drops the help line and the button when there is nothing to show", () => {
		const { container } = render(<EcoEmptyState title="Empty" as="h3" />);
		expect(container.querySelector(".empty__h")).toBeNull();
		expect(container.querySelector(".tries")).toBeNull();
		expect(container.querySelector("h3.empty__t")).toBeTruthy();
	});
});

describe("EcoPlaceholder", () => {
	it("sizes the hatch, and captions a scan", () => {
		const { container, rerender } = render(<EcoPlaceholder width="120px" height="180px" radius="4px" />);
		const ph = container.firstElementChild as HTMLElement;
		expect(ph.tagName).toBe("SPAN");
		expect([ph.style.width, ph.style.height, ph.style.borderRadius]).toEqual(["120px", "180px", "4px"]);
		rerender(<EcoPlaceholder caption="Page 2 of 4" />);
		expect(container.querySelector(".scan.ph .scan__cap")?.textContent).toBe("Page 2 of 4");
	});
});

describe("EcoPlanCard", () => {
	it("lists features and calls onChoose; picked makes the button primary", () => {
		const onChoose = vi.fn();
		const { container } = render(<EcoPlanCard picked title="Guided" price="₹1,299" features={["A", "B"]} onChoose={onChoose} />);
		expect(classes(container.firstElementChild)).toContain("plan--pick");
		expect(Array.from(container.querySelectorAll(".plan__l li")).map((l) => l.textContent)).toEqual(["A", "B"]);
		const button = screen.getByRole("button", { name: "Choose this plan" });
		expect(classes(button)).toContain("btn--primary");
		fireEvent.click(button);
		expect(onChoose).toHaveBeenCalledTimes(1);
	});
});

describe("EcoMeter accessibility", () => {
	it("exposes a bar as a named meter", () => {
		const { container } = render(<EcoMeter value={61.4} aria-label="Profile complete" className="x" />);
		const root = container.firstElementChild!;
		const bar = container.querySelector(".bar")!;
		expect(bar.getAttribute("role")).toBe("meter");
		expect(bar.getAttribute("aria-valuenow")).toBe("61");
		expect(bar.getAttribute("aria-valuemin")).toBe("0");
		expect(bar.getAttribute("aria-valuemax")).toBe("100");
		expect(bar.getAttribute("aria-valuetext")).toBe("61%");
		expect(bar.getAttribute("aria-label")).toBe("Profile complete");
		// The wrapper keeps className and other attributes, never the ARIA name.
		expect(classes(root)).toContain("x");
		expect(root.hasAttribute("aria-label")).toBe(false);
	});

	it("exposes a bar without its figure as a meter", () => {
		const { container } = render(<EcoMeter value={140} showValue={false} aria-labelledby="row-3" />);
		const el = container.firstElementChild!;
		expect(el.getAttribute("role")).toBe("meter");
		expect(el.getAttribute("aria-valuenow")).toBe("100");
		expect(el.getAttribute("aria-labelledby")).toBe("row-3");
	});

	it("names a ring by its label", () => {
		const { container } = render(<EcoMeter value={42} form="ring" label="Attendance" />);
		const ring = container.querySelector(".ring")!;
		expect(ring.getAttribute("role")).toBe("meter");
		expect(ring.getAttribute("aria-valuenow")).toBe("42");
		const id = ring.getAttribute("aria-labelledby")!;
		expect(id).toBeTruthy();
		expect(document.getElementById(id)?.textContent).toBe("Attendance");
	});

	it("exposes a ring without a label as a meter", () => {
		const { container } = render(<EcoMeter value={7} form="ring" aria-label="Done" />);
		const el = container.firstElementChild!;
		expect(el.getAttribute("role")).toBe("meter");
		expect(el.getAttribute("aria-valuenow")).toBe("7");
		expect(el.getAttribute("aria-label")).toBe("Done");
	});
});
