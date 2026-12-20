import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { forwardRef, useState, type AnchorHTMLAttributes } from "react";
import { EcoAccountMenu, EcoAppShell, EcoCard, EcoDivider, EcoHero, EcoHeroPanelRow, EcoMasthead, EcoNavItem, EcoThread, EcoTimetable } from "../src/lib";

afterEach(() => {
	document.body.removeAttribute("data-rail");
});

const classes = (el: Element | null) => Array.from(el?.classList ?? []);

describe("EcoAppShell", () => {
	it("toggles body[data-rail] from rail / onRailChange and cleans up on unmount", () => {
		function Host() {
			const [rail, setRail] = useState(false);
			return <EcoAppShell brand="Ecosphere" brandSuffix="Campus" rail={rail} onRailChange={setRail} />;
		}
		const { container, unmount } = render(<Host />);
		expect(document.body.hasAttribute("data-rail")).toBe(false);
		expect(container.querySelector(".brand__t")?.textContent).toBe("E");
		expect(container.querySelector(".brand__w em")?.textContent).toBe("Campus");

		const railbtn = container.querySelector(".railbtn")!;
		fireEvent.click(railbtn);
		expect(document.body.hasAttribute("data-rail")).toBe(true);
		expect(classes(container.querySelector(".sidebar"))).toContain("is-rail");
		expect(railbtn.getAttribute("aria-expanded")).toBe("false");
		expect(railbtn.getAttribute("aria-label")).toBe("Expand sidebar");

		unmount();
		expect(document.body.hasAttribute("data-rail")).toBe(false);
	});

	it("mounts collapsed only when asked, and leaves another shell's rail alone", () => {
		document.body.setAttribute("data-rail", "");
		const { unmount } = render(<EcoAppShell />);
		expect(document.body.hasAttribute("data-rail")).toBe(true);
		unmount();
		expect(document.body.hasAttribute("data-rail")).toBe(true);
		document.body.removeAttribute("data-rail");
		render(<EcoAppShell defaultRail />);
		expect(document.body.hasAttribute("data-rail")).toBe(true);
	});

	it("opens the drawer from the burger and closes it on Escape and scrim click", () => {
		const onOpenChange = vi.fn();
		const { container } = render(
			<EcoAppShell where="Requests" onOpenChange={onOpenChange} nav={<EcoNavItem label="Home" href="/" />} />,
		);
		expect(container.querySelector(".topbar__where")?.textContent).toBe("Requests");
		const burger = screen.getByRole("button", { name: "Open navigation" });
		fireEvent.click(burger);
		expect(classes(container.querySelector(".sidebar"))).toContain("is-open");
		expect(classes(container.querySelector(".scrim"))).toContain("is-open");
		expect(burger.getAttribute("aria-expanded")).toBe("true");
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		// Focus moves into the drawer.
		expect(document.activeElement).toBe(screen.getByRole("link", { name: "Home" }));

		act(() => {
			document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
		});
		expect(classes(container.querySelector(".sidebar"))).not.toContain("is-open");
		// Focus returns to the burger.
		expect(document.activeElement).toBe(burger);

		fireEvent.click(burger);
		fireEvent.click(container.querySelector(".scrim")!);
		expect(classes(container.querySelector(".sidebar"))).not.toContain("is-open");
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});

	it("closes the drawer when a link inside the nav is followed", () => {
		const { container } = render(<EcoAppShell defaultOpen={false} nav={<a href="#a">A</a>} />);
		fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
		fireEvent.click(screen.getByText("A"));
		expect(classes(container.querySelector(".sidebar"))).not.toContain("is-open");
	});

	it("renders the slots in place", () => {
		const { container } = render(
			<EcoAppShell lockup={<b>Logo</b>} topbar={<h1>Title</h1>} topbarEnd={<button type="button">Me</button>} sidebarFoot={<i>v1</i>} className="app">
				Work
			</EcoAppShell>,
		);
		expect(container.querySelector(".sidebar__brand")?.innerHTML).toBe("<b>Logo</b>");
		expect(container.querySelector(".topbar__where")).toBeNull();
		expect(container.querySelector(".topbar h1")?.textContent).toBe("Title");
		expect(container.querySelector(".main.app .work")?.textContent).toBe("Work");
		expect(container.querySelector(".sidebar__foot i")?.textContent).toBe("v1");
	});
});

