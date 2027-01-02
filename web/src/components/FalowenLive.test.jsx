/** @jest-environment-options {"url":"http://localhost:5173/"} */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import FalowenLive from "./FalowenLive";
import { requestLive, liveCall } from "./liveCall";
jest.mock("./liveCall", () => ({
  requestLive: jest.fn(),
  liveCall: jest.fn(),
}));
test("writing preview is local, editable and discarded during a timed attempt", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const ask = jest.fn(() => true),
    end = jest.fn();
  requestLive.mockResolvedValue({ mock: false, seconds: 120 });
  liveCall.mockImplementation(({ update }) => ({
    start: () => update({ connected: true }),
    end,
    ask,
  }));
  const { container } = render(
    <>
      <div data-live-a2-day21="schreiben">
        <textarea
          aria-label="A2 German writing draft"
          defaultValue="Hallo Mia! Private"
        />
        <textarea aria-label="Notes" defaultValue="Not for Study Buddy" />
      </div>
      <FalowenLive
        location={{
          pathname: "/campus/course/a2-day-21-ein-wochenende-planen-workbook",
        }}
        token="test"
      />
    </>,
  );
  fireEvent.click(await screen.findByText("Start live practice"));
  expect(screen.getByText("Study Buddy · AI German tutor")).toBeTruthy();
  expect(document.querySelector(".fl-call img").getAttribute("src")).toBe("/study-buddy-portrait.webp");
  expect(liveCall.mock.calls[0][0].section).toBe("schreiben");
  const draft = screen.getByLabelText("A2 German writing draft");
  draft.setSelectionRange(0, 10);
  fireEvent.click(screen.getByText("Preview my draft"));
  const input = screen.getByLabelText("Question for Study Buddy");
  expect(input.value).toBe("Hallo Mia!");
  expect(ask).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "Why du?" } });
  fireEvent.click(screen.getByText("Ask Study Buddy"));
  expect(ask).toHaveBeenCalledWith("Why du?");
  expect(draft.value).toBe("Hallo Mia! Private");
  expect(input.value).toBe("");
  container.firstChild.dataset.liveA2Day21 = "locked";
  await waitFor(() => expect(end).toHaveBeenCalled());
  expect(screen.queryByText("Start live practice")).toBeNull();
});

test.each(["A1", "A2", "B1", "B2", "C1", "C2"])(
  "shows the verified %s lesson on a phone course route",
  async (level) => {
    requestLive.mockResolvedValue({
      mock: false,
      seconds: 120,
      title: "Current lesson",
    });
    render(
      <FalowenLive
        token="fixture"
        location={{
          pathname: "/campus/course/lesson/" + level + "/1",
          search: "?view=learn",
        }}
      />,
    );
    expect(await screen.findByText("Current lesson")).toBeInTheDocument();
    expect(screen.getByText("Up to 2 min per call.")).toBeInTheDocument();
    expect(requestLive.mock.calls.at(-1).at(-1)).toMatchObject({
      level,
      day: 1,
    });
    expect(screen.queryByText(/SMS to Mia/)).toBeNull();
  },
);
test("zero minutes shows the prepaid offer without opening the microphone or checkout", async () => {
  requestLive.mockClear();
  liveCall.mockClear();
  requestLive.mockResolvedValue({
    mock: false,
    seconds: 120,
    balance: 0,
    pack: { pesewas: 6000, seconds: 3600, minimum: 15 },
  });
  render(
    <FalowenLive
      token="fixture"
      location={{ pathname: "/campus/course/lesson/A1/1" }}
    />,
  );
  expect(await screen.findByText("Voice time remaining")).toBeInTheDocument();
  expect(screen.getByText("0 min 0 sec")).toBeInTheDocument();
  expect(await screen.findByText(/Buy 60 minutes · GH₵60/)).toBeInTheDocument();
  expect(screen.queryByText("Start live practice")).toBeNull();
  expect(liveCall).not.toHaveBeenCalled();
  expect(requestLive.mock.calls.map((c) => c[1])).toEqual(["check"]);
});

