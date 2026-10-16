import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Navbar from "@/components/Navbar";

jest.mock("next/navigation", () => ({ usePathname: () => "/" }));

const sectionIds = [
  "home",
  "projects",
  "about",
  "skills",
  "experience",
  "blog",
  "contact",
];
describe("navigation", () => {
  beforeEach(() => {
    Object.defineProperty(window, "scrollY", {
      value: 0,
      writable: true,
      configurable: true,
    });
    sectionIds.forEach((id, index) => {
      const section = document.createElement("section");
      section.id = id;
      section.getBoundingClientRect = () =>
        ({ top: index * 800 - window.scrollY }) as DOMRect;
      document.body.appendChild(section);
    });
  });
  afterEach(() =>
    document.querySelectorAll("section").forEach((section) => section.remove()),
  );

  it("marks the current section accessibly as the page scrolls", () => {
    render(<Navbar />);
    expect(
      screen.getByRole("link", { name: "Projects", exact: true }),
    ).not.toHaveAttribute("aria-current");
    act(() => {
      window.scrollY = 950;
      window.dispatchEvent(new Event("scroll"));
    });
    expect(
      screen.getByRole("link", { name: "Projects", exact: true }),
    ).toHaveAttribute("aria-current", "location");
    act(() => {
      window.scrollY = 3300;
      window.dispatchEvent(new Event("scroll"));
    });
    expect(
      screen.getByRole("link", { name: "Experience", exact: true }),
    ).toHaveAttribute("aria-current", "location");
    expect(
      screen.getByRole("link", { name: "Projects", exact: true }),
    ).not.toHaveAttribute("aria-current");
  });

  it("opens the mobile menu and dismisses it with Escape", async () => {
    const user = userEvent.setup();
    render(<Navbar />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      screen.getByRole("link", { name: "Contact", exact: true }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(
      screen.queryByRole("link", { name: "Contact", exact: true }),
    ).not.toBeInTheDocument();
  });
});