describe("EcoNavItem", () => {
	it("marks the active item with is-active and aria-current", () => {
		const { container } = render(<EcoNavItem label="Requests" icon="mail-line" href="/requests" active count={4} />);
		const a = container.querySelector("a.nav-item")!;
		expect(classes(a)).toContain("is-active");
		expect(a.getAttribute("aria-current")).toBe("page");
		expect(a.getAttribute("data-label")).toBe("Requests");
		expect(a.querySelector(".nav-item__label")?.textContent).toBe("Requests");
		expect(a.querySelector(".nav-item__n")?.textContent).toBe("4");
		expect(a.querySelector("i.ri-mail-line")?.getAttribute("aria-hidden")).toBe("true");
	});

	it("leaves an inactive item without aria-current", () => {
		const { container } = render(<EcoNavItem label="Search" href="/search" />);
		const a = container.querySelector("a")!;
		expect(classes(a)).not.toContain("is-active");
		expect(a.hasAttribute("aria-current")).toBe(false);
	});

	it("falls back to a plain link when `to` is set without a link component", () => {
		const { container } = render(<EcoNavItem label="Dashboard" to="/dashboard" />);
		expect(container.querySelector("a")?.getAttribute("href")).toBe("/dashboard");
	});

	it("prevents the default only when there is no destination", () => {
		const onClick = vi.fn();
		const { container, rerender } = render(<EcoNavItem label="Inbox" onClick={onClick} />);
		const a = container.querySelector("a")!;
		expect(a.getAttribute("href")).toBe("#");
		expect(fireEvent.click(a)).toBe(false); // default prevented
		expect(onClick).toHaveBeenCalledTimes(1);
		rerender(<EcoNavItem label="Inbox" href="/inbox" onClick={onClick} />);
		expect(fireEvent.click(a)).toBe(true);
	});

	it("renders through a router link component with `as`", () => {
		const navigate = vi.fn();
		const Link = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(function Link({ to, onClick, ...rest }, ref) {
			return (
				<a
					ref={ref}
					href={`/app${to}`}
					{...rest}
					onClick={(e) => {
						onClick?.(e);
						if (!e.defaultPrevented) {
							e.preventDefault();
							navigate(to);
						}
					}}
				/>
			);
		});
		let el: HTMLAnchorElement | null = null;
		render(
			<EcoNavItem
				ref={(n) => {
					el = n;
				}}
				as={Link}
				to="/reports"
				label="Reports"
				icon="bar-chart-line"
				active
			/>,
		);
		const a = screen.getByRole("link", { name: "Reports" });
		expect(el).toBe(a);
		expect(a.getAttribute("href")).toBe("/app/reports");
		expect(a.className).toBe("nav-item is-active");
		expect(a.getAttribute("aria-current")).toBe("page");
		expect(a.getAttribute("data-label")).toBe("Reports");
		fireEvent.click(a);
		expect(navigate).toHaveBeenCalledWith("/reports");
	});
});

describe("EcoHero", () => {
	it("renders the highlighted part of the line in .hi", () => {
		const { container } = render(<EcoHero eyebrow="Saturday, 8 August" count={14} unit="requests" line="are waiting on" highlight="an owner" />);
		expect(container.querySelector(".hero__n")?.textContent).toBe("14");
		expect(container.querySelector(".hero__unit")?.textContent).toBe("requests");
		expect(container.querySelector(".hero__line .hi")?.textContent).toBe("an owner");
		expect(container.querySelector(".hero__line")?.textContent).toBe("are waiting on an owner");
		expect(container.querySelector(".panel")).toBeNull();
	});

	it("renders the panel with its rows", () => {
		const onClick = vi.fn();
		const { container } = render(<EcoHero panelCount={2} panelLabel="Reminders due" panel={<EcoHeroPanelRow name="Kiara Casmer" hint="6 days" onClick={onClick} />} />);
		expect(container.querySelector(".panel__n")?.textContent).toBe("2");
		const row = screen.getByRole("button");
		expect(row.querySelector(".prow__av")?.textContent).toBe("KC");
		fireEvent.click(row);
		expect(onClick).toHaveBeenCalledTimes(1);
	});
});

