import catalog from "./a1StoryCatalog.js";

export const A1_DAY_ONE_EPISODE = catalog.episodes.find(episode => episode.lessonId === "A1-0.1");

export const A1_STORY_SERIES = Object.freeze({
  title: "Lukas lernt Deutsch",
  episodeCount: catalog.episodes.length,
  completionTitle: "🎉 A1-Abenteuer abgeschlossen!",
  nextMessage: "Bis bald in A2!",
});
