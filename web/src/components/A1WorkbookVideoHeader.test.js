import {
  __private__,
  applyA1WorkbookVideoHeader,
  buildA1WorkbookVideoModel,
  extractYouTubeVideoId,
  resolveA1WorkbookVideoLesson,
} from "./A1WorkbookVideoHeader";

const buildWorkbookDom = () => {
  document.body.innerHTML = `
    <main class="layout-main">
      <div data-page-root>
        <div data-back-card><a href="/campus/course">Back to Course Book</a></div>
        <section data-hero><h1>Workbook title</h1></section>
        <section><h2>Teil 1</h2><input /></section>
      </div>
    </main>
  `;
};

describe("A1 workbook AI video header", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  test("extracts approved YouTube IDs and rejects placeholder values", () => {
    expect(extractYouTubeVideoId("https://youtu.be/ZE24QSbGaSo")).toBe("ZE24QSbGaSo");
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=ZE24QSbGaSo&feature=share"))
      .toBe("ZE24QSbGaSo");
    expect(extractYouTubeVideoId("https://www.youtube.com/embed/ZE24QSbGaSo"))
      .toBe("ZE24QSbGaSo");
    expect(extractYouTubeVideoId("https://youtu.be/a1-day0-tutorial")).toBe("");
  });

  test("resolves every registered A1 workbook route in workbook context", () => {
    const registeredLessons = __private__.alignedA1Lessons.filter((lesson) => lesson.workbookRoute);
    expect(registeredLessons.length).toBeGreaterThan(20);

    registeredLessons.forEach((lesson) => {
      const route = new URL(lesson.workbookRoute, "https://www.falowen.app");
      if (/^\/campus\/course\/lesson\/A1\/\d+$/i.test(route.pathname)) {
        route.searchParams.set("view", "workbook");
      }
      route.searchParams.set("chapter", lesson.chapter);
      if (lesson.assignmentId) route.searchParams.set("assignmentKey", lesson.assignmentId);

      expect(
        resolveA1WorkbookVideoLesson({
          pathname: route.pathname,
          search: route.search,
        })?.id,
      ).toBe(lesson.id);
    });
  });

  test("uses the dedicated Day 1 AI video instead of the teacher lecture", () => {
    const model = buildA1WorkbookVideoModel({
      pathname: "/campus/course/a1-day-1-greetings-workbook",
      search: "?assignmentKey=A1-0.1&assignmentId=A1-0.1&level=A1&radio=done",
    });

    expect(model).toEqual(
      expect.objectContaining({
        lessonId: "A1-0.1",
        day: 1,
        chapter: "0.1",
        youtubeId: "jZUBwUUtzJw",
        sourceUrl: "https://youtu.be/jZUBwUUtzJw",
      }),
    );
    expect(model.youtubeId).not.toBe("CqFbBQG9M3U");
  });

  test("resolves a tutor-marked named workbook with its dedicated AI video", () => {
    const model = buildA1WorkbookVideoModel({
      pathname: "/campus/course/a1-day-12-24-hour-clock-and-dates-workbook",
      search: "?assignmentKey=A1-8&level=A1",
    });

    expect(model).toEqual(
      expect.objectContaining({
        lessonId: "A1-8",
        day: 12,
        chapter: "8",
        title: "24 Hour Clock",
        assessmentLabel: "Tutor-marked assignment",
        youtubeId: "uj_HcFB3SHI",
      }),
    );
  });

  test("covers A1 self-practice workbook routes that do not end in workbook", () => {
    const model = buildA1WorkbookVideoModel({
      pathname: "/campus/course/modal-verbs-day-14-3-6",
    });

    expect(model).toEqual(
      expect.objectContaining({
        lessonId: "A1-3.6",
        assessmentLabel: "Self-practice",
        youtubeId: "Wkj1-TnNUxY",
      }),
    );
  });

  test("keeps only the two canonical top videos on every A1 self-practice route", () => {
    for (const pathname of [
      "/campus/course/a1-day-13-revision-numbers-time-and-prices-workbook",
      "/campus/course/modal-verbs-day-14-3-6",
    ]) {
      buildWorkbookDom();
      // Legacy AI video headers must never add a third YouTube iframe
      // below the teacher and AI resource cards on self-practice days.
      expect(applyA1WorkbookVideoHeader({ pathname })).toBe(0);
      expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeNull();
    }
  });

  test("removes a prior tutor video header when navigating into self-practice", () => {
    buildWorkbookDom();
    expect(applyA1WorkbookVideoHeader({
      pathname: "/campus/course/a1-day-12-24-hour-clock-and-dates-workbook",
      search: "?assignmentKey=A1-8&level=A1",
    })).toBe(1);
    expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeTruthy();
    expect(applyA1WorkbookVideoHeader({
      pathname: "/campus/course/a1-day-13-revision-numbers-time-and-prices-workbook",
    })).toBe(0);
    expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeNull();
  });

  test("does not embed on the dynamic A1 lesson hub unless view=workbook is explicit", () => {
    expect(
      resolveA1WorkbookVideoLesson({
        pathname: "/campus/course/lesson/A1/1",
        search: "?chapter=0.1",
      }),
    ).toBeNull();

    expect(
      resolveA1WorkbookVideoLesson({
        pathname: "/campus/course/lesson/A1/2",
        search: "?view=workbook&chapter=1.1&assignmentKey=A1-1.1",
      })?.id,
    ).toBe("A1-0.2_1.1");

    expect(
      resolveA1WorkbookVideoLesson({
        pathname: "/campus/course/lesson/A1/2",
        search: "?view=grammar&chapter=1.1",
      }),
    ).toBeNull();
  });

  test("removes an existing AI header when navigating from a workbook to the lesson hub", () => {
    buildWorkbookDom();
    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-day-1-greetings-workbook",
        search: "?assignmentKey=A1-0.1&radio=done",
      }),
    ).toBe(1);

    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/lesson/A1/1",
        search: "?chapter=0.1",
      }),
    ).toBe(0);
    expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeNull();
  });

  test("shows the approved Day 16 Chapter 10 Food and Daily Life AI video", () => {
    buildWorkbookDom();
    const route = {
      pathname: "/campus/course/a1-day-16-food-and-negation-kapitel-10-workbook",
      search: "?assignmentKey=A1-10&level=A1",
    };

    expect(buildA1WorkbookVideoModel(route)?.youtubeId).toBe("_CK6mKHlbNw");
    expect(applyA1WorkbookVideoHeader(route)).toBe(1);
    expect(document.querySelector('[data-a1-workbook-video-header="true"] iframe'))
      .toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/_CK6mKHlbNw");
  });

  test("does not show an AI lesson video placeholder on the A1 Final Mock Exam", () => {
    buildWorkbookDom();

    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-final-mock-exam",
      }),
    ).toBe(0);

    expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeNull();
  });

  test("places the AI video after Back and before the workbook hero without repeating the chapter title", () => {
    buildWorkbookDom();

    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-day-12-24-hour-clock-and-dates-workbook",
      }),
    ).toBe(1);

    const pageRoot = document.querySelector("[data-page-root]");
    const children = Array.from(pageRoot.children);
    const card = document.querySelector('[data-a1-workbook-video-header="true"]');
    expect(children.indexOf(card)).toBe(1);
    expect(card.nextElementSibling).toHaveAttribute("data-hero");
    expect(card).toHaveTextContent("AI lesson video");
    expect(card).not.toHaveTextContent("Kapitel 8");
    expect(card).not.toHaveTextContent("24 Hour Clock");
    expect(card.querySelector("iframe")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/uj_HcFB3SHI",
    );

    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-day-12-24-hour-clock-and-dates-workbook",
      }),
    ).toBe(1);
    expect(document.querySelectorAll('[data-a1-workbook-video-header="true"]')).toHaveLength(1);
  });

  test("falls back safely when the insertBefore reference is stale", () => {
    const container = document.createElement("div");
    const otherContainer = document.createElement("div");
    const staleReference = document.createElement("span");
    const node = document.createElement("section");

    otherContainer.appendChild(staleReference);

    expect(() =>
      __private__.safeInsertBefore(container, node, staleReference),
    ).not.toThrow();
    expect(container.lastElementChild).toBe(node);
  });

  test("allows the learner to collapse and reopen the video", () => {
    buildWorkbookDom();
    applyA1WorkbookVideoHeader({
      pathname: "/campus/course/a1-day-12-24-hour-clock-and-dates-workbook",
    });

    const card = document.querySelector('[data-a1-workbook-video-header="true"]');
    const button = card.querySelector("button");
    const body = button.parentElement.nextElementSibling;

    button.click();
    expect(button).toHaveTextContent("Show video");
    expect(body.hidden).toBe(true);

    button.click();
    expect(button).toHaveTextContent("Hide video");
    expect(body.hidden).toBe(false);
  });

  test("shows only Falowen Radio before Day 1 Continue and the AI video afterwards", () => {
    buildWorkbookDom();
    const gate = document.createElement("div");
    gate.setAttribute("data-radio-first-workbook-gate", "true");
    document.body.appendChild(gate);

    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-day-1-greetings-workbook",
        search: "?assignmentKey=A1-0.1&assignmentId=A1-0.1&level=A1",
      }),
    ).toBe(0);
    expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeNull();

    gate.remove();
    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-day-1-greetings-workbook",
        search: "?assignmentKey=A1-0.1&assignmentId=A1-0.1&level=A1&radio=done",
      }),
    ).toBe(1);
    expect(document.querySelector("iframe")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/jZUBwUUtzJw",
    );
  });

  test("still waits for route-scoped Falowen Radio gates", () => {
    buildWorkbookDom();
    const gate = document.createElement("div");
    gate.setAttribute("data-a1-radio-first-workbook-route", "true");
    document.body.appendChild(gate);

    expect(
      applyA1WorkbookVideoHeader({
        pathname: "/campus/course/a1-day-13-revision-numbers-time-and-prices-workbook",
      }),
    ).toBe(0);
    expect(document.querySelector('[data-a1-workbook-video-header="true"]')).toBeNull();
  });
});

test("does not duplicate the native unified Day 2 AI video", () => {
  buildWorkbookDom();
  const media = document.createElement("section");
  media.setAttribute("data-a1-workbook-media", "true");
  media.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/mjI8Zvc6cFs"></iframe>';
  document.querySelector("[data-page-root]").appendChild(media);
  const route = { pathname: "/campus/course/a1-day-2-foundations-workbook", search: "?assignmentKey=A1-0.2_1.1&assignmentId=A1-0.2_1.1&level=A1&radio=done" };
  expect(buildA1WorkbookVideoModel(route)?.youtubeId).toBe("mjI8Zvc6cFs");
  expect(applyA1WorkbookVideoHeader(route)).toBe(0);
  expect(document.querySelectorAll("iframe")).toHaveLength(1);
});