describe("EcoHeroPanelRow", () => {
	it("is a link with href and forwards its ref", () => {
		let el: HTMLElement | null = null;
		render(
			<EcoHeroPanelRow
				ref={(n) => {
					el = n;
				}}
				name="Analytics warehouse"
				href="/r/1"
			/>,
		);
		const a = screen.getByRole("link");
		expect(el).toBe(a);
		expect(a.hasAttribute("type")).toBe(false);
		expect(a.querySelector(".prow__av")?.textContent).toBe("AW");
	});
});

describe("EcoAppShell userPlacement (vue-ecosphere 1.12.0)", () => {
	const user = <button className="avatar" type="button">AJ</button>;
	const where = (props: Record<string, unknown>) => {
		const { container } = render(<EcoAppShell user={user} {...props} />);
		const found = {
			sidebar: !!container.querySelector(".sidebar__me .sidebar__user .avatar"),
			topbar: !!container.querySelector(".topbar .avatar"),
			rails: container.querySelectorAll(".sidebar .railbtn").length,
			beside: !!container.querySelector(".sidebar__me .railbtn"),
		};
		return found;
	};

	it("auto follows topbarStyle: the foot only with none", () => {
		expect(where({})).toMatchObject({ sidebar: false, topbar: true, rails: 1 });
		expect(where({ userPlacement: "auto" })).toMatchObject({ sidebar: false, topbar: true });
		expect(where({ topbarStyle: "none" })).toMatchObject({ sidebar: true, topbar: false, rails: 1, beside: true });
	});

	it("sidebar always puts user in the foot beside the rail button, never the topbar", () => {
		for (const topbarStyle of ["inset", "island", "static", "none"]) {
			expect(where({ userPlacement: "sidebar", topbarStyle })).toMatchObject({ sidebar: true, topbar: false, rails: 1, beside: true });
		}
	});

	it("topbar always puts user in the topbar", () => {
		expect(where({ userPlacement: "topbar" })).toMatchObject({ sidebar: false, topbar: true });
		expect(where({ userPlacement: "topbar", topbarStyle: "none" })).toMatchObject({ sidebar: false, topbar: true });
	});

	it("keeps the rail button alone without a user", () => {
		const { container } = render(<EcoAppShell userPlacement="sidebar" />);
		expect(container.querySelector(".sidebar__me")).toBeNull();
		expect(container.querySelectorAll(".sidebar .railbtn")).toHaveLength(1);
	});
});

describe("EcoCard", () => {
	it("renders the head only when it has something to show", () => {
		const { container, rerender } = render(<EcoCard>Body</EcoCard>);
		expect(container.querySelector(".card__head")).toBeNull();
		rerender(
			<EcoCard title="Upcoming" as="h3" actions={<button type="button">Calendar</button>} flush>
				Body
			</EcoCard>,
		);
		expect(container.querySelector(".card__head > h3.card-title")?.textContent).toBe("Upcoming");
		expect(container.querySelector<HTMLElement>(".card__body")!.classList).toContain("card__body--flush");
		expect(container.querySelector<HTMLElement>(".card__body")!.getAttribute("style")).toBeNull();
	});

	it("renders a subtitle under the title, in the head's text block (vue-ecosphere 1.9.0)", () => {
		const kids = (c: HTMLElement) => [...c.querySelectorAll(".card__head > div > *")].map((e) => e.className);
		const { container, rerender } = render(<EcoCard title="Running cost" subtitle="What the platform costs to run, before any tenant" />);
		expect(kids(container)).toEqual(["card-title", "card__sub"]);
		expect(container.querySelector("p.card__sub")?.textContent).toBe("What the platform costs to run, before any tenant");
		rerender(<EcoCard eyebrow="Platform" title="Running cost" subtitle={<b>Before any tenant</b>} />);
		expect(kids(container)).toEqual(["eyebrow", "card-title", "card__sub"]);
		expect(container.querySelector("p.card__sub")?.innerHTML).toBe("<b>Before any tenant</b>");
		// A subtitle alone renders the head; without one the head is unchanged.
		rerender(<EcoCard subtitle="Before any tenant">Body</EcoCard>);
		expect(container.querySelector(".card__head > div > p.card__sub")?.textContent).toBe("Before any tenant");
		expect(container.querySelector(".card-title")).toBeNull();
		rerender(<EcoCard title="Upcoming" />);
		expect(container.querySelector(".card__head")?.innerHTML).toBe('<h2 class="card-title">Upcoming</h2>');
	});

	it("wraps the footer in card__foot after the body, and flushFooter makes it flush (vue-ecosphere 1.10.0)", () => {
		const kids = (c: HTMLElement) => [...c.querySelector(".card")!.children].map((e) => e.className);
		const { container, rerender } = render(<EcoCard title="Applications" footer={<button type="button">View details</button>}>Body</EcoCard>);
		expect(kids(container)).toEqual(["card__head", "card__body", "card__foot"]);
		expect(container.querySelector(".card__foot > button")?.textContent).toBe("View details");
		rerender(<EcoCard flushFooter footer={<nav>pager</nav>}>Body</EcoCard>);
		expect(kids(container)).toEqual(["card__body", "card__foot card__foot--flush"]);
		rerender(<EcoCard title="Applications">Body</EcoCard>);
		expect(container.querySelector(".card__foot")).toBeNull();
	});
});

