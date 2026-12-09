(function () {
  "use strict";

  const md = window.ChatVaultMarkdown;

  const SAMPLES = {
    chatgpt: {
      title: "Go Worker Pool Pattern",
      platform: "chatgpt",
      url: "https://chatgpt.com/c/demo-go-worker-pool",
      exportedAt: "2026-12-09T14:00:00.000Z",
      messages: [
        {
          role: "user",
          previewHtml: "Show me a minimal bounded worker pool in Go with context cancellation.",
          markdown: "Show me a minimal bounded worker pool in Go with context cancellation.",
          codeBlocks: []
        },
        {
          role: "assistant",
          previewHtml:
            "<p>Use a buffered job channel with <code>sync.WaitGroup</code> and select on <code>ctx.Done()</code>:</p>" +
            '<pre><code>func RunPool(ctx context.Context, workers int, jobs &lt;-chan Job) {\n  var wg sync.WaitGroup\n  for i := 0; i &lt; workers; i++ {\n    wg.Add(1)\n    go func() {\n      defer wg.Done()\n      for {\n        select {\n        case &lt;-ctx.Done():\n          return\n        case j, ok := &lt;-jobs:\n          if !ok { return }\n          j.Execute(ctx)\n        }\n      }\n    }()\n  }\n  wg.Wait()\n}</code></pre>',
          markdown:
            "Use a buffered job channel with `sync.WaitGroup` and select on `ctx.Done()`:\n\n```go\nfunc RunPool(ctx context.Context, workers int, jobs <-chan Job) {\n  var wg sync.WaitGroup\n  for i := 0; i < workers; i++ {\n    wg.Add(1)\n    go func() {\n      defer wg.Done()\n      for {\n        select {\n        case <-ctx.Done():\n          return\n        case j, ok := <-jobs:\n          if !ok { return }\n          j.Execute(ctx)\n        }\n      }\n    }()\n  }\n  wg.Wait()\n}\n```",
          codeBlocks: [
            {
              lang: "go",
              code: "func RunPool(ctx context.Context, workers int, jobs <-chan Job) {\n  var wg sync.WaitGroup\n  for i := 0; i < workers; i++ {\n    wg.Add(1)\n    go func() {\n      defer wg.Done()\n      for {\n        select {\n        case <-ctx.Done():\n          return\n        case j, ok := <-jobs:\n          if !ok { return }\n          j.Execute(ctx)\n        }\n      }\n    }()\n  }\n  wg.Wait()\n}"
            }
          ]
        }
      ]
    },
    claude: {
      title: "Obsidian Zettelkasten Note Template",
      platform: "claude",
      url: "https://claude.ai/chat/demo-obsidian-template",
      exportedAt: "2026-12-09T14:00:00.000Z",
      messages: [
        {
          role: "user",
          previewHtml: "Draft a clean literature note checklist for technical papers.",
          markdown: "Draft a clean literature note checklist for technical papers.",
          codeBlocks: []
        },
        {
          role: "assistant",
          previewHtml:
            "<p>Keep each paper note atomic with three sections:</p>" +
            "<ul><li><strong>Core Claim</strong>: One-sentence summary in your own words.</li>" +
            "<li><strong>Architecture</strong>: Key trade-offs and constraints.</li></ul>" +
            '<pre><code># {{title}}\n- Author: {{author}}\n- Status: #to-review</code></pre>',
          markdown:
            "Keep each paper note atomic with three sections:\n\n- **Core Claim**: One-sentence summary in your own words.\n- **Architecture**: Key trade-offs and constraints.\n\n```markdown\n# {{title}}\n- Author: {{author}}\n- Status: #to-review\n```",
          codeBlocks: [
            {
              lang: "markdown",
              code: "# {{title}}\n- Author: {{author}}\n- Status: #to-review"
            }
          ]
        }
      ]
    },
    gemini: {
      title: "Postgres Index Tuning Checklist",
      platform: "gemini",
      url: "https://gemini.google.com/app/demo-pg-index",
      exportedAt: "2026-12-09T14:00:00.000Z",
      messages: [
        {
          role: "user",
          previewHtml: "How should I index a multi-tenant events table by tenant_id and created_at?",
          markdown: "How should I index a multi-tenant events table by tenant_id and created_at?",
          codeBlocks: []
        },
        {
          role: "assistant",
          previewHtml:
            "<p>Create a composite B-tree index placing equality columns first and range columns second:</p>" +
            '<pre><code>CREATE INDEX CONCURRENTLY idx_events_tenant_created\n  ON events (tenant_id, created_at DESC);</code></pre>',
          markdown:
            "Create a composite B-tree index placing equality columns first and range columns second:\n\n```sql\nCREATE INDEX CONCURRENTLY idx_events_tenant_created\n  ON events (tenant_id, created_at DESC);\n```",
          codeBlocks: [
            {
              lang: "sql",
              code: "CREATE INDEX CONCURRENTLY idx_events_tenant_created\n  ON events (tenant_id, created_at DESC);"
            }
          ]
        }
      ]
    }
  };

  let currentPlatform = "chatgpt";
  let currentMode = "markdown";

  const platformBtns = document.querySelectorAll("[data-platform]");
  const modeBtns = document.querySelectorAll("[data-mode]");
  const assistantOnlyEl = document.getElementById("demo-assistant-only");
  const statusEl = document.getElementById("demo-status");
  const sourceLabelEl = document.getElementById("demo-source-label");
  const statsBadgeEl = document.getElementById("demo-stats-badge");
  const outputLabelEl = document.getElementById("demo-output-label");
  const filenameBadgeEl = document.getElementById("demo-filename-badge");
  const threadEl = document.getElementById("demo-thread");
  const outputEl = document.getElementById("demo-output");
  const copyBtn = document.getElementById("demo-copy-btn");

  const MODE_LABELS = {
    markdown: "Exported Markdown",
    obsidian: "Obsidian .md (YAML Frontmatter)",
    code: "Extracted Code Blocks",
    json: "Structured JSON Archive"
  };

  function render() {
    const conv = SAMPLES[currentPlatform];
    const assistantOnly = Boolean(assistantOnlyEl?.checked);
    const platformLabel = md.PLATFORM_LABELS[conv.platform];

    platformBtns.forEach((b) => b.classList.toggle("active", b.dataset.platform === currentPlatform));
    modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === currentMode));

    const visibleMessages = assistantOnly
      ? conv.messages.filter((m) => m.role === "assistant")
      : conv.messages;

    const codeCount = visibleMessages.reduce((s, m) => s + (m.codeBlocks?.length || 0), 0);

    sourceLabelEl.textContent = `${platformLabel} Thread Preview — "${conv.title}"`;
    statsBadgeEl.textContent = `${visibleMessages.length} msg · ${codeCount} code block`;
    outputLabelEl.textContent = MODE_LABELS[currentMode];

    const ext = currentMode === "json" ? "json" : "md";
    const suffix = currentMode === "obsidian" ? "-obsidian" : currentMode === "code" ? "-code" : "";
    filenameBadgeEl.textContent = md.sanitizeFilename(`${conv.title}${suffix}`, ext);

    threadEl.innerHTML = visibleMessages
      .map(
        (m) =>
          `<div class="msg-card ${m.role === "user" ? "is-user" : "is-assistant"}">` +
          `<div class="msg-role">${m.role === "user" ? "You" : platformLabel}</div>` +
          `<div class="msg-body">${m.previewHtml}</div>` +
          `</div>`
      )
      .join("");

    outputEl.textContent = md.formatExport(conv, {
      mode: currentMode,
      assistantOnly
    });

    statusEl.textContent = `Ready — ${platformLabel} · ${MODE_LABELS[currentMode]}`;
  }

  platformBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentPlatform = btn.dataset.platform;
      render();
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentMode = btn.dataset.mode;
      render();
    });
  });

  assistantOnlyEl?.addEventListener("change", render);

  copyBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(outputEl.textContent || "");
      statusEl.textContent = "Copied formatted export to clipboard!";
    } catch {
      statusEl.textContent = "Preview ready — select and copy output.";
    }
  });

  render();
})();
