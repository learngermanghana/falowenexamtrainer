export async function requestLive(token, action, nonce, sdp) {
  const r = await fetch("http://127.0.0.1:4179/practice", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, nonce, sdp }),
    keepalive: action === "end",
    signal: AbortSignal.timeout(12000),
  });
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

export function liveCall({ token, mock, update, mouth, preview, finished }) {
  const nonce = crypto.randomUUID();
  const send = (action, sdp) => requestLive(token, action, nonce, sdp);
  let closed = false,
    requested = false,
    ready = false;
  let mic,
    camera,
    sender,
    peer,
    events,
    audio,
    context,
    frame,
    beat,
    clock,
    deadline;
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
    stop(camera);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
    }
    if (preview.current) preview.current.srcObject = null;
    context?.close().catch(() => {});
    if (requested) send("end").catch(() => {}); // server lease covers lost requests
    if (events?.readyState === "open" && ready) {
      try {
        events.send(JSON.stringify({ type: "session.close" }));
      } catch {}
    }
    peer?.getReceivers?.().forEach((receiver) => receiver.track?.stop());
    peer?.close();
    finished(message);
  }
  const leave = () => end();
  const fail = () => end("Connection lost. Practice stopped.");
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
      mouth.current?.setAttribute("ry", String(1.5 + Math.min(8, rms * 85)));
      frame = requestAnimationFrame(draw);
    }
    draw();
    audio.srcObject = stream;
    audio.play().catch(fail);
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
        sender = peer.addTransceiver("video", { direction: "sendonly" }).sender;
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
      const tick = () =>
        update({
          seconds: Math.max(0, Math.ceil((until - performance.now()) / 1000)),
        });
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
  async function toggleCamera() {
    if (closed || !ready) return;
    update({ busy: true });
    try {
      if (camera) {
        stop(camera);
        camera = null;
      } else {
        camera = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (closed) return stop(camera);
        camera.getVideoTracks()[0].onended = fail;
      }
      await sender.replaceTrack(camera?.getVideoTracks()[0] ?? null);
      if (!closed) {
        preview.current.srcObject = camera;
        update({ sharing: !!camera, busy: false });
      }
    } catch {
      fail();
    }
  }
  return {
    start,
    end,
    toggleCamera,
    mute(muted) {
      mic.getAudioTracks()[0].enabled = !muted;
      update({ muted });
    },
  };
}
