import { expect, test, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@tauri-apps/api/core", () => ({ convertFileSrc: (p: string) => p }));
vi.mock("react-dom", () => ({ createPortal: (element: React.ReactNode) => element }));
vi.mock("katex/dist/katex.min.css", () => ({}));
vi.mock("highlight.js/styles/github.css", () => ({}));
vi.mock("@/store/workspace", () => ({
  useWorkspace: (selector: (state: object) => unknown) => selector({
    root: "/workspace",
    config: { ticketsDir: "tickets" },
    files: { "tickets/test.md": { body: "# Body\n\n## Comments\n\nPrivate comment" } },
  }),
}));

const { MarkdownPreview, wikiToLinks } = await import("./MarkdownPreview");

test("wiki links become links, code is untouched", () => {
  const md = "see [[A b|label]] and [[C]] but `[[x]]`\n```\n[[y]]\n```\n[[D]]";
  expect(wikiToLinks(md)).toBe(
    "see [label](wiki:A%20b) and [C](wiki:C) but `[[x]]`\n```\n[[y]]\n```\n[D](wiki:D)",
  );
});

test("the printable ticket preview matches the body without comments", () => {
  vi.stubGlobal("document", { body: {} });
  try {
    const html = renderToStaticMarkup(createElement(MarkdownPreview, {
      path: "tickets/test.md",
      hideComments: true,
      onLink: () => {},
    }));
    expect(html).toContain("Export PDF");
    expect(html).toContain('class="print-preview prose-preview"');
    expect(html.match(/<h1>Body<\/h1>/g)).toHaveLength(2);
    expect(html).not.toContain("Private comment");
  } finally {
    vi.unstubAllGlobals();
  }
});
