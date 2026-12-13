import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import ExamsOverviewPage from "./ExamsOverviewPage";
import { TrialExam } from "../context/TrialCatalogContext";
import { loadExamRoomResults } from "../services/examRoomDashboardService";

const mockNavigate = jest.fn();
let mockLevel = "B1";
let mockReadingHistory = [];
let mockAuth = {};

jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

jest.mock("../context/ExamContext", () => ({
  useExam: () => ({ level: mockLevel }),
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => mockAuth,
}));

jest.mock("./PersonalExamCountdown", () => () => null);

jest.mock("../services/readingPracticeHistory", () => ({
  getReadingPracticeHistory: () => mockReadingHistory,
  getReadingPracticeStudentKey: () => "test-student",
}));

jest.mock("../services/examRoomDashboardService", () => ({
  loadExamRoomResults: jest.fn(),
}));

describe("simplified Exam Room overview", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockLevel = "B1";
    mockReadingHistory = [];
    mockAuth = {};
    loadExamRoomResults.mockReset();
  });

  it("keeps real progress metrics and makes the mock and four skills direct choices", () => {
    render(<ExamsOverviewPage />);

    expect(screen.getByRole("heading", { name: "Your B1 exam room" })).toBeInTheDocument();
    expect(screen.getByText("Scored practices")).toBeInTheDocument();
    expect(screen.getByText("Skills practised")).toBeInTheDocument();
    expect(screen.getByText("Latest score")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /skill practice coverage/i }))
      .toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText(/Coverage records practice, not an exam pass/i)).toBeInTheDocument();

    const mock = screen.getByRole("button", { name: "Start or resume a full mock exam" });
    expect(mock).toHaveTextContent("Start Mock Test");
    expect(mock).toHaveTextContent("Choose a mock");
    const progress = screen.getByRole("region", { name: "Exam room progress" });
    expect(mock.compareDocumentPosition(progress) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Practise Sprechen" }).compareDocumentPosition(progress) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText(/Option [12]/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Practise individual exam sections" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Recent results" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Daily warm-up" })).not.toBeInTheDocument();
    expect(screen.queryByText("Not yet practised")).not.toBeInTheDocument();
    fireEvent.click(mock);
    expect(mockNavigate).toHaveBeenLastCalledWith("/exams/mocks");

    [
      ["Lesen", "/exams/lesen"],
      ["Hören", "/exams/horen"],
      ["Schreiben", "/exams/writing"],
      ["Sprechen", "/exams/speaking"],
    ].forEach(([title, path]) => {
      const card = screen.getByRole("button", { name: "Practise " + title });
      expect(card).toHaveTextContent("Practise " + title);
      fireEvent.click(card);
      expect(mockNavigate).toHaveBeenLastCalledWith(path);
    });
  });

  it.each(["C1", "C2"])(
    "does not imply an unpublished full %s mock is available",
    (level) => {
      mockLevel = level;
      render(<ExamsOverviewPage />);
      expect(screen.getByRole("button", { name: "Browse available exam practice" }))
        .toHaveTextContent("A complete " + level + " mock is not yet published");
      expect(screen.queryByRole("button", { name: "Start or resume a full mock exam" }))
        .not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Browse available exam practice" }));
      expect(mockNavigate).toHaveBeenCalledWith("/exams/mocks");
    },
  );

  it("puts a clear C1 starting action before the mock library", () => {
    mockLevel = "C1";
    render(<ExamsOverviewPage />);
    const next = screen.getByRole("region", { name: "What to practise next" });
    const library = screen.getByRole("button", { name: "Browse available exam practice" });
    expect(next.compareDocumentPosition(library) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(next).toHaveTextContent("Start with a C1 reading sample");
    fireEvent.click(within(next).getByRole("button", { name: "Practise C1 Lesen" }));
    expect(mockNavigate).toHaveBeenLastCalledWith("/exams/lesen");
    expect(screen.getByRole("button", { name: "Practise Hören" })).toBeEnabled();
  });

  it("uses saved C1 scores and real part sizes without selecting an unassessed result", async () => {
    mockLevel = "C1";
    mockAuth = { user: { uid: "test-student" }, idToken: "test-token" };
    loadExamRoomResults.mockResolvedValue({
      results: [
        { id: "reading", level: "C1", section: "lesen", setId: "c1-reading-sample-01", score: 22, total: 30,
          sectionScores: { teil1: 7, teil2: 4, teil3: 6, teil4: 5 } },
        { id: "failed", level: "C1", section: "hoeren", score: 0, total: 30, status: "technical-error" },
      ],
    });
    render(<ExamsOverviewPage />);
    expect(screen.getByText(/checking your saved results/i)).toBeInTheDocument();
    const next = screen.getByRole("region", { name: "What to practise next" });
    expect(await within(next).findByText(/latest Lesen practice was 73%.*Focus on Teil 2/)).toBeInTheDocument();
    expect(loadExamRoomResults).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Latest: 0%")).not.toBeInTheDocument();
  });

  it("keeps a useful C1 link when history fails without claiming there are no results", async () => {
    mockLevel = "C1";
    mockAuth = { user: { uid: "test-student" }, idToken: "test-token" };
    loadExamRoomResults.mockRejectedValue(new Error("history unavailable"));
    render(<ExamsOverviewPage />);
    expect(await screen.findByText(/saved results could not load/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practise C1 Lesen" })).toBeEnabled();
  });

  it("does not surface an unlocked C1 next step for a restricted trial", () => {
    mockLevel = "C1";
    render(<TrialExam.Provider value={{ locked: true, level: "C1" }}><ExamsOverviewPage /></TrialExam.Provider>);
    expect(screen.queryByRole("region", { name: "What to practise next" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Locked: Lesen" })).toBeInTheDocument();
  });

  it("keeps the recommendation, latest score and Exam File accessible without a history panel", () => {
    mockLevel = "A2";
    mockReadingHistory = [{
      id: "read-1", level: "A2", score: 8, total: 15,
      completedAt: "2026-10-08T10:00:00Z", title: "A2 Lesen sample",
    }];
    render(<ExamsOverviewPage />);

    expect(screen.queryByText("Warm-up in progress")).not.toBeInTheDocument();
    expect(screen.queryByText(/A2 Lesen sample/)).not.toBeInTheDocument();
    expect(screen.getByText("Latest: 53%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practise Lesen" })).toHaveTextContent("Suggested next");

    fireEvent.click(screen.getByRole("button", { name: "Exam File →" }));
    expect(mockNavigate).toHaveBeenLastCalledWith("/exams/file");
  });


});


test("locked catalogue does not recommend a paid skill", () => {
  mockLevel = "A2";
  render(<TrialExam.Provider value={{locked:true,id:null,level:"A2"}}><ExamsOverviewPage /></TrialExam.Provider>);
  mockNavigate.mockClear();
  const locked = screen.getByRole("button",{name:"Locked: Lesen"});
  expect(locked).toBeEnabled();
  fireEvent.click(locked);
  expect(screen.getByRole("dialog",{name:"Locked: Lesen"})).toBeInTheDocument();
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(screen.getByRole("link",{name:"Cancel"})).toHaveAttribute("href","/exams/overview");
  fireEvent.keyDown(screen.getByRole("dialog",{name:"Locked: Lesen"}), {key:"Escape"});
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.queryByRole("button",{name:"Practise recommended skill →"})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Browse exams →"}));
  expect(mockNavigate).toHaveBeenLastCalledWith("/exams/mocks");
});
test("trial recommendation opens only the designated mock", () => {
  mockLevel = "A2";
  const trial = {id:"a2-final-01",route:"/campus/course/a2-final-mock-exam"};
  render(<TrialExam.Provider value={trial}><ExamsOverviewPage /></TrialExam.Provider>);
  const mockEntry = screen.getByRole("button", { name: "Browse available exam practice" });
  expect(mockEntry).toHaveTextContent("Start Mock Test");
  expect(mockEntry).toHaveTextContent("Choose an available mock exam.");
  expect(mockEntry).not.toHaveTextContent("Browse practice");
  fireEvent.click(mockEntry);
  expect(mockNavigate).toHaveBeenLastCalledWith("/exams/mocks");
  fireEvent.click(screen.getByRole("button",{name:"Open trial practice →"}));
  expect(mockNavigate).toHaveBeenLastCalledWith(trial.route);
});


test("locked Exam File shows an explanation and trial overview omits history and warm-up", () => {
  mockLevel = "A2";
  mockNavigate.mockClear();
  render(<TrialExam.Provider value={{locked:true,id:null,level:"A2"}}><ExamsOverviewPage /></TrialExam.Provider>);
  expect(screen.queryByRole("region", { name: "Daily warm-up" })).not.toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Exam room progress" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Locked: Lesen" })).toHaveTextContent("Locked");
  fireEvent.click(screen.getByRole("button",{name:"🔒 Exam File"}));
  expect(screen.getByRole("dialog",{name:"Locked: Exam File"})).toBeInTheDocument();
  expect(mockNavigate).not.toHaveBeenCalled();
  expect(screen.getByRole("link",{name:"Pay now"})).toHaveAttribute("href","/mock/payment");
});

