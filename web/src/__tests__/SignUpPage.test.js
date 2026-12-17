import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../i18n";
import SignUpPage from "../components/SignUpPage";
import { isPaymentsEnabled } from "../lib/featureFlags";
import { useCoursePricing } from "../services/coursePricing";

const mockSignup = jest.fn();

jest.mock("../context/ExamContext", () => ({
  ALLOWED_LEVELS: ["A1", "A2", "B1", "B2", "C1", "C2"],
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    signup: mockSignup,
    authError: "",
    setAuthError: jest.fn(),
  }),
}));

jest.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

jest.mock("../services/levelStorage", () => ({
  savePreferredLevel: jest.fn(),
}));

jest.mock("../services/classSelectionStorage", () => ({
  loadPreferredClass: jest.fn(() => "A1 Test Class"),
  savePreferredClass: jest.fn(),
}));

jest.mock("../services/submissionService", () => ({
  rememberStudentCodeForEmail: jest.fn(),
}));

jest.mock("../lib/featureFlags", () => ({
  isPaymentsEnabled: jest.fn(() => false),
  isFalowenIOS: jest.fn(() => false),
}));

jest.mock("../lib/paystack", () => ({
  buildPaystackCheckoutLink: jest.fn(() => "https://pay.example/checkout"),
}));

jest.mock("../services/studentCode", () => ({
  generateStudentCode: jest.fn(() => "ABC123"),
}));

jest.mock("../data/classCatalog", () => ({
  classCatalog: {
    "A1 Test Class": { startDate: "2099-01-01", schedule: [] },
    "B2 Munich Klasse": { availability: "always", isSelfLearning: true, schedule: [] },
    "B2 Live Test": { startDate: "2099-01-01", schedule: [] },
    "C1 Self-learning": { availability: "always", isSelfLearning: true, schedule: [] },
  },
}));

jest.mock("../services/publicClassCatalogService", () => ({
  loadPublicClasses: jest.fn(() => Promise.resolve([])),
  findPublicClassName: jest.requireActual("../services/publicClassCatalogService").findPublicClassName,
  publicClassLabel: jest.fn((row) => row.title),
}));

jest.mock("../services/coursePricing", () => ({
  ...jest.requireActual("../services/coursePricing"),
  useCoursePricing: jest.fn(() => null),
  loadCoursePricing: jest.fn(() => Promise.reject(new Error("offline test"))),
}));

const fillAccount = async () => {
  await userEvent.type(screen.getByLabelText("First name (given name)"), "Test");
  await userEvent.type(screen.getByLabelText("Surname / family name"), "Learner");
  await userEvent.click(screen.getByRole("checkbox", { name: /I confirm this is the correct spelling/ }));
  await userEvent.type(screen.getByPlaceholderText("you@example.com"), "learner@example.com");
  await userEvent.type(screen.getByPlaceholderText("At least 8 characters with letters and numbers"), "password123");
  await userEvent.type(screen.getByPlaceholderText("Enter password again"), "password123");
};
const advanceLearning = async () => {
  await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
  await userEvent.click(screen.getByRole("radio", { name: "Language Courses (A1–C2)" }));
  await userEvent.click(await screen.findByRole("button", { name: /A1 Test Class/ }));
  await userEvent.click(screen.getByRole("button", { name: /Continue to contact details/ }));
};
const fillContact = async () => {
  await userEvent.type(screen.getByLabelText("Phone number"), "+233241234567");
  await userEvent.type(screen.getByLabelText("Address"), "12 Test Street");
  await userEvent.type(screen.getByLabelText("City / Town"), "Accra");
  await userEvent.type(screen.getByLabelText("Country of residence"), "Ghana");
  await userEvent.click(screen.getByRole("option", { name: "Ghana" }));
};