describe("EcoThread", () => {
	const messages = [
		{ day: "Today" },
		{ text: "Hey", time: "9:41 AM" },
		{ text: "Yes.", mine: true, time: "9:44 AM" },
		{ text: "Can we rotate them?", mine: true, time: "9:44 AM" },
	];

	it("groups bursts and sits inside .split.is-open", () => {
		const { container } = render(<EcoThread name="Kiara Casmer" messages={messages} />);
		expect(container.querySelector(".split.is-open .detail")).toBeTruthy();
		const b = container.querySelectorAll(".bubble");
		expect(classes(b[0])).toContain("bubble--last");
		expect(classes(b[1])).toContain("bubble--me");
		expect(classes(b[1])).not.toContain("bubble--last");
		expect(classes(b[2])).toEqual(expect.arrayContaining(["bubble--me", "bubble--cont", "bubble--last"]));
		expect(container.querySelector(".chatbox__in")?.getAttribute("placeholder")).toBe("Message Kiara");
		expect((container.querySelector(".chatbox__send") as HTMLButtonElement).disabled).toBe(true);
	});

	it("sends the trimmed draft on Enter or the button, then clears it", () => {
		const onSend = vi.fn();
		const onDraftChange = vi.fn();
		const { container } = render(<EcoThread name="Kiara" onSend={onSend} onDraftChange={onDraftChange} />);
		const box = container.querySelector(".chatbox__in") as HTMLTextAreaElement;
		const send = container.querySelector(".chatbox__send") as HTMLButtonElement;
		fireEvent.change(box, { target: { value: "  Hello  " } });
		expect(send.disabled).toBe(false);
		expect(onDraftChange).toHaveBeenLastCalledWith("  Hello  ");
		fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
		expect(onSend).not.toHaveBeenCalled();
		fireEvent.keyDown(box, { key: "Enter" });
		expect(onSend).toHaveBeenCalledWith("Hello");
		expect(box.value).toBe("");
		expect(onDraftChange).toHaveBeenLastCalledWith("");
		fireEvent.change(box, { target: { value: "Again" } });
		fireEvent.click(send);
		expect(onSend).toHaveBeenLastCalledWith("Again");
	});

	it("is controlled through draft / onDraftChange", () => {
		function Host() {
			const [draft, setDraft] = useState("Hi");
			return (
				<>
					<EcoThread name="Kiara" draft={draft} onDraftChange={setDraft} />
					<output>{draft}</output>
				</>
			);
		}
		const { container } = render(<Host />);
		const box = container.querySelector(".chatbox__in") as HTMLTextAreaElement;
		expect(box.value).toBe("Hi");
		fireEvent.change(box, { target: { value: "Hi there" } });
		expect(container.querySelector("output")?.textContent).toBe("Hi there");
	});

	it("reports the header and attach buttons, and hides them with actions={false}", () => {
		const onDetails = vi.fn();
		const onClose = vi.fn();
		const onAttach = vi.fn();
		const { rerender } = render(<EcoThread name="Kiara" onDetails={onDetails} onClose={onClose} onAttach={onAttach} />);
		fireEvent.click(screen.getByRole("button", { name: "Record details" }));
		fireEvent.click(screen.getByRole("button", { name: "Close conversation" }));
		fireEvent.click(screen.getByRole("button", { name: "Attach a file" }));
		expect([onDetails, onClose, onAttach].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
		rerender(<EcoThread name="Kiara" actions={false} />);
		expect(screen.queryByRole("button", { name: "Record details" })).toBeNull();
	});

	it("scrolls to the newest message when one arrives", () => {
		const { container, rerender } = render(<EcoThread name="Kiara" messages={messages.slice(0, 2)} />);
		const scroll = container.querySelector(".th__scroll") as HTMLElement;
		Object.defineProperty(scroll, "scrollHeight", { configurable: true, value: 480 });
		rerender(<EcoThread name="Kiara" messages={messages} />);
		expect(scroll.scrollTop).toBe(480);
	});
});

describe("EcoTimetable", () => {
	const props = {
		days: [{ label: "Mon", date: 14, today: true }],
		rows: [
			{ label: "P1 · 8:00", start: "8:00", end: "8:50" },
			{ label: "P2 · 8:50", start: "8:50", end: "9:40" },
			{ label: "10:30", start: "9:40", end: "10:00", break: true },
		],
		events: [
			{ day: 0, start: "8:50", end: "9:40", title: "English", subject: 3 as const, crit: true },
			{ day: 0, start: "8:00", end: "9:40", title: "Double", subject: 1 as const },
		],
		now: { day: 0, time: "8:25" },
	};

	it("positions events by time on 56px rows", () => {
		const { container } = render(<EcoTimetable {...props} />);
		const evts = container.querySelectorAll<HTMLElement>(".evt");
		expect(evts[0].style.top).toBe("58px");
		expect(evts[0].style.height).toBe("52px");
		expect(classes(evts[0])).toEqual(expect.arrayContaining(["subj3", "is-warn", "evt--crit"]));
		expect(evts[1].style.height).toBe("108px");
		expect(container.querySelector<HTMLElement>(".ttbreak")!.style.top).toBe("114px");
		expect(container.querySelector<HTMLElement>(".tt__now")!.style.top).toBe("28px");
	});

	it("reports lessons and empty slots", () => {
		const onSelect = vi.fn();
		const onSlot = vi.fn();
		const slot = { day: 0, start: "8:00", end: "8:50" };
		render(<EcoTimetable {...props} events={props.events.slice(1)} slots={[slot]} onSelect={onSelect} onSlot={onSlot} subjects={["Maths"]} />);
		fireEvent.click(screen.getByText("Double"));
		expect(onSelect).toHaveBeenCalledWith(props.events[1]);
		fireEvent.click(screen.getByText("+ Free"));
		expect(onSlot).toHaveBeenCalledWith(slot);
		expect(screen.getByText("Maths").closest(".legend")).toBeTruthy();
	});
});

describe("EcoDivider", () => {
	it("is a plain hr without a label", () => {
		const { container, rerender } = render(<EcoDivider />);
		expect(container.firstElementChild?.tagName).toBe("HR");
		expect(classes(container.firstElementChild)).toEqual(["divider"]);
		rerender(<EcoDivider first />);
		expect(classes(container.firstElementChild)).toContain("divider--first");
	});

	it("labels a separator rule, at the start by default or centred", () => {
		const { container, rerender } = render(<EcoDivider label="Guardian details" />);
		const d = container.firstElementChild!;
		expect(d.tagName).toBe("DIV");
		expect(d.getAttribute("role")).toBe("separator");
		expect(classes(d)).toEqual(expect.arrayContaining(["divider", "divider--label", "divider--start"]));
		const t = d.querySelector(".divider__t")!;
		expect(t.textContent).toBe("Guardian details");
		expect(d.getAttribute("aria-labelledby")).toBe(t.id);
		rerender(<EcoDivider label="Guardian details" align="center" first />);
		expect(classes(container.firstElementChild)).toEqual(expect.arrayContaining(["divider--center", "divider--first"]));
		expect(classes(container.firstElementChild)).not.toContain("divider--start");
	});

	it("takes the label from children", () => {
		const { container } = render(
			<EcoDivider>
				<span>Fees</span>
			</EcoDivider>,
		);
		expect(container.firstElementChild?.getAttribute("role")).toBe("separator");
		expect(container.querySelector(".divider__t span")?.textContent).toBe("Fees");
	});
});

describe("EcoMasthead", () => {
	it("follows a scrolling container, and stops on unmount", async () => {
		const pane = document.createElement("div");
		document.body.appendChild(pane);
		const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
			cb(0);
			return 1;
		});
		const { container, unmount } = render(<EcoMasthead eyebrow="2025–26" title="Northwind" scroller={pane} />);
		const header = container.querySelector<HTMLElement>(".mast")!;
		expect(header.style.animationDelay).toBe("0s");
		pane.scrollTop = 48;
		pane.dispatchEvent(new Event("scroll"));
		expect(header.style.animationDelay).toBe(`${-0.5 * 0.999}s`);
		unmount();
		pane.scrollTop = 96;
		pane.dispatchEvent(new Event("scroll"));
		raf.mockRestore();
		pane.remove();
	});
});