describe("ÖSD uses the same overview without Goethe data", () => {
  const osdOverview = {
    level: "B1", date: "2027-01-18", setDate: jest.fn(), locked: false,
    mock: { available: true, description: "Eight practice sets with three skills." },
    descriptions: { lesen: "Eight reading sets", hoeren: "Official listening materials", schreiben: "Eight writing sets", sprechen: "Eight speaking sets" },
    completedSkills: ["lesen", "sprechen"], reviewCount: 3,
  };
  beforeEach(() => {
    mockNavigate.mockClear();
    mockAuth = { user: { uid: "osd-student" }, idToken: "test-token" };
    mockReadingHistory = [{ id: "goethe-result", level: "B1", score: 30, total: 30 }];
    loadExamRoomResults.mockReset();
  });
  it("keeps the shared mock and skill cards, provider routes and distinct progress", () => {
    const { container } = render(<ExamsOverviewPage osdOverview={osdOverview} />);
    expect(screen.getByRole("heading", { name: "Your ÖSD B1 exam room" })).toBeInTheDocument();
    const mock = screen.getByRole("button", { name: "Start or resume ÖSD mock practice" });
    expect(mock).toHaveClass("exam-room-mock-entry");
    expect(mock).toHaveTextContent("Eight practice sets with three skills.");
    fireEvent.click(mock);
    expect(mockNavigate).toHaveBeenLastCalledWith("/exams/mocks?provider=osd");
    expect(container.querySelectorAll(".exam-room-skill")).toHaveLength(4);
    [["Lesen", "lesen"], ["Hören", "horen"], ["Schreiben", "writing"], ["Sprechen", "speaking"]].forEach(([title, path]) => {
      fireEvent.click(screen.getByRole("button", { name: "Practise " + title }));
      expect(mockNavigate).toHaveBeenLastCalledWith("/exams/" + path + "?provider=osd");
    });
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByText("Reviewed practices")).toBeInTheDocument();
    expect(screen.queryByText("Latest score")).not.toBeInTheDocument();
    expect(screen.queryByText("Latest: 100%")).not.toBeInTheDocument();
    expect(loadExamRoomResults).not.toHaveBeenCalled();
    expect(screen.getByLabelText("ÖSD exam date")).toHaveValue("2027-01-18");
    fireEvent.change(screen.getByLabelText("ÖSD exam date"), { target: { value: "2027-02-10" } });
    expect(osdOverview.setDate).toHaveBeenCalledWith("2027-02-10");
    fireEvent.click(screen.getByRole("button", { name: "Exam File →" }));
    expect(mockNavigate).toHaveBeenLastCalledWith("/exams/file?provider=osd");
  });
  it("does not advertise native mocks for unpublished levels", () => {
    render(<ExamsOverviewPage osdOverview={{ ...osdOverview, level: "C1", mock: { available: false, description: "Official model materials." } }} />);
    expect(screen.getByRole("button", { name: "Browse available ÖSD exam practice" })).toHaveTextContent("Official model materials.");
    expect(screen.queryByRole("region", { name: "What to practise next" })).not.toBeInTheDocument();
  });
  it("preserves existing trial locks", () => {
    render(<TrialExam.Provider value={{ locked: true, level: "B1" }}><ExamsOverviewPage osdOverview={{ ...osdOverview, locked: true }} /></TrialExam.Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Locked: Lesen" }));
    expect(screen.getByRole("dialog", { name: "Locked: Lesen" })).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Exam room progress" })).not.toBeInTheDocument();
  });
});