test("a rejected start offers a status check, never an automatic new call", async () => {
  liveCall.mockClear();
  const access = { seconds: 30, mock: false };
  requestLive.mockResolvedValueOnce(access).mockResolvedValueOnce(access)
    .mockResolvedValueOnce({ ...access, busy: false, callsLeft: 0 });
  liveCall.mockImplementation(({ finished }) => ({
    start: () => finished("A call is already open.", Promise.resolve()),
    end: jest.fn(),
  }));
  render(<FalowenLive token="test" location={{ pathname: "/campus/course/lesson/A2/21" }} />);
  fireEvent.click(await screen.findByText("Start live practice"));
  const check = await screen.findByText("Check call status");
  expect(screen.queryByText("Start live practice")).toBeNull();
  fireEvent.click(check);
  expect(await screen.findByText(/pilot calls are used up/)).toBeInTheDocument();
  expect(screen.queryByText(/previous call/)).toBeNull();
  expect(liveCall).toHaveBeenCalledTimes(1);
});

test("a busy learner can start a replacement without first closing another tab", async () => {
  liveCall.mockClear();
  const start = jest.fn();
  liveCall.mockImplementation(() => ({ start, end:jest.fn() }));
  requestLive.mockResolvedValue({ busy:true, replace:"old-tag", seconds:480, callsLeft:3 });
  render(<FalowenLive token="test" location={{pathname:"/campus/course/lesson/A2/21"}} />);
  const button = await screen.findByText("Start new call");
  expect(start).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(liveCall.mock.calls[0][0].lesson.replace).toBe("old-tag");
  expect(start).toHaveBeenCalledTimes(1);
});

test("shutdown clears automatically and restart requires a tap", async () => {
  liveCall.mockClear();
  const ready = { seconds: 30, busy: false, callsLeft: 2 };
  requestLive.mockResolvedValueOnce(ready)
    .mockResolvedValueOnce({ ...ready, busy: true })
    .mockResolvedValue(ready);
  liveCall.mockImplementation(({ finished }) => ({
    start: () => finished("Call ended.", Promise.resolve()),
    end: jest.fn(),
  }));
  render(<FalowenLive token="test" location={{ pathname: "/campus/course/lesson/A2/21" }} />);
  fireEvent.click(await screen.findByText("Start live practice"));
  expect(await screen.findByText(/Finishing your last call/)).toBeInTheDocument();
  const restart = await screen.findByText("Start new call", {}, { timeout: 3500 });
  expect(liveCall).toHaveBeenCalledTimes(1);
  fireEvent.click(restart);
  expect(liveCall).toHaveBeenCalledTimes(2);
  await screen.findByText("Start new call");
});

test("a free start never authorizes payment and exhaustion offers checkout", async () => {
  liveCall.mockClear();
  requestLive.mockClear();
  const access = { seconds: 600, balance: 0, busy: false,
    pack: { pesewas: 6000, seconds: 3600, minimum: 15 } };
  requestLive.mockResolvedValueOnce({ ...access, trialSeconds: 60 })
    .mockResolvedValue({ ...access, trialSeconds: 0 });
  liveCall.mockImplementation(({ finished }) => ({
    start: () => finished("Time is up.", Promise.resolve()), end: jest.fn(),
  }));
  render(<FalowenLive token="test" location={{ pathname: "/campus/course/lesson/A2/21" }} />);
  const button = await screen.findByText("Try 1 minute free");
  expect(screen.queryByText(/Buy 60 minutes/)).toBeNull();
  fireEvent.click(button);
  expect(liveCall.mock.calls[0][0].lesson).toMatchObject({ useTrial: true, useCredit: false });
  expect(await screen.findByText(/Your free minute is over/)).toBeInTheDocument();
  expect(screen.getByText(/Buy 60 minutes · GH₵60/)).toBeInTheDocument();
  expect(screen.queryByText("Try 1 minute free")).toBeNull();
  expect(requestLive.mock.calls.map(c => c[1])).toEqual(["check", "check"]);
});
