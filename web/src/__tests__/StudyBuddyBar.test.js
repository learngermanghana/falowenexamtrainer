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

  it("keeps the typed draft across call and tools views without starting a call", async () => {
    render(<StudyBuddyBar studentProfile={{}} />);
    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));
    const input=screen.getByRole("textbox",{name:"Message Study Buddy"});
    await userEvent.type(input,"Warum ob?");
    for(const name of ["Call","More","Type"]){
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

  it("updates aria-expanded when toggling collapse", async () => {
    render(<StudyBuddyBar studentProfile={{}} />);

    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));

    const toggle = screen.getAllByRole("button", { name: /hide details/i })[0];
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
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

  it("shows mobile close button only when expanded", async () => {
    render(<StudyBuddyBar studentProfile={{}} />);

    expect(screen.queryByRole("button", { name: /^hide details$/i })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));


    expect(screen.getAllByRole("button", { name: /^hide details$/i })).toHaveLength(2);
  });

  it("toggles the progress details disclosure", async () => {
    render(<StudyBuddyBar studentProfile={{ latestScore: 72, attendanceRate: 85 }} />);

    await userEvent.click(screen.getByRole("button", { name: /reopen study buddy bar/i }));


    await userEvent.click(screen.getByRole("button",{name:"More"}));
    const progressToggle = screen.getByRole("button", { name: /show progress details/i });
    expect(progressToggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(progressToggle);

    expect(screen.getByRole("button", { name: /hide progress details/i })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/latest result/i)).toBeInTheDocument();
    expect(screen.getByText(/attendance/i)).toBeInTheDocument();
    expect(screen.getByText(/^weekly planner$/i)).toBeInTheDocument();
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
