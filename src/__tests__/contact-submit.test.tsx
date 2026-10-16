import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Contact from "@/components/Contact";

describe("contact actions", () => {
  it("provides a direct email link and confirms a successful copy", async () => {
    const user = userEvent.setup();
    const writeText = jest
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(<Contact />);
    expect(
      screen.getByRole("link", { name: "mdkamrulislam.dev@gmail.com" }),
    ).toHaveAttribute("href", "mailto:mdkamrulislam.dev@gmail.com");
    await user.click(
      screen.getByRole("button", { name: "Copy email address" }),
    );
    expect(writeText).toHaveBeenCalledWith("mdkamrulislam.dev@gmail.com");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Email address copied.",
    );
  });

  it("keeps the email link available when clipboard access fails", async () => {
    const user = userEvent.setup();
    jest
      .spyOn(navigator.clipboard, "writeText")
      .mockRejectedValue(new Error("Permission denied"));
    render(<Contact />);
    await user.click(
      screen.getByRole("button", { name: "Copy email address" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Copy unavailable");
    expect(
      screen.queryByRole("button", { name: "Email copied" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "mdkamrulislam.dev@gmail.com" }),
    ).toHaveAttribute("href", "mailto:mdkamrulislam.dev@gmail.com");
  });
});