describe("EcoAppShell work area", () => {
	it("renders the work area as the main landmark, or a div when the children bring their own", () => {
		const { container, unmount } = render(
			<EcoAppShell>
				<p>Content</p>
			</EcoAppShell>,
		);
		expect(container.querySelector("main.work p")?.textContent).toBe("Content");
		expect(container.querySelectorAll("main")).toHaveLength(1);
		unmount();
		const d = render(
			<EcoAppShell contentTag="div">
				<main>Own</main>
			</EcoAppShell>,
		);
		expect(d.container.querySelector("div.work")).not.toBeNull();
		expect(d.container.querySelectorAll("main")).toHaveLength(1);
	});
});

describe("EcoAppShell drawer (1.2.1)", () => {
	it("mounting with the drawer open moves focus into it and closes on Escape", async () => {
		const onOpenChange = vi.fn();
		const { unmount } = render(
			<EcoAppShell open onOpenChange={onOpenChange} nav={<a href="/x">Inbox</a>} />,
		);
		await act(() => new Promise<void>((r) => setTimeout(r, 0)));
		expect(document.activeElement?.textContent).toBe("Inbox");
		act(() => {
			document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
		});
		expect(onOpenChange).toHaveBeenCalledWith(false);
		unmount();
	});
});

describe("EcoAccountMenu (vue-ecosphere 1.11.0)", () => {
	const items = [{ label: "Profile", value: "profile" }, { type: "separator" as const }, { label: "Sign out", value: "signout", danger: true }];

	it("renders the name and detail in one trigger button, with initials and a decorative chevron", () => {
		const { container } = render(<EcoAccountMenu name="alex jordan smith" detail="Owner" items={items} />);
		const btn = container.querySelector("button.acct")!;
		expect(btn.querySelector(".acct__name")?.textContent).toBe("alex jordan smith");
		expect(btn.querySelector(".acct__detail")?.textContent).toBe("Owner");
		expect(btn.querySelector(".avatar.avatar--sm")?.textContent).toBe("AJ");
		expect(btn.querySelector("i.ri-expand-up-down-line")?.getAttribute("aria-hidden")).toBe("true");
		expect(btn.getAttribute("aria-label")).toBe("Account, alex jordan smith");
	});

	it("takes its own initials, photo and label", () => {
		const { container, rerender } = render(<EcoAccountMenu name="Alex Jordan" initials="XY" label="Your account" items={items} />);
		expect(container.querySelector(".avatar")?.textContent).toBe("XY");
		expect(container.querySelector("button.acct")?.getAttribute("aria-label")).toBe("Your account");
		rerender(<EcoAccountMenu name="Alex Jordan" src="/a.png" items={items} />);
		expect(container.querySelector(".avatar img")?.getAttribute("src")).toBe("/a.png");
	});

	it("opens the items and calls onSelect with the chosen value", () => {
		const onSelect = vi.fn();
		const { container } = render(<EcoAccountMenu name="Alex Jordan" detail="Owner" items={items} onSelect={onSelect} />);
		expect(container.querySelector('[role="menu"]')!.classList.contains("is-open")).toBe(false);
		fireEvent.click(container.querySelector("button.acct")!);
		expect(container.querySelector('[role="menu"]')!.classList.contains("is-open")).toBe(true);
		const opts = [...container.querySelectorAll('[role="menuitem"]')];
		expect(opts.map((o) => o.textContent)).toEqual(["Profile", "Sign out"]);
		fireEvent.click(opts[1]);
		expect(onSelect).toHaveBeenCalledWith("signout");
		expect(container.querySelector(".menu .acct__head .acct__name")?.textContent).toBe("Alex Jordan");
	});

	it("replaces the menu header with `head`", () => {
		const { container } = render(<EcoAccountMenu name="Alex Jordan" items={items} head={<p className="mine">Signed in</p>} />);
		expect(container.querySelector(".acct__head")).toBeNull();
		expect(container.querySelector(".menu .mine")?.textContent).toBe("Signed in");
	});
});
