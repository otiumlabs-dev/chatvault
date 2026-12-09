import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import "../extension/lib/markdown.js";
import "../extension/lib/license.js";

const md = globalThis.ChatVaultMarkdown;
const license = globalThis.ChatVaultLicense;

function textNode(text) {
  return { nodeType: 3, nodeValue: text };
}

function el(tagName, attrs = {}, children = []) {
  const node = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    attributes: { ...attrs },
    className: attrs.class || "",
    childNodes: children,
    parentElement: null,
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, name)
        ? this.attributes[name]
        : null;
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const results = [];
      const selectors = selector.split(",").map((s) => s.trim());
      const matches = (n) =>
        selectors.some((sel) => {
          if (sel === "[data-message-author-role]") {
            return Boolean(n.getAttribute("data-message-author-role"));
          }
          if (sel === '[data-testid="user-message"]') {
            return n.getAttribute("data-testid") === "user-message";
          }
          if (sel === '[data-testid="assistant-message"]') {
            return n.getAttribute("data-testid") === "assistant-message";
          }
          if (sel.startsWith(".")) {
            const cls = sel.slice(1);
            return String(n.className || "").split(/\s+/).includes(cls);
          }
          return n.tagName.toLowerCase() === sel.toLowerCase();
        });

      const walk = (n) => {
        for (const child of n.childNodes || []) {
          if (child.nodeType === 1) {
            if (matches(child)) results.push(child);
            walk(child);
          }
        }
      };
      walk(this);
      return results;
    }
  };
  for (const c of children) {
    if (c && typeof c === "object") c.parentElement = node;
  }
  return node;
}

test("detectPlatform identifies ChatGPT, Claude, Gemini, and unknown hosts", () => {
  assert.equal(md.detectPlatform("chatgpt.com"), "chatgpt");
  assert.equal(md.detectPlatform("chat.openai.com"), "chatgpt");
  assert.equal(md.detectPlatform("claude.ai"), "claude");
  assert.equal(md.detectPlatform("gemini.google.com"), "gemini");
  assert.equal(md.detectPlatform("github.com"), "unknown");
});

