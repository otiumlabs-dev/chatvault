# ChatVault — Export ChatGPT, Claude & Gemini to Markdown & Obsidian

Turn long AI coding and research threads from **ChatGPT**, **Claude**, and **Google Gemini** into clean **Markdown**, **Obsidian YAML frontmatter notes**, extracted **code blocks**, or structured **JSON** in one click.

- **Chrome Web Store**: [Install ChatVault — Free](https://chromewebstore.google.com/detail/ocjlkmckkngaiolnjoohndhcncbnlgmc)
- **Firefox Add-ons (`v1.0.1` Live)**: [Install ChatVault for Firefox — Free](https://addons.mozilla.org/en-US/firefox/addon/chatvault-ai-markdown-exporter/)
- **Live Interactive Exporter & Landing Page**: [https://chatvault-site.pages.dev/](https://chatvault-site.pages.dev/)
- **Privacy Policy**: [https://chatvault-site.pages.dev/privacy.html](https://chatvault-site.pages.dev/privacy.html)

![ChatVault Hero Screenshot](store-assets/screenshot-1-hero.png)

---

## Supported Platforms & Formats

- **AI Chat Platforms**: ChatGPT (`chatgpt.com`, `chat.openai.com`), Claude (`claude.ai`), and Google Gemini (`gemini.google.com`).
- **Free Forever (Unlimited)**:
  - **1-Click Copy Markdown** with preserved headings, lists, tables, and fenced code blocks
  - **Download `.md` File** named cleanly after the conversation title
  - **AI Responses Only Filter** to skip your own prompts
  - **Clean Source URLs**: Automatically strips `utm_*`, `fbclid`, and `gclid` tracking parameters
- **Pro Vault Formats** (3 free trial exports included; Early-Bird **$9** one-time for the first 20 users with code `EARLY9`, reg. **$19** one-time lifetime):
  - **1-Click Send Directly to Obsidian App (`obsidian://new`)** with automatic clipboard fallback for >32KB threads
  - **Obsidian Notes** with structured YAML frontmatter (`title`, `source`, `url`, `exported_at`, `messages`, `tags`)
  - **Extracted Code Blocks** isolated into one clean Markdown reference
  - **Structured JSON** for archival and automation pipelines
- **100% Local Processing**: Minimal permissions (`activeTab` + `scripting`). All DOM parsing and serialization run strictly in your browser—zero external servers, zero telemetry.

---

## Related Local Tools by Otium Labs

- **[BlurShield](https://blurshield-site.pages.dev/)** — 1-click auto-blur for emails, balances, and API keys before screen sharing (Chrome & Firefox).
- **[TokenLedger](https://tokenledger.otiumlabs-dev.workers.dev/)** — Free static LLM API cost & prompt-cache calculator across 30 models.

---

## Local Development & Verification

```bash
npm test
npm run package
```

---

Independent tool by **Otium Labs**. Not affiliated with OpenAI, Anthropic, Google, or Obsidian.
