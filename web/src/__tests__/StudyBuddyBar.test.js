import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../i18n";
import StudyBuddyBar from "../components/StudyBuddyBar";

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: "/campus/course/lesson/A2/21", search:"?live-pilot=1" }),
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ idToken: "token", user: { uid: "student-1" } }),
}));

describe("StudyBuddyBar", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("keeps the typed draft across Type and Call without starting a call", async () => {
    render(<StudyBuddyBar studentProfile={{}} />);
    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));
    const input=screen.getByRole("textbox",{name:"Message Study Buddy"});
    await userEvent.type(input,"Warum ob?");
    for(const name of ["Call","Type"]){
      const control=screen.getByRole("button",{name});
      await userEvent.click(control);
      expect(control).toHaveAttribute("aria-pressed","true");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
    expect(input).toHaveValue("Warum ob?");
  });

  it("starts as the bottom-right launcher without rendering the Study Buddy bar", () => {
    render(<StudyBuddyBar studentProfile={{}} />);

    expect(screen.getByRole("button", { name: /reopen study buddy bar/i })).toHaveClass("study-buddy-reopen");
    expect(document.body.querySelector(".study-buddy-bar")).not.toBeInTheDocument();
  });

  it("offers only Type and Call and closes back to the launcher", async () => {
    render(<StudyBuddyBar studentProfile={{}} />);
    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));
    const tools = screen.getByRole("group", { name: "Study Buddy tools" });
    expect(Array.from(tools.querySelectorAll("button"), button => button.textContent)).toEqual(["Type", "Call"]);
    expect(screen.queryByRole("button", { name: /contrast|details|more/i })).toBeNull();
    expect(screen.queryByText(/weekly planner/i)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /hide bar/i }));
    expect(screen.getByRole("button", { name: /reopen study buddy bar/i })).toBeInTheDocument();
  });

  it("docks an expanded panel on either side and resets without remounting", async () => {
    render(<StudyBuddyBar studentProfile={{}} />);
    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));

    const panel = document.body.querySelector(".study-buddy-bar");
    for (const [name, dock] of [["Dock left", "left"], ["Dock right", "right"], ["Reset position", "center"]]) {
      const control = screen.getByRole("button", { name, hidden: true });
      await userEvent.click(control);
      expect(panel).toHaveAttribute("data-study-buddy-dock", dock);
      expect(control).toHaveAttribute("aria-pressed", "true");
    }
    expect(document.body.querySelector(".study-buddy-bar")).toBe(panel);
  });

  it("renders the Study Buddy launcher in document.body so learning-page layouts cannot clip it", () => {
    const pageShell = document.createElement("div");
    pageShell.style.overflow = "hidden";
    pageShell.style.transform = "translateZ(0)";
    document.body.appendChild(pageShell);

    render(<StudyBuddyBar studentProfile={{}} />, { container: pageShell });

    const launcher = document.body.querySelector(".study-buddy-reopen");
    expect(launcher).toBeTruthy();
    expect(launcher.parentElement).toBe(document.body);
    expect(document.body.querySelector(".study-buddy-bar")).toBeNull();
  });

  it("restores a saved draggable launcher position", () => {
    localStorage.setItem(
      "studyBuddyLauncherPosition",
      JSON.stringify({ left: 24, top: 96 })
    );

    render(<StudyBuddyBar studentProfile={{}} />);

    const launcher = screen.getByRole("button", { name: /reopen study buddy bar/i });
    expect(launcher).toHaveStyle({
      left: "24px",
      top: "96px",
      right: "auto",
      bottom: "auto",
    });
    expect(launcher).toHaveAttribute("title", "Drag to move Study Buddy. Tap to open.");
  });

});
