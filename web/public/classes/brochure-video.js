/* A static, first-party preview; contact YouTube only when the visitor presses Play. */
(function () {
  "use strict";
  const videos = {
    german: {
      id: "rBEsmVImPYo",
      title: "Learn German with Falowen",
      description: "See how guided lessons and practice work in Falowen’s German courses, from A1 to C2.",
      poster: "/classes/brochure-video-german.jpg",
    },
    swahili: {
      id: "FPVNvowPoEg",
      title: "Learn Kiswahili with Falowen",
      description: "See how Falowen helps you learn and practise Kiswahili.",
      credit: "Supported by Learn Swahili with Doctor Ruth.",
      poster: "/classes/brochure-video-kiswahili.jpg",
    },
  };

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function mountAfter(anchor, language) {
    const video = Object.hasOwn(videos, language) ? videos[language] : null;
    if (!anchor?.parentElement || !video || document.getElementById("falowenBrochureVideo")) return;

    const card = node("section", "falowen-brochure-video hide-print");
    card.id = "falowenBrochureVideo";
    card.setAttribute("aria-labelledby", "falowenBrochureVideoTitle");

    const media = node("div", "falowen-brochure-video__media");
    const play = node("button", "falowen-brochure-video__play");
    play.type = "button";
    play.setAttribute("aria-label", "Play: " + video.title);
    const poster = node("img", "falowen-brochure-video__poster");
    poster.src = video.poster;
    poster.alt = "";
    poster.width = 480;
    poster.height = 360;
    poster.loading = "lazy";
    poster.decoding = "async";
    const icon = node("span", "falowen-brochure-video__icon", "▶");
    icon.setAttribute("aria-hidden", "true");
    play.append(poster, icon);
    media.append(play);

    const copy = node("div", "falowen-brochure-video__copy");
    const heading = node("h2", "", "See how Falowen works");
    heading.id = "falowenBrochureVideoTitle";
    copy.append(heading, node("p", "", video.description));
    if (video.credit) copy.append(node("p", "falowen-brochure-video__credit", video.credit));
    const fallback = node("a", "falowen-brochure-video__fallback", "Watch on YouTube");
    fallback.href = "https://www.youtube.com/watch?v=" + video.id;
    fallback.target = "_blank";
    fallback.rel = "noopener noreferrer";
    copy.append(fallback);

    play.addEventListener("click", function () {
      const frame = node("iframe", "falowen-brochure-video__frame");
      frame.title = video.title;
      frame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://www.youtube-nocookie.com/embed/" + video.id + "?autoplay=1&playsinline=1&rel=0";
      media.replaceChildren(frame);
      frame.focus({ preventScroll: true });
    }, { once: true });

    card.append(media, copy);
    anchor.after(card);
  }

  window.FalowenBrochureVideo = Object.freeze({ mountAfter });
})();