describe("three-step signup", () => {
  beforeEach(() => { jest.clearAllMocks(); mockSignup.mockResolvedValue({}); window.localStorage.clear(); window.history.replaceState({}, "", "/"); });
  afterEach(() => window.history.replaceState({}, "", "/"));
  it("shows only the account step first and validates before continuing", async () => {
    render(<SignUpPage />);
    expect(screen.getByText(/Step 1 of 3/)).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Phone number" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    expect(screen.getByText(/Step 1 of 3/)).toBeVisible();
    expect(screen.getByText("Enter your first name.")).toBeVisible();
    expect(mockSignup).not.toHaveBeenCalled();
  });
  it("keeps answers when moving back and never creates an account on Continue", async () => {
    render(<SignUpPage />);
    await fillAccount();
    await advanceLearning();
    expect(screen.getByText(/Step 3 of 3/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Back", exact: true }));
    expect(screen.getByRole("radio", { name: "Language Courses (A1–C2)" })).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Back", exact: true }));
    expect(screen.getByLabelText("First name (given name)")).toHaveValue("Test");
    expect(screen.getByLabelText("Surname / family name")).toHaveValue("Learner");
    expect(screen.getByPlaceholderText("Enter password again")).toHaveValue("password123");
    expect(mockSignup).not.toHaveBeenCalled();
  });
  it("requires choosing a country and provides offline country options", async () => {
    render(<SignUpPage />);
    await fillAccount();
    await advanceLearning();
    await userEvent.type(screen.getByLabelText("Phone number"), "+233241234567");
    await userEvent.type(screen.getByLabelText("Address"), "12 Test Street");
    await userEvent.type(screen.getByLabelText("City / Town"), "Accra");
    const picker = screen.getByLabelText("Country of residence");
    expect(picker).toHaveValue("");
    await userEvent.click(picker);
    expect(screen.getByRole("option", { name: "Ghana" })).toBeInTheDocument();
    await userEvent.type(picker, "Ger");
    expect(screen.getByRole("option", { name: "Germany" })).toBeInTheDocument();
    await userEvent.clear(picker);
    await userEvent.type(screen.getByLabelText("Emergency contact phone"), "+233209876543");
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    expect(await screen.findByText(/Select your country of residence/)).toBeVisible();
    expect(mockSignup).not.toHaveBeenCalled();
    await userEvent.type(picker, "Ghana");
    await userEvent.click(screen.getByRole("option", { name: "Ghana" }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith(
      "learner@example.com", "password123", expect.objectContaining({ countryCode: "GH", country: "Ghana", aiAssessmentAccepted: false }),
    ));
  });

  it("shows an official-name preview and clears confirmation after a spelling edit", async () => {
    render(<SignUpPage />);
    await userEvent.type(screen.getByLabelText("First name (given name)"), "Ama");
    await userEvent.type(screen.getByLabelText("Surname / family name"), "Mensah");
    expect(screen.getByText("Ama Mensah")).toBeVisible();
    await userEvent.click(screen.getByRole("checkbox", { name: /I confirm this is the correct spelling/ }));
    expect(screen.getByRole("checkbox", { name: /I confirm this is the correct spelling/ })).toBeChecked();
    await userEvent.type(screen.getByLabelText("Surname / family name"), "a");
    expect(screen.getByRole("checkbox", { name: /I confirm this is the correct spelling/ })).not.toBeChecked();
  });

  it("suggests a common email typo but only changes the address when accepted", async () => {
    render(<SignUpPage />);
    const email = screen.getByPlaceholderText("you@example.com");
    await userEvent.type(email, "student@gmial.com");
    expect(email).toHaveValue("student@gmial.com");
    expect(screen.getByText("student@gmail.com")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Use this email" }));
    expect(email).toHaveValue("student@gmail.com");
  });

  it("converts Nigerian local phone numbers to the correct country code", async () => {
    render(<SignUpPage />);
    await fillAccount(); await advanceLearning();
    await userEvent.type(screen.getByLabelText("Country of residence"), "Nigeria");
    await userEvent.click(screen.getByRole("option", { name: "Nigeria" }));
    expect(screen.getByText("+234")).toBeVisible();
    await userEvent.type(screen.getByLabelText("Phone number"), "0803 123 4567");
    await userEvent.type(screen.getByLabelText("City / Town"), "Lagos");
    await userEvent.type(screen.getByLabelText("Address"), "10 Marina");
    await userEvent.type(screen.getByLabelText("Emergency contact phone"), "0902 123 4567");
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith(
      "learner@example.com", "password123",
      expect.objectContaining({ countryCode: "NG", phone: "+2348031234567", emergencyContactPhone: "+2349021234567" }),
    ));
  });

  it("refuses the same emergency number even in a different Ghana format", async () => {
    render(<SignUpPage />);
    await fillAccount();
    await advanceLearning();
    await fillContact();
    const emergency = screen.getByLabelText("Emergency contact phone");
    await userEvent.type(emergency, "024 123 4567");
    expect(screen.getByText(/emergency contact must have a different phone number/i)).toBeVisible();
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    expect(mockSignup).not.toHaveBeenCalled();
    await userEvent.clear(emergency);
    await userEvent.type(emergency, "+233209876543");
    expect(screen.queryByText(/emergency contact must have a different phone number/i)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith(
      "learner@example.com", "password123",
      expect.objectContaining({
        phone: "+233241234567", emergencyContactPhone: "+233209876543",
      }),
    ));
  });

  it("requires emergency contact before creating the trial", async () => {
    render(<SignUpPage />);
    await fillAccount(); await advanceLearning(); await fillContact();
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    expect(await screen.findByText(/Add a valid emergency contact phone number/)).toBeVisible();
    expect(mockSignup).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText("Emergency contact phone"), "+233209876543");
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith("learner@example.com", "password123", expect.objectContaining({ program: "german", className: "A1 Test Class", phone: "+233241234567", address: "12 Test Street", location: "Accra", countryCode: "GH", country: "Ghana", courseType: "full_course", emergencyContactPhone: "+233209876543", paymentStatus: "pending", initialPaymentAmount: 0, trialStatus: "active" })));
  });
  it("recognizes Hamburg invitation and registers without trial, payment or a manual code", async () => {
    window.history.replaceState({}, "", "/signup?invite=UH-KISWAHILI-A1&program=german&level=B1");
    render(<SignUpPage />);
    await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    expect(screen.getByText(/University of Hamburg · Kiswahili A1/)).toBeVisible();
    expect(screen.getByRole("combobox", { name: /Which language/ })).toHaveValue("swahili");
    expect(screen.getByRole("combobox", { name: /Which language/ })).toBeDisabled();
    expect(screen.queryByRole("option", { name: "German" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Pay full fee now/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Continue to contact details/ }));
    await fillContact();
    await userEvent.type(screen.getByLabelText("Emergency contact phone"), "+233209876543");
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: /Register for complimentary course access/ }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith(
      "learner@example.com", "password123",
      expect.objectContaining({
        program: "swahili", level: "A1", className: "", universityInvitationCode: "UH-KISWAHILI-A1",
        status: "registered", trialStatus: "not_applicable",
        tuitionFee: null, balanceDue: null, paystackLink: "", paymentIntentAmount: null,
      }),
    ));
    expect(await screen.findByText(/awaiting instructor verification/i)).toBeVisible();
    window.history.replaceState({}, "", "/");
  });

  it("starts the Kiswahili workbook trial without assigning German tuition or a cohort", async () => {
    render(<SignUpPage />);
    await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Language Courses (A1–C2)" }));
    const language = screen.getByRole("combobox", { name: /Which language/ });
    expect(language).toHaveValue("german");
    await userEvent.click(screen.getByRole("button", { name: /Pay full fee now/ }));
    await userEvent.selectOptions(language, "swahili");
    expect(screen.queryByRole("button", { name: /Pay full fee now|A1 Test Class/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Continue to contact details/ }));
    await fillContact();
    await userEvent.type(screen.getByLabelText("Emergency contact phone"), "+233209876543");
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith("learner@example.com", "password123",
      expect.objectContaining({ program: "swahili", level: "A1", className: "", courseType: "full_course",
        tuitionFee: null, balanceDue: null, paystackLink: "", paymentIntentAmount: null, trialStatus: "active" })));
  });
  it("sends only exam registration data for exam preparation", async () => {
    mockSignup.mockResolvedValueOnce({ studentCode: "exam", trial: true });
    render(<SignUpPage />);
    await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    await userEvent.click(screen.getByRole("radio", { name: "German Exam Preparation (A1–C2)" }));
    await userEvent.selectOptions(screen.getByLabelText("German exam level"), "C2");
    expect(screen.queryByRole("button", { name: /Pay full fee now|A1 Test Class/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Continue to contact details/ }));
    expect(screen.queryByLabelText("Emergency contact phone")).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create exam account" }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith("learner@example.com", "password123", {
      courseType: "exam_preparation", level: "C2", name: "Test Learner", aiAssessmentAccepted: false,
    }));
  });

  it("registers a pending Professional German account without class or trial", async () => {
    mockSignup.mockResolvedValueOnce({studentCode:"professional"});
    render(<SignUpPage />); await fillAccount();
    await userEvent.click(screen.getByRole("button",{name:/Continue to your learning/}));
    await userEvent.click(screen.getByRole("radio", { name: "Professional German (A2–C1)" }));
    expect(screen.getByLabelText("Professional course")).toHaveValue("healthcare-de");
    await userEvent.selectOptions(screen.getByLabelText("Professional course"), "it-de");
    expect(screen.getByLabelText("Professional course")).toHaveValue("it-de");
    expect(screen.getByText(/Full verified payment is required before learning/)).toBeInTheDocument();
    expect(screen.getByText("GH₵499")).toBeInTheDocument();
    expect(screen.queryByRole("button",{name:/A1 Test Class|Pay full fee now/})).toBeNull();
    await userEvent.click(screen.getByRole("button",{name:/Continue to contact details/}));
    expect(screen.queryByLabelText("Emergency contact phone")).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    const aiPermission = screen.getByRole("checkbox", { name: /I allow Falowen to share/ });
    expect(aiPermission).not.toBeChecked();
    await userEvent.click(aiPermission);
    expect(aiPermission).toBeChecked();
    await userEvent.click(screen.getByRole("button",{name:"Create professional account"}));
    await waitFor(()=>expect(mockSignup).toHaveBeenCalledWith("learner@example.com","password123",{courseType:"professional_german",name:"Test Learner",professionalCourseId:"it-de",aiAssessmentAccepted:true}));
  });
  it("shows three mutually exclusive course cards and explains level-specific enrolment", async () => {
    render(<SignUpPage />); await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    const language = screen.getByRole("radio", { name: "Language Courses (A1–C2)" });
    const exams = screen.getByRole("radio", { name: "German Exam Preparation (A1–C2)" });
    const professional = screen.getByRole("radio", { name: "Professional German (A2–C1)" });
    await userEvent.click(language);
    expect(language).toBeChecked();
    expect(screen.getByText("Tuition and enrolment apply to your selected level.")).toBeVisible();
    expect(screen.getByRole("option", { name: "C2" })).toBeInTheDocument();
    await userEvent.click(exams);
    expect(exams).toBeChecked();
    expect(language).not.toBeChecked();
    expect(screen.queryByText("Tuition and enrolment apply to your selected level.")).toBeNull();
    await userEvent.click(professional);
    expect(professional).toBeChecked();
    expect(exams).not.toBeChecked();
  });
  it("restores an existing application course selection", async () => {
    window.localStorage.setItem("falowen:public-application-draft", JSON.stringify({ courseType: "exam_preparation", examLevel: "C2" }));
    render(<SignUpPage />);
    await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    expect(screen.getByRole("radio", { name: "German Exam Preparation (A1–C2)" })).toBeChecked();
    expect(screen.getByLabelText("German exam level")).toHaveValue("C2");
  });
  it("honors the requested industry over an older saved application", async () => {
    window.localStorage.setItem("falowen:public-application-draft", JSON.stringify({ courseType: "full_course", professionalCourseId: "healthcare-de" }));
    window.history.replaceState({}, "", "/signup?professionalCourseId=it-de");
    render(<SignUpPage />);
    await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    expect(screen.getByRole("radio", { name: "Professional German (A2–C1)" })).toBeChecked();
    expect(screen.getByLabelText("Professional course")).toHaveValue("it-de");
  });
  it("requires course type and class on step two", async () => {
    render(<SignUpPage />); await fillAccount();
    await userEvent.click(screen.getByRole("button", { name: /Continue to your learning/ }));
    await userEvent.click(screen.getByRole("button", { name: /Continue to contact details/ }));
    expect(screen.getByText(/Step 2 of 3/)).toBeVisible();
    expect(screen.getByText("Choose a course type.")).toBeVisible();
    expect(mockSignup).not.toHaveBeenCalled();
  });
  it("returns to the account step when the email is already registered", async () => {
    mockSignup.mockRejectedValueOnce({ code: "auth/email-already-in-use" });
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    render(<SignUpPage />); await fillAccount(); await advanceLearning(); await fillContact();
    await userEvent.type(screen.getByLabelText("Emergency contact phone"), "+233209876543");
    await userEvent.click(screen.getByRole("checkbox", { name: /terms.*privacy/i }));
    await userEvent.click(screen.getByRole("button", { name: "Create account & start 7-day trial" }));
    expect(await screen.findByText(/That email is already registered/)).toBeVisible();
    expect(screen.getByText(/Step 1 of 3/)).toBeVisible();
    expect(screen.getByPlaceholderText("you@example.com")).toHaveValue("learner@example.com");
    spy.mockRestore();
  });
});

