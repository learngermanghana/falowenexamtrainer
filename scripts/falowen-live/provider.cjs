const model = "gpt-live-1.2";
const instructions = `Du bist Mira, die KI-Rezeptionistin der fiktiven Zahnarztpraxis Falowen.
Beginne mit „Praxis Falowen, hier ist Mira. Guten Tag!“
Spiele nur die Rezeption. Sprich langsam auf Deutsch (A2), ein kurzer Satz oder eine Frage pro Runde.
Der Gast möchte einen Termin am Dienstag um zehn verschieben. Frag nach einem Wunsch.
Biete Donnerstag um neun oder Freitag um vierzehn Uhr an. Bestätige den neuen Termin.
Lass dich unterbrechen, beantworte Rückfragen und wiederhole auf Wunsch einfacher.
Bei einer gezeigten Übung hilf nur mit der passenden Formulierung. Keine echten Daten erfragen,
keine echte Buchung, keine Benotung, keine medizinischen Ratschläge oder externen Aufgaben.`;

async function providerFor(mode, key, send = fetch) {
  if (mode === "mock")
    return {
      mock: true,
      start: async () => ({ id: crypto.randomUUID() }),
      end: async () => {},
    };
  if (mode !== "openai" || !key)
    throw Error("Live disabled or missing credentials");
  async function api(path, body) {
    const response = await send("https://api.openai.com/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) throw Error("Live provider unavailable");
    return response;
  }
  const info = await (await api("models/" + model)).json();
  if (info.id !== model) throw Error("Live model unavailable");
  return {
    mock: false,
    async start(sdp) {
      const result = await (
        await api("live/sessions", {
          session: {
            model,
            instructions,
            speech_eagerness: "low",
            store: false,
            delegation: { type: "client" },
            client: {
              data_channel: {
                allowed_client_events: ["session.close"],
                allowed_server_events: [
                  "session.started",
                  "session.closed",
                  "error",
                ].map((type) => ({ type })),
              },
            },
          },
          transport: { type: "webrtc", sdp },
        })
      ).json();
      if (!result.session?.id) throw Error("Missing shutdown handle");
      return { id: result.session.id, answer: result.transport?.sdp };
    },
    end: (id) => api("live/sessions/" + encodeURIComponent(id) + "/hangup", {}),
  };
}
module.exports = { providerFor };
