export function liveEndpoint(origin, project) {
  if (origin === "http://localhost:5173")
    return "http://127.0.0.1:4179/practice";
  if (
    !["https://www.falowen.app", "https://falowen.app"].includes(origin) ||
    !project ||
    !/^[a-z][a-z0-9-]+$/.test(project)
  )
    throw Error("Live unavailable");
  return "https://europe-west1-" + project + ".cloudfunctions.net/falowenLive";
}
export async function requestLive(
  token,
  action,
  nonce,
  sdp,
  section,
  lesson = {},
) {
  const origin = window.location.origin;
  const r = await fetch(
    liveEndpoint(origin, process.env.REACT_APP_FIREBASE_PROJECT_ID),
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action,
        nonce,
        sdp,
        section,
        level: lesson.level,
        day: lesson.day,
        chapter: lesson.chapter,
        replace: action === "start" ? lesson.replace : undefined,
        useTrial: action === "start" && lesson.useTrial === true,
        useCredit: action === "start" && lesson.useCredit === true,
      }),
      keepalive: action === "end",
      signal: AbortSignal.timeout(action === "start" && lesson.replace ? 26000 : 12000),
    },
  );
  if (!r.ok)
    throw Error(
      r.status === 429
        ? "Pilot allowance used."
        : r.status === 409
          ? "A call is already open."
          : "Call unavailable.",
    );
  return r.json();
}

export function liveCall({
  token,
  mock,
  update,
  portrait,
  section,
  lesson,
  finished,
}) {
  const nonce = crypto.randomUUID();
  const send = (action, sdp) =>
    requestLive(token, action, nonce, sdp, section, lesson);
  let closed = false,
    requested = false,
    ready = false;
  let mic, peer, events, audio, context, frame, beat, clock, deadline;
  const stop = (stream) => stream?.getTracks().forEach((track) => track.stop());
  function end(message = "Call ended.") {
    if (closed) return;
    closed = true;
    window.removeEventListener("pagehide", leave);
    clearTimeout(deadline);
    clearInterval(beat);
    clearInterval(clock);
    cancelAnimationFrame(frame);
    stop(mic);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
    }
    context?.close().catch(() => {});
    const shutdown = requested ? send("end").catch(() => {}) : Promise.resolve(); // server lease covers lost requests
    if (events?.readyState === "open" && ready) {
      try {
        events.send(JSON.stringify({ type: "session.close" }));
      } catch {}
    }
    peer?.getReceivers?.().forEach((receiver) => receiver.track?.stop());
    peer?.close();
    finished(message,shutdown);
  }
  const leave = () => end();
  const fail = () => end("Connection lost. Practice stopped.");
  async function playAudio() {
    if (closed || !audio?.srcObject) return;
    try {
      await audio.play();
      if (!closed) update({ playbackBlocked: false });
    } catch (error) {
      if (closed) return;
      if (error.name === "NotAllowedError") update({ playbackBlocked: true });
      else fail();
    }
  }
  function listen(stream) {
    if (closed) return stop(stream);
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(512);
    function draw() {
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(
        samples.reduce((sum, x) => sum + x * x, 0) / samples.length,
      );
      portrait?.current?.style.setProperty("--voice-ring", Math.min(8, rms * 85) + "px");
      frame = requestAnimationFrame(draw);
    }
    draw();
    audio.srcObject = stream;
    playAudio();
  }
  async function start() {
    window.addEventListener("pagehide", leave);
    deadline = setTimeout(fail, 30000);
    try {
      let sdp = "v=0 mock";
      if (!mock) {
        audio = new Audio();
        context = new AudioContext();
        context.resume().catch(fail);
        mic = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        if (closed) return stop(mic);
        peer = new RTCPeerConnection();
        peer.onconnectionstatechange = () => {
          if (
            ["disconnected", "failed", "closed"].includes(peer.connectionState)
          )
            fail();
        };
        peer.ontrack = (e) => listen(new MediaStream([e.track]));
        const track = mic.getAudioTracks()[0];
        track.onended = fail;
        peer.addTrack(track, mic);
        events = peer.createDataChannel("oai-events");
        events.onclose = events.onerror = fail;
        events.onmessage = (event) => {
          const { type } = JSON.parse(event.data);
          if (type === "session.started" && !closed) {
            ready = true;
            update({ connected: true });
          }
          if (type === "session.closed") leave();
          if (type === "error") fail();
        };
        await peer.setLocalDescription(await peer.createOffer());
        if (closed) return;
        sdp = peer.localDescription.sdp;
      }
      requested = true;
      const before = performance.now();
      const result = await send("start", sdp);
      if (closed) {
        send("end").catch(() => {});
        return;
      }
      const until = before + result.remaining;
      clearTimeout(deadline);
      deadline = setTimeout(
        () => end("Time is up."),
        Math.max(0, until - performance.now()),
      );
      const tick = () => {
        const seconds = Math.max(0, Math.ceil((until - performance.now()) / 1000));
        update({ seconds, endingSoon: result.remaining > 60000 && seconds <= 60 });
      };
      tick();
      clock = setInterval(tick, 500);
      beat = setInterval(() => send("beat").catch(fail), 5000);
      if (mock) update({ connected: true });
      else
        await peer.setRemoteDescription({ type: "answer", sdp: result.answer });
    } catch (e) {
      end(
        requested
          ? ["Pilot allowance used.", "A call is already open."].includes(
              e.message,
            )
            ? e.message
            : "Call unavailable."
          : "Could not connect. Check microphone permission.",
      );
    }
  }
  function ask(value) {
    const text = value.trim();
    if (
      !ready ||
      closed ||
      events.readyState !== "open" ||
      !text ||
      text.length > 300
    )
      return false;
    try {
      events.send(
        JSON.stringify({
          type: "session.commentary.append",
          delegation_id: null,
          content: "Lerntext: " + text,
        }),
      );
      return true;
    } catch {
      fail();
      return false;
    }
  }
  return {
    start,
    playAudio,
    end,
    ask,
    mute(muted) {
      mic.getAudioTracks()[0].enabled = !muted;
      update({ muted });
    },
  };
}