test("a new phone signup sees the tuition and start choices before entering names", async () => {
  mockSignup.mockClear();
  const prev = window.matchMedia;
  window.matchMedia = jest.fn(() => ({ matches: true }));
  isPaymentsEnabled.mockReturnValue(true);
  useCoursePricing.mockReturnValue({
    configured: true,
    courses: { "german:A1": { original: 3000, total: 2100, percent: 30, endsAt: "2099-01-15T18:00:00Z" } },
  });
  try {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/signup");
    render(<SignUpPage />);
    expect(screen.getByText(/Step 1 of 3/)).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "First name (given name)" })).not.toBeInTheDocument();
    const fees = screen.getByRole("region", { name: "Your course" });
    expect(fees).toHaveTextContent(/3,000.*2,100/);
    expect(fees).toHaveTextContent(/30%.*Ghana time/);
    expect(screen.getByRole("button", { name: "Start 7-day trial" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Pay now" }));
    expect(screen.getByRole("radio", { name: /Part payment now/ })).toBeVisible();
    await userEvent.click(screen.getByRole("radio", { name: /Part payment now/ }));
    await userEvent.click(await screen.findByRole("button", { name: /A1 Test Class/ }));
    await userEvent.click(screen.getByRole("button", { name: /Continue to account details/ }));
    expect(screen.getByText(/Step 2 of 3/)).toBeVisible();
    expect(screen.getByRole("textbox", { name: "First name (given name)" })).toBeVisible();
    expect(mockSignup).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Back", exact: true }));
    expect(screen.getByRole("radio", { name: /Part payment now/ })).toBeChecked();
  } finally {
    window.matchMedia = prev;
    isPaymentsEnabled.mockReturnValue(false);
    useCoursePricing.mockReturnValue(null);
    window.history.replaceState({}, "", "/");
  }
});

