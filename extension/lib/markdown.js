(function (globalScope) {
  "use strict";

  const PLATFORM_LABELS = {
    chatgpt: "ChatGPT",
    claude: "Claude",
    gemini: "Gemini",
    unknown: "Unsupported"
  };

  function detectPlatform(hostname) {
    const host = String(hostname || "").toLowerCase().trim();
    if (!host) return "unknown";
    if (host === "chatgpt.com" || host.endsWith(".chatgpt.com") || host === "chat.openai.com") {
      return "chatgpt";
    }
    if (host === "claude.ai" || host.endsWith(".claude.ai")) {
      return "claude";
    }
    if (host === "gemini.google.com") {
      return "gemini";
    }
    return "unknown";
  }

  function getAttribute(node, name) {
    if (!node) return "";
    if (typeof node.getAttribute === "function") {
      return node.getAttribute(name) || "";
    }
    if (node.attributes && typeof node.attributes === "object") {
      return node.attributes[name] || "";
    }
    return "";
  }

  function getTagName(node) {
    return String(node?.tagName || node?.nodeName || "").toLowerCase();
  }

  function getChildren(node) {
    return Array.from(node?.childNodes || node?.children || []);
  }

  function getTextContent(node) {
    if (!node) return "";
    if (node.nodeType === 3) {
      return String(node.nodeValue ?? node.textContent ?? "");
    }
    if (typeof node.textContent === "string" && getChildren(node).length === 0) {
      return node.textContent;
    }
    const children = getChildren(node);
    if (children.length > 0) {
      return children.map((child) => getTextContent(child)).join("");
    }
    return String(node.textContent || "");
  }

  function collapseInlineWhitespace(text) {
    return String(text || "").replace(/[ \t\r\n]+/g, " ");
  }

  function detectCodeLanguage(preNode, codeNode) {
    const candidates = [codeNode, preNode];
    for (const el of candidates) {
      if (!el) continue;
      const cls = getAttribute(el, "class") || String(el.className || "");
      const langMatch = cls.match(/(?:language-|lang-)([a-zA-Z0-9_+#.-]+)/i);
      if (langMatch) return langMatch[1].toLowerCase();
      const dataLang = getAttribute(el, "data-language") || getAttribute(el, "data-lang");
      if (dataLang) return dataLang.trim().toLowerCase();
    }

    // Check preceding header bar inside <pre> (common in ChatGPT / Claude / Gemini)
    if (preNode) {
      for (const child of getChildren(preNode)) {
        const tag = getTagName(child);
        if (tag === "code") continue;
        if (tag === "div" || tag === "span" || tag === "header") {
          const label = getTextContent(child).trim().split(/\s+/)[0] || "";
          if (/^[a-zA-Z0-9_+#.-]{1,20}$/.test(label) && !/^(copy|copied|code)$/i.test(label)) {
            return label.toLowerCase();
          }
        }
      }
    }
    return "";
  }

  function pickFence(codeText) {
    const matches = String(codeText || "").match(/`{3,}/g) || [];
    let maxLen = 2;
    for (const m of matches) {
      if (m.length > maxLen) maxLen = m.length;
    }
    return "`".repeat(maxLen + 1);
  }

  function findFirstCodeChild(node) {
    for (const child of getChildren(node)) {
      if (getTagName(child) === "code") return child;
      const nested = findFirstCodeChild(child);
      if (nested) return nested;
    }
    return null;
  }

  function convertTable(tableNode) {
    const rows = [];
    function collectRows(n) {
      for (const child of getChildren(n)) {
        const tag = getTagName(child);
        if (tag === "tr") {
          const cells = getChildren(child)
            .filter((c) => {
              const ct = getTagName(c);
              return ct === "th" || ct === "td";
            })
            .map((c) =>
              collapseInlineWhitespace(convertChildren(c, { inline: true }))
                .trim()
                .replace(/\|/g, "\\|")
            );
          if (cells.length > 0) rows.push(cells);
        } else if (tag === "thead" || tag === "tbody" || tag === "tfoot") {
          collectRows(child);
        }
      }
    }
    collectRows(tableNode);
    if (rows.length === 0) return "";
    const colCount = Math.max(...rows.map((r) => r.length));
    const padRow = (r) => {
      const copy = r.slice();
      while (copy.length < colCount) copy.push("");
      return `| ${copy.join(" | ")} |`;
    };
    const header = padRow(rows[0]);
    const divider = `| ${Array(colCount).fill("---").join(" | ")} |`;
    const body = rows.slice(1).map(padRow);
    return `\n\n${[header, divider, ...body].join("\n")}\n\n`;
  }

  function convertList(listNode, ordered, depth) {
    const indent = "  ".repeat(depth);
    let idx = Number(getAttribute(listNode, "start")) || 1;
    const lines = [];

    for (const child of getChildren(listNode)) {
      if (getTagName(child) !== "li") continue;
      const bullet = ordered ? `${idx}. ` : "- ";
      idx += 1;

      const inlineParts = [];
      const subLists = [];
      for (const liChild of getChildren(child)) {
        const subTag = getTagName(liChild);
        if (subTag === "ul" || subTag === "ol") {
          subLists.push(convertList(liChild, subTag === "ol", depth + 1));
        } else {
          inlineParts.push(convertNode(liChild, { depth, inline: true }));
        }
      }

      const itemText = collapseInlineWhitespace(inlineParts.join("")).trim();
      lines.push(`${indent}${bullet}${itemText}`);
      for (const sub of subLists) {
        if (sub) lines.push(sub);
      }
    }

    const joined = lines.join("\n");
    return depth === 0 ? `\n\n${joined}\n\n` : joined;
  }

  function convertChildren(node, ctx) {
    return getChildren(node)
      .map((child) => convertNode(child, ctx))
      .join("");
  }

  function isVisuallyHidden(node) {
    if (!node || node.nodeType !== 1) return false;
    const cls = `${getAttribute(node, "class")} ${String(node.className || "")}`;
    if (/(?:^|\s)(?:visually-hidden|cdk-visually-hidden|sr-only)(?:\s|$)/i.test(cls)) {
      return true;
    }
    const tag = getTagName(node);
    if (/^h[1-6]$/.test(tag) || tag === "span") {
      const txt = getTextContent(node).trim();
      if (/^(あなたのプロンプト|Your prompt|You said)\s*:?$/i.test(txt)) {
        return true;
      }
    }
    return false;
  }

  function convertNode(node, ctx = { depth: 0, inline: false }) {
    if (!node) return "";
    if (node.nodeType === 3) {
      const raw = String(node.nodeValue ?? node.textContent ?? "");
      return ctx.inline ? collapseInlineWhitespace(raw) : raw;
    }
    if (node.nodeType === 8) return "";

    const tag = getTagName(node);
    if (!tag && node.nodeType === 11) {
      return convertChildren(node, ctx);
    }

    if (isVisuallyHidden(node)) {
      return "";
    }

    // Ignore purely UI chrome inside chat messages
    if (tag === "button" || tag === "svg" || tag === "style" || tag === "script" || tag === "noscript") {
      return "";
    }

    switch (tag) {
      case "h1":
      case "h2":
      case "h3":
      case "h4":
      case "h5":
      case "h6": {
        const level = Number(tag.slice(1));
        const text = collapseInlineWhitespace(convertChildren(node, { ...ctx, inline: true })).trim();
        return text ? `\n\n${"#".repeat(level)} ${text}\n\n` : "";
      }
      case "p": {
        const text = collapseInlineWhitespace(convertChildren(node, { ...ctx, inline: true })).trim();
        return text ? `\n\n${text}\n\n` : "";
      }
      case "br":
        return "\n";
      case "hr":
        return "\n\n---\n\n";
      case "strong":
      case "b": {
        const text = convertChildren(node, { ...ctx, inline: true }).trim();
        return text ? `**${text}**` : "";
      }
      case "em":
      case "i": {
        const text = convertChildren(node, { ...ctx, inline: true }).trim();
        return text ? `*${text}*` : "";
      }
      case "del":
      case "s": {
        const text = convertChildren(node, { ...ctx, inline: true }).trim();
        return text ? `~~${text}~~` : "";
      }
      case "code": {
        const text = getTextContent(node);
        if (!text) return "";
        if (text.includes("`")) {
          return `\`\` ${text} \`\``;
        }
        return `\`${text}\``;
      }
      case "pre": {
        const codeNode = findFirstCodeChild(node);
        const lang = detectCodeLanguage(node, codeNode);
        const codeRaw = getTextContent(codeNode || node).replace(/\n+$/, "");
        const fence = pickFence(codeRaw);
        return `\n\n${fence}${lang}\n${codeRaw}\n${fence}\n\n`;
      }
      case "blockquote": {
        const inner = convertChildren(node, { ...ctx, inline: false }).trim();
        if (!inner) return "";
        const quoted = inner
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n");
        return `\n\n${quoted}\n\n`;
      }
      case "ul":
        return convertList(node, false, ctx.depth || 0);
      case "ol":
        return convertList(node, true, ctx.depth || 0);
      case "a": {
        const href = getAttribute(node, "href").trim();
        const text = collapseInlineWhitespace(convertChildren(node, { ...ctx, inline: true })).trim() || href;
        if (!href) return text;
        return `[${text}](${href})`;
      }
      case "img": {
        const src = getAttribute(node, "src").trim();
        const alt = getAttribute(node, "alt").trim();
        return src ? `![${alt}](${src})` : "";
      }
      case "table":
        return convertTable(node);
      default: {
        const childrenMd = convertChildren(node, ctx);
        if (tag === "div" || tag === "section" || tag === "article") {
          return childrenMd ? `\n${childrenMd}\n` : "";
        }
        return childrenMd;
      }
    }
  }

  function cleanMarkdown(md) {
    return String(md || "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function htmlToMarkdown(rootNodeOrHtml) {
    if (!rootNodeOrHtml) return "";
    if (typeof rootNodeOrHtml === "string") {
      if (typeof globalScope.DOMParser === "function") {
        const parsed = new globalScope.DOMParser().parseFromString(rootNodeOrHtml, "text/html");
        return cleanMarkdown(convertChildren(parsed.body, { depth: 0, inline: false }));
      }
      return cleanMarkdown(rootNodeOrHtml.replace(/<[^>]+>/g, " "));
    }
    return cleanMarkdown(convertNode(rootNodeOrHtml, { depth: 0, inline: false }));
  }

  function extractCodeBlocksFromMarkdown(markdown) {
    const blocks = [];
    const regex = /^(`{3,})([a-zA-Z0-9_+#.-]*)\n([\s\S]*?)\n\1$/gm;
    let match;
    while ((match = regex.exec(String(markdown || ""))) !== null) {
      blocks.push({
        lang: (match[2] || "").toLowerCase(),
        code: match[3]
      });
    }
    return blocks;
  }

  function extractChatGptMessages(doc) {
    const nodes = Array.from(doc.querySelectorAll("[data-message-author-role]"));
    if (nodes.length > 0) {
      return nodes
        .map((el) => {
          const rawRole = getAttribute(el, "data-message-author-role").toLowerCase();
          const role = rawRole === "user" ? "user" : "assistant";
          const contentRoot =
            (typeof el.querySelector === "function" &&
              (el.querySelector(".markdown") || el.querySelector(".whitespace-pre-wrap"))) ||
            el;
          const markdown = htmlToMarkdown(contentRoot);
          return {
            role,
            markdown,
            codeBlocks: extractCodeBlocksFromMarkdown(markdown)
          };
        })
        .filter((m) => m.markdown.length > 0);
    }

    const turns = Array.from(doc.querySelectorAll('article[data-testid^="conversation-turn-"]'));
    return turns
      .map((turn, idx) => {
        const isUser =
          (typeof turn.querySelector === "function" && turn.querySelector('[data-message-author-role="user"]')) ||
          idx % 2 === 0;
        const markdown = htmlToMarkdown(turn);
        return {
          role: isUser ? "user" : "assistant",
          markdown,
          codeBlocks: extractCodeBlocksFromMarkdown(markdown)
        };
      })
      .filter((m) => m.markdown.length > 0);
  }

  function extractClaudeMessages(doc) {
    const candidates = Array.from(
      doc.querySelectorAll(
        '[data-testid="user-message"], [data-testid="assistant-message"], .font-claude-message, .font-claude-response'
      )
    );
    const seen = new Set();
    const messages = [];

    for (const el of candidates) {
      if (seen.has(el)) continue;
      if (typeof el.closest === "function") {
        const parentMatch = el.parentElement?.closest?.(
          '[data-testid="user-message"], [data-testid="assistant-message"], .font-claude-message, .font-claude-response'
        );
        if (parentMatch && seen.has(parentMatch)) continue;
      }
      seen.add(el);

      const testId = getAttribute(el, "data-testid");
      const role = testId === "user-message" ? "user" : "assistant";
      const markdown = htmlToMarkdown(el);
      if (!markdown) continue;
      messages.push({
        role,
        markdown,
        codeBlocks: extractCodeBlocksFromMarkdown(markdown)
      });
    }
    return messages;
  }

  function extractGeminiMessages(doc) {
    const candidates = Array.from(doc.querySelectorAll("user-query, model-response"));
    if (candidates.length > 0) {
      return candidates
        .map((el) => {
          const tag = getTagName(el);
          const role = tag === "user-query" ? "user" : "assistant";
          const body =
            (typeof el.querySelector === "function" &&
              (el.querySelector(".query-text") ||
                el.querySelector(".markdown") ||
                el.querySelector("message-content"))) ||
            el;
          const markdown = htmlToMarkdown(body);
          return {
            role,
            markdown,
            codeBlocks: extractCodeBlocksFromMarkdown(markdown)
          };
        })
        .filter((m) => m.markdown.length > 0);
    }

    const fallback = Array.from(doc.querySelectorAll(".query-text, message-content"));
    return fallback
      .map((el) => {
        const cls = getAttribute(el, "class");
        const role = cls.includes("query-text") ? "user" : "assistant";
        const markdown = htmlToMarkdown(el);
        return {
          role,
          markdown,
          codeBlocks: extractCodeBlocksFromMarkdown(markdown)
        };
      })
      .filter((m) => m.markdown.length > 0);
  }

  function extractMessagesFromDocument(doc, platform) {
    if (!doc || typeof doc.querySelectorAll !== "function") return [];
    const target = platform || "unknown";
    if (target === "chatgpt") return extractChatGptMessages(doc);
    if (target === "claude") return extractClaudeMessages(doc);
    if (target === "gemini") return extractGeminiMessages(doc);
    return [];
  }

  function sanitizeFilename(title, ext = "md") {
    const cleanExt = String(ext || "md").replace(/^\.+/, "");
    const base = String(title || "chat-export")
      .trim()
      .replace(/[\\/:*?"<>|]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 72);
    return `${base || "chat-export"}.${cleanExt}`;
  }

  function escapeYamlString(val) {
    return `"${String(val || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }

  function cleanSourceUrl(rawUrl) {
    const raw = String(rawUrl || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return raw;
      }
      for (const key of Array.from(parsed.searchParams.keys())) {
        if (/^(utm_[a-z0-9_]+|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) {
          parsed.searchParams.delete(key);
        }
      }
      return parsed.toString();
    } catch {
      return raw;
    }
  }

  function formatExport(conversation, options = {}) {
    const {
      title = "AI Conversation",
      platform = "unknown",
      url = "",
      exportedAt = new Date().toISOString(),
      messages = []
    } = conversation || {};

    const cleanUrl = cleanSourceUrl(url);
    const mode = options.mode || "markdown";
    const assistantOnly = Boolean(options.assistantOnly);
    const filtered = assistantOnly
      ? messages.filter((m) => m.role === "assistant")
      : messages.slice();

    const platformLabel = PLATFORM_LABELS[platform] || "AI Chat";

    if (mode === "json") {
      const codeBlockCount = filtered.reduce((sum, m) => sum + (m.codeBlocks?.length || 0), 0);
      return JSON.stringify(
        {
          title,
          platform,
          platformLabel,
          url: cleanUrl,
          exportedAt,
          assistantOnly,
          messageCount: filtered.length,
          codeBlockCount,
          messages: filtered
        },
        null,
        2
      );
    }

    if (mode === "code") {
      const snippets = [];
      for (const msg of filtered) {
        const blocks = msg.codeBlocks || extractCodeBlocksFromMarkdown(msg.markdown);
        for (const block of blocks) {
          snippets.push({
            role: msg.role,
            lang: block.lang || "text",
            code: block.code
          });
        }
      }
      if (snippets.length === 0) {
        return `# ${title} — Code Blocks\n\n_No fenced code blocks found in this conversation._\n`;
      }
      const sections = snippets.map((s, i) => {
        const fence = pickFence(s.code);
        return `### Snippet ${i + 1} (${s.lang})\n\n${fence}${s.lang}\n${s.code}\n${fence}`;
      });
      return `# ${title} — Code Snippets (${snippets.length})\n\n${sections.join("\n\n")}\n`;
    }

    const bodySections = filtered.map((m) => {
      const speaker = m.role === "user" ? "You" : platformLabel;
      return `## ${speaker}\n\n${m.markdown}`;
    });

    if (mode === "obsidian") {
      const frontmatter = [
        "---",
        `title: ${escapeYamlString(title)}`,
        `source: ${platformLabel}`,
        cleanUrl ? `url: ${escapeYamlString(cleanUrl)}` : null,
        `exported_at: ${exportedAt}`,
        `messages: ${filtered.length}`,
        "tags:",
        "  - ai-chat",
        `  - ${platform === "unknown" ? "assistant" : platform}`,
        "---"
      ]
        .filter(Boolean)
        .join("\n");

      return `${frontmatter}\n\n# ${title}\n\n${bodySections.join("\n\n---\n\n")}\n`;
    }

    const metaLine = cleanUrl ? `> Source: ${platformLabel} (${cleanUrl})` : `> Source: ${platformLabel}`;
    return `# ${title}\n\n${metaLine}\n\n${bodySections.join("\n\n---\n\n")}\n`;
  }

  function buildObsidianUri(conversation, options = {}) {
    const content = formatExport(conversation, { ...options, mode: "obsidian" });
    const noteName = sanitizeFilename(conversation?.title, "md").replace(/\.md$/i, "");
    const encodedName = encodeURIComponent(noteName);
    const uri = `obsidian://new?name=${encodedName}&content=${encodeURIComponent(content)}`;
    if (uri.length > 32000) {
      return {
        uri: `obsidian://new?name=${encodedName}&clipboard=true`,
        content,
        useClipboardFallback: true,
        noteName
      };
    }
    return {
      uri,
      content,
      useClipboardFallback: false,
      noteName
    };
  }

  const api = {
    PLATFORM_LABELS,
    detectPlatform,
    htmlToMarkdown,
    extractCodeBlocksFromMarkdown,
    extractMessagesFromDocument,
    sanitizeFilename,
    cleanSourceUrl,
    formatExport,
    buildObsidianUri
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  globalScope.ChatVaultMarkdown = api;
})(typeof globalThis !== "undefined" ? globalThis : self);
