import { getFiletypeFromFileName } from "@pierre/diffs";
import { describe, expect, it } from "vite-plus/test";

import { getSyntaxHighlighterPromise } from "./syntaxHighlighting";
import { DIFF_THEME_NAMES } from "./diffRendering";

describe("dialect file types", () => {
  it.each([
    ["src/init.luau", "lua"],
    ["styles/page.xsl", "xml"],
    ["styles/page.xslt", "xml"],
  ])("%s highlights as %s", (path, language) => {
    expect(getFiletypeFromFileName(path)).toBe(language);
  });
});

it.each([
  "asm",
  "assembly",
  "s",
  ...["asm", "ASM", "s", "S", "nasm", "NASM"].map((ext) => `src/start.${ext}`),
])("highlights assembly in %s", async (hint) => {
  const language = hint.includes("/") ? getFiletypeFromFileName(hint) : hint;
  const highlighter = await getSyntaxHighlighterPromise(language);
  const code = "mov eax, 42 ; answer\nret";
  for (const theme of Object.values(DIFF_THEME_NAMES)) {
    const { tokens } = highlighter.codeToTokens(code, { lang: language, theme });
    expect(tokens.map((line) => line.map((token) => token.content).join("")).join("\n")).toBe(code);
    expect(new Set(tokens.flat().map((token) => token.color)).size).toBeGreaterThan(1);
  }
});

it("colors Mojo declarations in files and fenced blocks", async () => {
  const code = "fn hello():";
  for (const language of [
    "mojo",
    ...["sample.mojo", "sample.🔥"].map((name) => getFiletypeFromFileName(name)),
  ]) {
    const highlighter = await getSyntaxHighlighterPromise(language);
    for (const theme of Object.values(DIFF_THEME_NAMES)) {
      const { tokens } = highlighter.codeToTokens(code, { lang: language, theme });
      const words = new Map(tokens[0]?.map((token) => [token.content.trim(), token.color]));
      expect(words.get("fn")).toEqual(expect.any(String));
      expect(words.get("hello")).toEqual(expect.any(String));
      expect(words.get("fn")).not.toBe(words.get("hello"));
    }
  }
});
