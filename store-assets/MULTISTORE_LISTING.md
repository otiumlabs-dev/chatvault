# ChatVault — Multi-Store Submission Kit (Microsoft Edge & Firefox AMO)

---

## 1. Microsoft Edge Add-ons (`https://partner.microsoft.com/dashboard/microsoftedge`)

### Package & Graphic Assets
- **Extension Package (`.zip`)**: `/Users/nag-ryo/my-project/chatvault/dist/chatvault-edge-v1.0.1.zip`
- **Extension Logo (`300x300` PNG, Required)**: `/Users/nag-ryo/my-project/chatvault/store-assets/edge-logo-300x300.png`
- **Screenshots (`1280x800` PNG)**:
  - `/Users/nag-ryo/my-project/chatvault/store-assets/screenshot-1-hero.png`
  - `/Users/nag-ryo/my-project/chatvault/store-assets/screenshot-2-obsidian.png`
- **Small Promotional Tile (`440x280` PNG, Optional)**: `/Users/nag-ryo/my-project/chatvault/store-assets/promo-tile-440x280.png`

### Store Listing Fields
- **Title**:
  `ChatVault — Export ChatGPT, Claude & Gemini to Markdown`
- **Short description (<= 132 chars)**:
  `Export ChatGPT, Claude, and Gemini chats to clean Markdown, Obsidian YAML notes, code blocks, or JSON in one click. 100% local.`
- **Category**: `Productivity`
- **Language**: `English (United States)`
- **Website URL**: `https://chatvault-site.pages.dev/`
- **Privacy policy URL**: `https://chatvault-site.pages.dev/privacy.html`
- **Support contact email**: `otiumlabs.dev@gmail.com`

### Detailed Description
```text
Save and export your ChatGPT, Claude, and Gemini conversations into clean Markdown, Obsidian-ready YAML notes, extracted code snippets, or structured JSON in one click—100% locally inside Microsoft Edge.

ChatVault works across all three major AI assistants with zero servers, zero tracking, and zero account login required.

FREE FEATURES (UNLIMITED):
• 1-Click Copy Markdown: Copy any ChatGPT, Claude, or Gemini thread as clean, properly formatted Markdown with headings, lists, tables, links, and fenced code blocks.
• Download .md File: Export the entire conversation as a clean `.md` file named after your chat title.
• AI Responses Only Filter: Toggle off your own prompts when you only want the assistant's answers and documentation.
• 100% Local Processing: Your chats never leave your browser.

PRO VAULT FORMATS (3 FREE TRIALS, $19 LIFETIME — EARLY-BIRD $9 WITH CODE EARLY9):
• 1-Click Send to Obsidian App (`obsidian://new`): Open exported notes directly in Obsidian (with automatic clipboard fallback for >32KB threads).
• Obsidian .md (YAML Frontmatter): Automatically prepends `title`, `source`, `url`, `exported_at`, `messages`, and `tags` YAML frontmatter for instant filing into Obsidian, Notion, or Logseq.
• Extract Code Blocks Only: Pull every code snippet from a long debugging session into one clean Markdown file with language fences.
• Structured JSON Archive: Export clean JSON payloads for backups, scripts, or personal knowledge bases.

SUPPORTED PLATFORMS:
• ChatGPT (`chatgpt.com`, `chat.openai.com`)
• Claude (`claude.ai`)
• Google Gemini (`gemini.google.com`)
```

### Certification Notes / Permission Justifications
- **Single Purpose**: `Export the active AI chat conversation (ChatGPT, Claude, or Gemini) into Markdown, Obsidian YAML, Code Blocks, or JSON locally.`
- **`activeTab`**: `Used strictly when the user clicks the ChatVault toolbar icon to read the conversation DOM on the currently active tab. No background access to other tabs.`
- **`scripting`**: `Used on-demand when the popup opens on a supported AI chat domain to inject the local Markdown parser (lib/markdown.js and content.js).`
- **`storage`**: `Used strictly to store local usage counts, local PM insights counters, and optional Pro license key state in browser local storage.`
- **`host_permissions` (`https://api.polar.sh/*`)**: `Used solely when a user voluntarily enters a Pro license key to activate, validate, or deactivate it via Polar.sh's public customer-portal API. No chat content is ever sent externally.`

