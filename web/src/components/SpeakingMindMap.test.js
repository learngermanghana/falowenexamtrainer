import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SpeakingMindMap from "./SpeakingMindMap";
import { B1_CLASS_PRESENTATION_CARDS } from "../data/b1ClassPresentationCards";
import {
  a2SpeakingMindMaps,
  getA2SpeakingMindMap,
  validateSpeakingMindMapConfig,
} from "../data/speakingMindMaps/a2";

const config = getA2SpeakingMindMap(18);

test("renders a central question with one visible connection per branch", () => {
  render(<SpeakingMindMap config={config} />);

  expect(screen.getByTestId("mind-map-centre")).toHaveTextContent(
    config.centralQuestion,
  );
  expect(screen.getAllByTestId("mind-map-connection")).toHaveLength(
    config.branches.length,
  );
  expect(screen.queryByText(/Speaking goal:/i)).not.toBeInTheDocument();
});

test("selects a branch and shows compact speaking support", async () => {
  render(<SpeakingMindMap config={config} />);

  await userEvent.click(
    screen.getByRole("button", { name: new RegExp(config.branches[1].label, "i") }),
  );

  expect(
    screen.getByRole("heading", { name: config.branches[1].label }),
  ).toBeInTheDocument();
  expect(within(screen.getByRole("article",{name:"Selected branch details"})).getByText(config.branches[1].guidingQuestion)).toBeInTheDocument();
  expect(screen.getAllByText(config.branches[1].sentenceStarter)[0]).toBeInTheDocument();
  expect(screen.getByText("Show model sentence")).toBeInTheDocument();
  expect(screen.getAllByText(config.branches[1].modelSentence)[0]).toBeInTheDocument();
});

test("moves through the configured speaking route", async () => {
  render(<SpeakingMindMap config={config} />);

  await userEvent.click(screen.getByRole("button", { name: /^Next$/i }));

  expect(
    screen.getByRole("heading", { name: config.branches[1].label }),
  ).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`2\\s*\\/\\s*${config.speakingRoute.length}`))).toBeInTheDocument();
});

test("starts A2 focus mode with speaking help open and allows it to collapse", async () => {
  const { container } = render(<SpeakingMindMap config={config} />);
  const root = container.querySelector("[data-speaking-mind-map]");

  expect(root).toHaveAttribute("data-focus-mode", "true");
  expect(root).toHaveAttribute("data-help-open", "true");
  expect(
    screen.getByRole("button", { name: "Collapse speaking help" }),
  ).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText("Speaking help is open by default so you do not miss it.")).toBeInTheDocument();

  await userEvent.click(
    screen.getByRole("button", { name: "Collapse speaking help" }),
  );

  expect(root).toHaveAttribute("data-help-open", "false");
  expect(
    screen.getByRole("button", { name: "Expand speaking help" }),
  ).toHaveAttribute("aria-expanded", "false");
});

test("allows focus mode to be disabled for advanced layouts", () => {
  const advancedConfig = {
    ...config,
    level: "B2",
    focusMode: false,
  };
  const { container } = render(<SpeakingMindMap config={advancedConfig} />);

  expect(
    container.querySelector("[data-speaking-mind-map]"),
  ).toHaveAttribute("data-focus-mode", "false");
  expect(
    screen.queryByRole("button", { name: "Expand speaking help" }),
  ).not.toBeInTheDocument();
});

test("handles missing configuration safely", () => {
  render(<SpeakingMindMap />);
  expect(
    screen.getByLabelText("Interactive brain map unavailable"),
  ).toBeInTheDocument();
});

test("declares a vertical connected mobile fallback", () => {
  render(<SpeakingMindMap config={config} />);
  expect(screen.getByTestId("mind-map-canvas")).toHaveAttribute(
    "data-mobile-layout",
    "vertical-connected",
  );
});

test("renders only one mind map root per component", () => {
  const { container } = render(<SpeakingMindMap config={config} />);
  expect(container.querySelectorAll("[data-speaking-mind-map]")).toHaveLength(1);
});

test("registry validates every A2 Teil 1 speaking mind map from Day 1 to Day 28", () => {
  expect(a2SpeakingMindMaps).toHaveLength(28);
  expect(
    a2SpeakingMindMaps.map((entry) => entry.day).sort((a, b) => a - b),
  ).toEqual(Array.from({ length: 28 }, (_, index) => index + 1));
  a2SpeakingMindMaps.forEach((entry) =>
    expect(validateSpeakingMindMapConfig(entry)).toBe(true),
  );
});

