import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { EcoButton, EcoIconButton, EcoLink, EcoSplitButton } from "../src/lib";
import { fakeLink } from "./fake-link";

describe("EcoButton", () => {
	it("renders the label, or children over it", () => {
		render(<EcoButton label="Save" />);
		expect(screen.getByRole("button").textContent).toBe("Save");
		render(<EcoButton label="Ignored">Children win</EcoButton>);
		expect(screen.getByText("Children win")).toBeTruthy();
	});

	it("calls onClick, and ignores clicks and submits while loading", () => {
		const onClick = vi.fn();
		const onSubmit = vi.fn((e: Event) => e.preventDefault());
		const { rerender } = render(
			<form onSubmit={(e) => onSubmit(e.nativeEvent)}>
				<EcoButton type="submit" onClick={onClick}>Save</EcoButton>
			</form>,
		);
		fireEvent.click(screen.getByRole("button"));
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(onSubmit).toHaveBeenCalledTimes(1);
		rerender(
			<form onSubmit={(e) => onSubmit(e.nativeEvent)}>
				<EcoButton type="submit" loading onClick={onClick}>Save</EcoButton>
			</form>,
		);
		const b = screen.getByRole("button");
		expect(b.getAttribute("aria-busy")).toBe("true");
		expect(b.getAttribute("aria-disabled")).toBe("true");
		expect((b as HTMLButtonElement).disabled).toBe(false); // keeps focus
		fireEvent.click(b);
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it("forwards its ref to the native element", () => {
		let el: HTMLElement | null = null;
		render(
			<EcoButton
				ref={(n) => {
					el = n;
				}}
			>
				Go
			</EcoButton>,
		);
		expect(el).toBeInstanceOf(HTMLButtonElement);
	});
});

describe("EcoIconButton", () => {
	it("toggles uncontrolled as a star", () => {
		const onPressedChange = vi.fn();
		render(<EcoIconButton label="Add star" labelPressed="Remove star" star onPressedChange={onPressedChange} />);
		const b = screen.getByRole("button");
		expect(b.getAttribute("aria-pressed")).toBe("false");
		fireEvent.click(b);
		expect(b.getAttribute("aria-pressed")).toBe("true");
		expect(b.getAttribute("aria-label")).toBe("Remove star");
		expect(b.querySelector("i")?.className).toBe("ri-star-fill");
		expect(onPressedChange).toHaveBeenLastCalledWith(true);
	});

	it("is controlled through pressed / onPressedChange", () => {
		function Pin() {
			const [on, setOn] = useState(false);
			return <EcoIconButton label="Pin" icon="pushpin-line" iconPressed="pushpin-fill" pressed={on} onPressedChange={setOn} />;
		}
		render(<Pin />);
		const b = screen.getByRole("button");
		fireEvent.click(b);
		expect(b.getAttribute("aria-pressed")).toBe("true");
		expect(b.querySelector("i")?.className).toBe("ri-pushpin-fill");
	});

	it("is a plain action button when unbound", () => {
		render(<EcoIconButton label="Search" icon="search-line" />);
		expect(screen.getByRole("button").hasAttribute("aria-pressed")).toBe(false);
	});
});

describe("EcoLink", () => {
	it("is a button without href and an anchor with it", () => {
		const { rerender } = render(<EcoLink>Mark all as read</EcoLink>);
		expect(screen.getByRole("button")).toBeTruthy();
		rerender(<EcoLink href="/all" arrow>View all</EcoLink>);
		expect(screen.getByRole("link").getAttribute("href")).toBe("/all");
	});
});

describe("EcoSplitButton", () => {
	it("toggles aria-expanded from the caret and reports both halves", () => {
		const onClick = vi.fn();
		const onMenu = vi.fn();
		const onOpenChange = vi.fn();
		render(<EcoSplitButton label="Send" menuLabel="Schedule send" onClick={onClick} onMenu={onMenu} onOpenChange={onOpenChange} />);
		const [main, caret] = screen.getAllByRole("button");
		fireEvent.click(main);
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(caret.getAttribute("aria-expanded")).toBe("false");
		fireEvent.click(caret);
		expect(caret.getAttribute("aria-expanded")).toBe("true");
		expect(onMenu).toHaveBeenCalledTimes(1);
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
	});
});

describe("router destinations (to + as)", () => {
	it("EcoButton renders through the link component, and as a button while disabled or loading", () => {
		const navigate = vi.fn();
		const Link = fakeLink(navigate);
		const { rerender } = render(
			<EcoButton variant="tertiary" as={Link} to="/requests" aria-current="page" icon="add-line">
				Requests
			</EcoButton>,
		);
		const a = screen.getByRole("link", { name: "Requests" });
		expect(a.getAttribute("href")).toBe("/app/requests");
		expect(a.className).toBe("btn btn--tertiary");
		expect(a.getAttribute("aria-current")).toBe("page");
		fireEvent.click(a);
		expect(navigate).toHaveBeenCalledWith("/requests");
		rerender(<EcoButton as={Link} to="/requests" loading>Requests</EcoButton>);
		expect(screen.queryByRole("link")).toBeNull();
		expect(screen.getByRole("button").getAttribute("aria-busy")).toBe("true");
		rerender(<EcoButton as={Link} to="/requests" disabled>Requests</EcoButton>);
		expect(screen.queryByRole("link")).toBeNull();
	});

	it("EcoButton: a string to without a link component is a plain link", () => {
		render(<EcoButton to="/docs">Docs</EcoButton>);
		expect(screen.getByRole("link").getAttribute("href")).toBe("/docs");
	});

	it("EcoLink renders through the link component, or a plain link for a string to", () => {
		const navigate = vi.fn();
		const Link = fakeLink(navigate);
		const { rerender } = render(<EcoLink as={Link} to={{ path: "/plans" }} arrow>See plans</EcoLink>);
		const a = screen.getByRole("link", { name: "See plans" });
		expect(a.getAttribute("href")).toBe("/app/plans");
		fireEvent.click(a);
		expect(navigate).toHaveBeenCalledWith({ path: "/plans" });
		rerender(<EcoLink to="/plans">See plans</EcoLink>);
		expect(screen.getByRole("link").getAttribute("href")).toBe("/plans");
		rerender(<EcoLink as={Link} to="/plans" disabled>See plans</EcoLink>);
		const off = screen.getByText("See plans").closest("a")!;
		expect(off.hasAttribute("href")).toBe(false);
		expect(off.getAttribute("aria-disabled")).toBe("true");
	});
});