test("htmlToMarkdown converts headings, lists, links, tables, and fenced code blocks", () => {
  const dom = el("div", {}, [
    el("h2", {}, [textNode("Summary")]),
    el("p", {}, [
      textNode("Use "),
      el("strong", {}, [textNode("ChatVault")]),
      textNode(" with "),
      el("code", {}, [textNode("npm test")]),
      textNode(" and "),
      el("a", { href: "https://example.com" }, [textNode("docs")]),
      textNode(".")
    ]),
    el("ul", {}, [
      el("li", {}, [textNode("First item")]),
      el("li", {}, [
        textNode("Second item"),
        el("ol", {}, [el("li", {}, [textNode("Nested one")])])
      ])
    ]),
    el("pre", {}, [
      el("div", {}, [textNode("python")]),
      el("code", { class: "language-python" }, [textNode("print('hello')\n")])
    ]),
    el("table", {}, [
      el("thead", {}, [
        el("tr", {}, [el("th", {}, [textNode("Model")]), el("th", {}, [textNode("Price")])])
      ]),
      el("tbody", {}, [
        el("tr", {}, [el("td", {}, [textNode("GPT-5")]), el("td", {}, [textNode("$1.25")])])
      ])
    ])
  ]);

  const out = md.htmlToMarkdown(dom);
  assert.match(out, /## Summary/);
  assert.match(out, /\*\*ChatVault\*\* with `npm test` and \[docs\]\(https:\/\/example\.com\)\./);
  assert.match(out, /- First item\n- Second item\n {2}1\. Nested one/);
  assert.match(out, /```python\nprint\('hello'\)\n```/);
  assert.match(out, /\| Model \| Price \|\n\| --- \| --- \|\n\| GPT-5 \| \$1\.25 \|/);
});

test("extractMessagesFromDocument extracts ordered messages across ChatGPT, Claude, and Gemini", () => {
  const chatgptDoc = el("div", {}, [
    el("div", { "data-message-author-role": "user" }, [
      el("div", { class: "whitespace-pre-wrap" }, [textNode("Write Go code")])
    ]),
    el("div", { "data-message-author-role": "assistant" }, [
      el("div", { class: "markdown" }, [
        el("pre", {}, [el("code", { class: "language-go" }, [textNode("fmt.Println(1)")])])
      ])
    ])
  ]);

  const cgMsgs = md.extractMessagesFromDocument(chatgptDoc, "chatgpt");
  assert.equal(cgMsgs.length, 2);
  assert.equal(cgMsgs[0].role, "user");
  assert.equal(cgMsgs[1].role, "assistant");
  assert.equal(cgMsgs[1].codeBlocks.length, 1);
  assert.equal(cgMsgs[1].codeBlocks[0].lang, "go");

  const claudeDoc = el("div", {}, [
    el("div", { "data-testid": "user-message" }, [el("p", {}, [textNode("Hi Claude")])]),
    el("div", { class: "font-claude-message" }, [el("p", {}, [textNode("Hello!")])])
  ]);
  const clMsgs = md.extractMessagesFromDocument(claudeDoc, "claude");
  assert.equal(clMsgs.length, 2);
  assert.equal(clMsgs[0].role, "user");
  assert.equal(clMsgs[1].role, "assistant");

  const geminiDoc = el("div", {}, [
    el("user-query", {}, [el("div", { class: "query-text" }, [textNode("Hi Gemini")])]),
    el("model-response", {}, [el("div", { class: "markdown" }, [el("p", {}, [textNode("Hi there!")])])])
  ]);
  const gmMsgs = md.extractMessagesFromDocument(geminiDoc, "gemini");
  assert.equal(gmMsgs.length, 2);
  assert.equal(gmMsgs[0].role, "user");
  assert.equal(gmMsgs[1].role, "assistant");
});

test("formatExport supports markdown, obsidian YAML, code-only, json, and assistantOnly filter", () => {
  const conv = {
    title: 'Go / Concurrency: "Channels"',
    platform: "chatgpt",
    url: "https://chatgpt.com/c/123",
    exportedAt: "2026-12-09T13:30:00.000Z",
    messages: [
      { role: "user", markdown: "Show me a channel", codeBlocks: [] },
      {
        role: "assistant",
        markdown: "Here it is:\n\n```go\nch := make(chan int)\n```",
        codeBlocks: [{ lang: "go", code: "ch := make(chan int)" }]
      }
    ]
  };

  const obs = md.formatExport(conv, { mode: "obsidian", assistantOnly: true });
  assert.match(obs, /^---\ntitle: "Go \/ Concurrency: \\"Channels\\""/);
  assert.match(obs, /source: ChatGPT/);
  assert.match(obs, /messages: 1/);
  assert.doesNotMatch(obs, /## You/);
  assert.match(obs, /## ChatGPT/);

  const codeOnly = md.formatExport(conv, { mode: "code" });
  assert.match(codeOnly, /### Snippet 1 \(go\)/);
  assert.match(codeOnly, /```go\nch := make\(chan int\)\n```/);

  const jsonOut = JSON.parse(md.formatExport(conv, { mode: "json" }));
  assert.equal(jsonOut.messageCount, 2);
  assert.equal(jsonOut.codeBlockCount, 1);

  assert.equal(md.sanitizeFilename('Go / Concurrency: "Channels"', "md"), "Go-Concurrency-Channels.md");
});

test("license helper enforces 3 free Pro trials and handles Polar activation/validation", async () => {
  assert.deepEqual(license.canUseProExport(false, 0), { allowed: true, remaining: 3 });
  assert.deepEqual(license.canUseProExport(false, 3), { allowed: false, remaining: 0 });
  assert.deepEqual(license.canUseProExport(true, 99), { allowed: true, remaining: Infinity });
  assert.equal(license.maskLicenseKey("CHAT-1234-5678-ABCD"), "CHAT-1...ABCD");

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      id: "act_1",
      license_key: { status: "granted" }
    })
  });
  const res = await license.activateLicense("CHAT-1234", { fetchImpl: mockFetch });
  assert.equal(res.ok, true);
  assert.equal(res.license.activationId, "act_1");
});

test("manifest description satisfies 132-char CWS limit and Polar checkout URL is configured", () => {
  const manifestPath = path.resolve(import.meta.dirname, "../extension/manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.ok(manifest.description.length > 0 && manifest.description.length <= 132);
  assert.ok(license.CHECKOUT_URL.startsWith("https://buy.polar.sh/"));
});
