(function () {
  "use strict";

  if (globalThis.__chatVaultContentLoaded) {
    return;
  }
  globalThis.__chatVaultContentLoaded = true;

  const md = globalThis.ChatVaultMarkdown;

  function cleanPageTitle(rawTitle, platform) {
    let title = String(rawTitle || "").trim();
    if (platform === "chatgpt") {
      title = title.replace(/\s*\|\s*ChatGPT$/i, "").replace(/^ChatGPT\s*-\s*/i, "");
    } else if (platform === "claude") {
      title = title.replace(/\s*-\s*Claude$/i, "");
    } else if (platform === "gemini") {
      title = title.replace(/^Google\s+Gemini\s*-?\s*/i, "").replace(/\s*-\s*Gemini$/i, "");
    }
    return title || "AI Conversation";
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== "CHATVAULT_EXTRACT") {
      return false;
    }

    const hostname = window.location.hostname || "";
    const platform = md.detectPlatform(hostname);
    const messages = md.extractMessagesFromDocument(document, platform);
    const codeBlockCount = messages.reduce(
      (sum, item) => sum + (item.codeBlocks ? item.codeBlocks.length : 0),
      0
    );

    sendResponse({
      ok: true,
      platform,
      platformLabel: md.PLATFORM_LABELS[platform] || "Unsupported",
      title: cleanPageTitle(document.title, platform),
      url: window.location.href,
      messages,
      messageCount: messages.length,
      codeBlockCount,
      extractedAt: new Date().toISOString()
    });
    return false;
  });
})();