test("A2 Days 1 to 8 use topic-specific prompts instead of the generic template", () => {
  const earlyMaps = Array.from({ length: 8 }, (_, index) =>
    getA2SpeakingMindMap(index + 1),
  );

  expect(earlyMaps[0]).toEqual(
    expect.objectContaining({
      day: 1,
      title: "Small Talk",
      centralQuestion: "Wer bist du?",
    }),
  );

  earlyMaps.forEach((entry) => {
    expect(validateSpeakingMindMapConfig(entry)).toBe(true);
    entry.branches.forEach((branch) => {
      expect(branch.guidingQuestion).not.toMatch(/^Was sagst du über/i);
      expect(branch.sentenceStarter).not.toMatch(/^Bei .+ sage ich:/i);
      expect(branch.modelSentence).not.toContain(
        "einen einfachen Satz zum Thema",
      );
    });
  });
});

test("registry validation rejects incomplete configuration", () => {
  expect(
    validateSpeakingMindMapConfig({ level: "A2", day: 99, branches: [] }),
  ).toBe(false);
});

test.each([1, 15, 16, 28])("compact classroom speaking Day %i has exactly four useful points and one sample", async (day) => {
  const config = getA2SpeakingMindMap(day);
  render(<SpeakingMindMap config={config} compactClassPractice />);
  expect(screen.getAllByText(config.centralQuestion)).toHaveLength(1);
  expect(screen.getAllByTestId("mind-map-connection")).toHaveLength(4);
  const help = screen.getByRole("article", { name: "Key points and sample answer" });
  expect(within(help).getAllByRole("listitem")).toHaveLength(12);
  expect(screen.getAllByText("Show sample answer")).toHaveLength(1);
  expect(help.querySelector("details")).not.toHaveAttribute("open");
  expect(within(help).getByText(config.extraHelp.modelAnswer)).toBeInTheDocument();
  expect(screen.queryByText("Collapse speaking help")).not.toBeInTheDocument();
  expect(screen.queryByText("Show model sentence")).not.toBeInTheDocument();
  const next = screen.getByRole("button", {name: new RegExp(config.branches[1].label, "i")});
  await userEvent.click(next);
  expect(next).toHaveAttribute("aria-pressed", "true");
  expect(within(help).getByText(config.branches[1].sentenceStarter, {exact: false})).toBeInTheDocument();
});

test("all 28 canonical A2 maps provide four sets of three useful speaking phrases", () => {
  a2SpeakingMindMaps.forEach(config => {
    expect(config.branches).toHaveLength(4);
    config.branches.forEach(branch => {
      expect(branch.practicePhrases).toHaveLength(3);
      expect(new Set(branch.practicePhrases).size).toBe(3);
      branch.practicePhrases.forEach(phrase => expect(phrase).not.toBe(branch.label));
    });
  });
});

test("regular B1 presentation cards retain their outline and one complete model answer", () => {
  expect(Object.keys(B1_CLASS_PRESENTATION_CARDS)).toHaveLength(27);
  expect(B1_CLASS_PRESENTATION_CARDS[23]).toBeUndefined();
  Object.values(B1_CLASS_PRESENTATION_CARDS).forEach(card => {
    expect(card.branches.length).toBeGreaterThanOrEqual(5);
    card.branches.forEach(branch => {
      expect(branch.practicePhrases).toHaveLength(3);
      expect(new Set(branch.practicePhrases).size).toBe(3);
    });
    expect(card.modelAnswer).toBe(card.branches.map(b => b.modelSentence).join("\n\n"));
  });
});

test("B1 compact speaking tree uses the six existing Day 14 presentation points", async () => {
  const card = B1_CLASS_PRESENTATION_CARDS[14];
  const config = {level: "B1", day: 14, title: "Digitales Lernen", centralQuestion: card.prompt,
    branches: card.branches.map(b => ({...b, keywords:[b.label], sentenceStarter:b.starter})),
    extraHelp: {modelAnswer: card.modelAnswer}};
  render(<SpeakingMindMap config={config} compactClassPractice />);
  expect(screen.getAllByTestId("mind-map-connection")).toHaveLength(6);
  expect(screen.getAllByText(card.prompt)).toHaveLength(1);
  const help = screen.getByRole("article", {name:"Key points and sample answer"});
  expect(within(help).getAllByRole("listitem")).toHaveLength(18);
  expect(help.querySelector("details")).not.toHaveAttribute("open");
  expect(screen.getAllByText("Show sample answer")).toHaveLength(1);
  expect(screen.queryByText("Expand speaking help")).not.toBeInTheDocument();
  const button = screen.getByRole("button", {name:/Vorteile/});
  await userEvent.click(button);
  expect(button).toHaveAttribute("aria-pressed","true");
});
