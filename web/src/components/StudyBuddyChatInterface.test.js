import fs from "fs";
import path from "path";

const componentSource = fs.readFileSync(path.join(__dirname, "StudyBuddyBar.js"), "utf8");
const chatCssSource = fs.readFileSync(path.join(__dirname, "StudyBuddyChat.css"), "utf8");

describe("Study Buddy chat interface", () => {
  test("renders stored conversation history and reset control", () => {
    expect(componentSource).toContain("readStudyBuddyConversationHistory");
    expect(componentSource).toContain("clearStudyBuddyConversationHistory");
    expect(componentSource).toContain("study-buddy-chat-history");
    expect(componentSource).toContain("New conversation");
    expect(componentSource).toContain("Ask a follow-up question");
  });

  test("starts visible in a body-level overlay so workbook layouts cannot hide it", () => {
    expect(componentSource).toContain("useState(false)");
    expect(componentSource).toContain("createPortal(node, document.body)");
  });

  test("expands the compact chat and prevents duplicate requests before awaiting a reply", () => {
    const submit = componentSource.slice(
      componentSource.indexOf("const submitQuickQuestion"),
      componentSource.indexOf("const startNewConversation"),
    );
    expect(submit).toMatch(/if \(!trimmed \|\| replyInFlightRef\.current\) return;/);
    expect(submit.indexOf("setIsCollapsed(false)")).toBeGreaterThan(0);
    expect(submit.indexOf("setIsCollapsed(false)")).toBeLessThan(submit.indexOf("await requestStudyBuddyReply"));
    expect(submit).toContain('role: "assistant", content: response.reply');
    expect(submit).toContain("replyInFlightRef.current = false");
    expect(submit).not.toContain("await logStudyBuddyUsage");
    expect(componentSource).toContain("quickReplyError ? chatErrorRef.current : chatEndRef.current");
  });

  test("styles user and assistant messages separately", () => {
    expect(chatCssSource).toContain("study-buddy-chat-row--user");
    expect(chatCssSource).toContain("study-buddy-chat-row--assistant");
  });

  test("makes only first-party Falowen navigation URLs tappable", () => {
    expect(componentSource).toContain("splitStudyBuddySafeLinks");
    expect(componentSource).toContain("renderStudyBuddyText(entry.content)");
    expect(componentSource).toContain("href={part.href}");
    expect(componentSource).toContain('className="study-buddy-chat-safe-link"');
    expect(chatCssSource).toContain(".study-buddy-chat-safe-link");
  });

  test("keeps chat compact on mobile", () => {
    expect(chatCssSource).toContain("@media (max-width: 640px)");
    expect(chatCssSource).toContain("max-height: 210px");
  });
});