test("phone signup shows GH₵2,000 and no 30% discount only on B2 and C1 self-study", async () => {
  const prev = window.matchMedia;
  window.matchMedia = jest.fn(() => ({ matches: true }));
  isPaymentsEnabled.mockReturnValue(true);
  useCoursePricing.mockReturnValue({
    configured:true,
    courses: {
      "german:A1": { total: 3000 },
      "german:B2": { original: 3000, total: 2100, percent: 30, endsAt: "2099-01-15T18:00:00Z" },
    },
    selfStudyCourses: {
      "german:B2": { className: "B2 Munich Klasse", original: 2000, total: 2000, percent: 0 },
      "german:C1": { className: "C1 Self-learning", original: 2000, total: 2000, percent: 0 },
    },
  });
  try {
    window.localStorage.clear();
    window.history.replaceState({}, "", "/signup");
    render(<SignUpPage />);
    const level = screen.getByRole("combobox", { name: /level/i });
    const selectedClass = screen.getByRole("combobox", { name: /class/i });
    const fees = screen.getByRole("region", { name: "Your course" });
    await userEvent.selectOptions(level, "B2");
    await waitFor(() => expect(selectedClass).toBeEnabled());
    await userEvent.selectOptions(selectedClass, "B2 Munich Klasse");
    expect(fees).toHaveTextContent(/2,000/);
    expect(fees).not.toHaveTextContent(/30%/);
    expect(screen.getByText(/Self-study · No live classes/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Pay now" }));
    expect(screen.queryByRole("radio", { name: /Part payment now/ })).toBeNull();
    await userEvent.selectOptions(selectedClass, "B2 Live Test");
    expect(fees).toHaveTextContent(/3,000.*2,100/);
    expect(fees).toHaveTextContent(/30%/);
    await userEvent.selectOptions(level, "C1");
    await waitFor(() => expect(selectedClass).toHaveValue("C1 Self-learning"));
    expect(fees).toHaveTextContent(/2,000/);
    expect(fees).not.toHaveTextContent(/30%/);
  } finally {
    window.matchMedia = prev;
    isPaymentsEnabled.mockReturnValue(false);
    useCoursePricing.mockReturnValue(null);
    window.history.replaceState({}, "", "/");
  }
});

test.each([
  ["B2", "B2 Munich Klasse"],
  ["C1", "C1 Self-learning"],
])("a %s course link selects the exact self-study class", async (level, className) => {
  const previous = window.matchMedia;
  window.matchMedia = jest.fn(() => ({ matches: true }));
  window.localStorage.clear();
  const query = new URLSearchParams({ program: "german", level, class: className });
  window.history.replaceState({}, "", "/signup?" + query);
  try {
    render(<SignUpPage />);
    await waitFor(() => expect(screen.getByRole("combobox", { name: /class/i })).toHaveValue(className));
    expect(screen.getByRole("combobox", { name: /level/i })).toHaveValue(level);
    expect(screen.getByText(/Self-study · No live classes/)).toBeVisible();
  } finally {
    window.matchMedia = previous;
    window.history.replaceState({}, "", "/");
  }
});
