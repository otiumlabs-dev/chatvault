# ChatVault — Chrome Web Store Listing Assets

## Package Title
ChatVault — Export ChatGPT, Claude & Gemini to Markdown

## Summary (<= 132 chars)
Export ChatGPT, Claude, and Gemini conversations to clean Markdown, Obsidian YAML notes, code blocks, or JSON in one click. 100% local.

## Category
Tools (`ツール`) / Productivity

## Language
English (United States)

## Description
Save and export your ChatGPT, Claude, and Gemini conversations into clean Markdown, Obsidian-ready YAML notes, extracted code snippets, or structured JSON in one click—100% locally in your browser.

ChatVault works across all three major AI assistants with zero servers, zero tracking, and zero account login required.

FREE FEATURES (UNLIMITED):
• 1-Click Copy Markdown: Copy any ChatGPT, Claude, or Gemini thread as clean, properly formatted Markdown with headings, lists, tables, links, and fenced code blocks.
• Download .md File: Export the entire conversation as a clean `.md` file named after your chat title.
• AI Responses Only Filter: Toggle off your own prompts when you only want the assistant's answers and documentation.
• 100% Local Processing: Your chats never leave your browser.

PRO VAULT FORMATS (3 FREE TRIALS, $19 LIFETIME):
• Obsidian .md (YAML Frontmatter): Automatically prepends `title`, `source`, `url`, `exported_at`, `messages`, and `tags` YAML frontmatter for instant filing into Obsidian, Notion, or Logseq.
• Extract Code Blocks Only: Pull every code snippet from a long debugging session into one clean Markdown file with language fences.
• Structured JSON Archive: Export clean JSON payloads for backups, scripts, or personal knowledge bases.

SUPPORTED PLATFORMS:
• ChatGPT (`chatgpt.com`, `chat.openai.com`)
• Claude (`claude.ai`)
• Google Gemini (`gemini.google.com`)

## Privacy & Permissions Rationale (for CWS Dashboard)
- **Single Purpose**: Export the active AI chat conversation (ChatGPT, Claude, or Gemini) into Markdown, Obsidian YAML, Code Blocks, or JSON locally.
- **activeTab**: Used strictly when the user clicks the extension icon to read the conversation DOM on the active tab. No background access to other tabs.
- **scripting**: Used on-demand when the popup opens on a supported AI chat domain to inject the local Markdown parser.
- **storage**: Used strictly to save local usage counts, local PM insights, and optional Pro license key state.
- **host_permissions (`https://api.polar.sh/*`)**: Used solely when a user voluntarily enters a Pro license key to activate or validate it via Polar.sh's public customer-portal API. No chat content is ever sent externally.