---

## 2. Firefox Add-ons / AMO (`https://addons.mozilla.org/developers/`)

### Package & Graphic Assets
- **Add-on Package (`.zip`)**: `/Users/nag-ryo/my-project/chatvault/dist/chatvault-firefox-v1.0.1.zip`
- **Screenshots (`1280x800` PNG)**:
  - `/Users/nag-ryo/my-project/chatvault/store-assets/screenshot-1-hero.png`
  - `/Users/nag-ryo/my-project/chatvault/store-assets/screenshot-2-obsidian.png`

### AMO Listing Fields
- **Name**: `ChatVault — Export AI Chats to Markdown`
- **Add-on URL / slug**: `chatvault-ai-markdown-exporter`
- **Summary (<= 250 chars)**:
  `Export ChatGPT, Claude, and Gemini conversations to clean Markdown, Obsidian YAML notes, code blocks, or JSON in one click. 100% local in Firefox.`
- **Categories**: `Privacy & Security`, `Tabs` (or `Other`)
- **License**: `All Rights Reserved`
- **Homepage**: `https://chatvault-site.pages.dev/`
- **Support Email**: `otiumlabs.dev@gmail.com`
- **Support Site**: `https://chatvault-site.pages.dev/`
- **Privacy Policy**: `https://chatvault-site.pages.dev/privacy.html`

### Description
```text
Export your ChatGPT, Claude, and Gemini conversations into clean Markdown, Obsidian-ready YAML notes, extracted code snippets, or structured JSON in one click—100% locally in Firefox with zero servers and zero tracking.

Built for Obsidian, Notion, Logseq, and privacy-first workflows.

FREE FEATURES (UNLIMITED):
• 1-Click Copy Markdown: Copy any ChatGPT, Claude, or Gemini thread as clean Markdown with headings, lists, tables, links, and fenced code blocks.
• Download .md File: Save the thread as a cleanly named `.md` file.
• AI Responses Only Filter: Exclude your own prompts when archiving documentation or code answers.
• 100% Local Processing: Zero external servers, zero telemetry, zero login required.

PRO VAULT FORMATS (3 FREE TRIALS, $19 LIFETIME — EARLY-BIRD $9 WITH CODE EARLY9):
• 1-Click Send to Obsidian App (`obsidian://new`): Open exported notes directly in Obsidian (with automatic clipboard fallback for >32KB threads).
• Obsidian .md (YAML Frontmatter): Prepends `title`, `source`, `url`, `exported_at`, `messages`, and `tags` YAML frontmatter ready for your Obsidian vault.
• Extract Code Blocks Only: Collect every fenced code snippet from long sessions into one clean file.
• Structured JSON Archive: Export clean JSON payloads for backups or local scripts.

SUPPORTED PLATFORMS:
• ChatGPT (`chatgpt.com`, `chat.openai.com`)
• Claude (`claude.ai`)
• Google Gemini (`gemini.google.com`)
```

### Notes for Reviewers (AMO)
```text
1. All JavaScript, HTML, and CSS files in this package are plain, unminified source files with zero obfuscation or remote code loading.
2. Conversation DOM parsing (lib/markdown.js, content.js) runs 100% locally on demand via activeTab + scripting when the user opens the popup on chatgpt.com, chat.openai.com, claude.ai, or gemini.google.com.
3. No chat text, prompts, or browsing history are ever transmitted externally. Local counters and optional license status are saved only in browser.storage.local.
4. The sole host permission (https://api.polar.sh/*) is optional and called only if the user manually submits a paid Pro license key to Polar.sh's public customer-portal API (lib/license.js).
5. No build step or bundler is used; the uploaded files match the extension/ directory directly (with browser_specific_settings.gecko injected into manifest.json).
```
