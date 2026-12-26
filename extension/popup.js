(function () {
  "use strict";

  const LICENSE_KEY = "chatvault_license_v1";
  const USAGE_KEY = "chatvault_usage_v1";
  const INSIGHTS_KEY = "chatvault_insights_v1";
  const REVIEW_DISMISSED_KEY = "chatvault_review_dismissed_v1";

  const md = window.ChatVaultMarkdown;
  const licenseApi = window.ChatVaultLicense;

  let activeTab = null;
  let extracted = null;
  let licenseState = null;
  let usageState = { proTrialsUsed: 0 };
  let reviewDismissed = false;
  let insightsState = {
    totalExports: 0,
    byPlatform: {},
    byMode: {},
    proModalOpens: 0,
    recentEvents: []
  };

  const els = {
    mainView: document.getElementById("main-view"),
    proView: document.getElementById("pro-view"),
    insightsView: document.getElementById("insights-view"),
    platformBadge: document.getElementById("platform-badge"),
    convTitle: document.getElementById("conv-title"),
    statMessages: document.getElementById("stat-messages"),
    statCode: document.getElementById("stat-code"),
    assistantOnly: document.getElementById("assistant-only"),
    proTrialBadge: document.getElementById("pro-trial-badge"),
    btnCopyMd: document.getElementById("btn-copy-md"),
    btnDlMd: document.getElementById("btn-dl-md"),
    btnObsidianDirect: document.getElementById("btn-obsidian-direct"),
    btnObsidian: document.getElementById("btn-obsidian"),
    btnCodeOnly: document.getElementById("btn-code-only"),
    btnDlJson: document.getElementById("btn-dl-json"),
    statusMsg: document.getElementById("status-msg"),
    reviewNudge: document.getElementById("review-nudge"),
    btnDismissReview: document.getElementById("btn-dismiss-review"),
    btnProPill: document.getElementById("btn-pro-pill"),
    btnClosePro: document.getElementById("btn-close-pro"),
    proReasonMsg: document.getElementById("pro-reason-msg"),
    proActivateSection: document.getElementById("pro-activate-section"),
    proActiveSection: document.getElementById("pro-active-section"),
    proActiveKey: document.getElementById("pro-active-key"),
    btnBuyPro: document.getElementById("btn-buy-pro"),
    licenseKeyInput: document.getElementById("license-key-input"),
    btnActivateLicense: document.getElementById("btn-activate-license"),
    btnDeactivateLicense: document.getElementById("btn-deactivate-license"),
    proStatusMsg: document.getElementById("pro-status-msg"),
    btnInsights: document.getElementById("btn-insights"),
    btnCloseInsights: document.getElementById("btn-close-insights"),
    insightsGrid: document.getElementById("insights-grid"),
    btnResetInsights: document.getElementById("btn-reset-insights"),
    eventsLog: document.getElementById("events-log")
  };

  function isPro() {
    return Boolean(licenseState && licenseState.status === "granted" && licenseState.key);
  }

  function setStatus(text) {
    els.statusMsg.textContent = text;
  }

  function setProStatus(text) {
    els.proStatusMsg.textContent = text;
  }

  function showView(name) {
    els.mainView.classList.toggle("hidden", name !== "main");
    els.proView.classList.toggle("hidden", name !== "pro");
    els.insightsView.classList.toggle("hidden", name !== "insights");
  }

  function renderProState() {
    const pro = isPro();
    els.btnProPill.textContent = pro ? "PRO" : "FREE";
    els.btnProPill.classList.toggle("is-pro", pro);

    const check = licenseApi.canUseProExport(pro, usageState.proTrialsUsed);
    els.proTrialBadge.textContent = pro
      ? "PRO · Unlimited"
      : check.remaining > 0
        ? `${check.remaining} free left`
        : "Pro required";

    els.proActivateSection.classList.toggle("hidden", pro);
    els.proActiveSection.classList.toggle("hidden", !pro);
    if (pro) {
      els.proActiveKey.textContent = `Key: ${licenseApi.maskLicenseKey(licenseState.key)}`;
    }

    if (licenseApi.CHECKOUT_URL) {
      els.btnBuyPro.href = licenseApi.CHECKOUT_URL;
      els.btnBuyPro.textContent = "Claim $9 Early-Bird (Reg. $19)";
      els.btnBuyPro.classList.remove("hidden");
    } else {
      els.btnBuyPro.href = "#";
      els.btnBuyPro.textContent = "Pro Checkout Opening Soon ($9 Early-Bird)";
    }
  }

  function renderReviewNudge() {
    if (!els.reviewNudge) return;
    const shouldShow = !reviewDismissed && (insightsState.totalExports || 0) >= 2;
    els.reviewNudge.classList.toggle("hidden", !shouldShow);
  }

  function setExportButtonsEnabled(enabled) {
    [
      els.btnCopyMd,
      els.btnDlMd,
      els.btnObsidianDirect,
      els.btnObsidian,
      els.btnCodeOnly,
      els.btnDlJson
    ].forEach((btn) => {
      if (btn) btn.disabled = !enabled;
    });
  }

  async function recordInsight(event, detail = {}) {
    if (event === "export") {
      insightsState.totalExports += 1;
      const p = detail.platform || "unknown";
      const m = detail.mode || "markdown";
      insightsState.byPlatform[p] = (insightsState.byPlatform[p] || 0) + 1;
      insightsState.byMode[m] = (insightsState.byMode[m] || 0) + 1;
    } else if (event === "pro_modal_opened") {
      insightsState.proModalOpens += 1;
    }

    insightsState.recentEvents.unshift({
      ts: new Date().toISOString(),
      event,
      ...detail
    });
    insightsState.recentEvents = insightsState.recentEvents.slice(0, 25);
    await chrome.storage.local.set({ [INSIGHTS_KEY]: insightsState });
  }

  function renderInsights() {
    const cards = [
      { label: "Total Exports", val: insightsState.totalExports },
      { label: "Pro Modal Opens", val: insightsState.proModalOpens },
      { label: "Obsidian Exports", val: insightsState.byMode.obsidian || 0 },
      { label: "Markdown Exports", val: insightsState.byMode.markdown || 0 }
    ];
    const frag = document.createDocumentFragment();
    for (const c of cards) {
      const card = document.createElement("div");
      card.className = "stat-card";
      const valSpan = document.createElement("span");
      valSpan.className = "stat-val";
      valSpan.textContent = String(c.val);
      const labelSpan = document.createElement("span");
      labelSpan.className = "stat-label";
      labelSpan.textContent = String(c.label);
      card.append(valSpan, labelSpan);
      frag.append(card);
    }
    els.insightsGrid.replaceChildren(frag);
    els.eventsLog.textContent = JSON.stringify(
      {
        byPlatform: insightsState.byPlatform,
        byMode: insightsState.byMode,
        recentEvents: insightsState.recentEvents.slice(0, 10)
      },
      null,
      2
    );
  }

  function openProModal(reason) {
    els.proReasonMsg.textContent =
      reason || "First 20 users: $9 one-time (Reg. $19 · Code: EARLY9). No subscription. Instant unlock.";
    setProStatus("");
    renderProState();
    showView("pro");
    recordInsight("pro_modal_opened", { reason: reason || "pill" }).catch(() => {});
  }

  function triggerDownload(content, filename, mimeType = "text/markdown;charset=utf-8") {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function extractActiveConversation() {
    if (!activeTab?.id || !/^https?:/i.test(activeTab.url || "")) {
      els.platformBadge.textContent = "Open ChatGPT, Claude, or Gemini";
      els.platformBadge.classList.remove("is-supported");
      els.convTitle.textContent = "No AI chat tab detected";
      setExportButtonsEnabled(false);
      return;
    }

    const hostname = new URL(activeTab.url).hostname;
    const platform = md.detectPlatform(hostname);
    if (platform === "unknown") {
      els.platformBadge.textContent = `Unsupported site (${hostname})`;
      els.platformBadge.classList.remove("is-supported");
      els.convTitle.textContent = "Switch to ChatGPT, Claude, or Gemini";
      setExportButtonsEnabled(false);
      return;
    }

    try {
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ["lib/markdown.js", "content.js"]
      });
      const res = await chrome.tabs.sendMessage(activeTab.id, { type: "CHATVAULT_EXTRACT" });
      extracted = res;
      els.platformBadge.textContent = `${res.platformLabel} detected`;
      els.platformBadge.classList.add("is-supported");
      els.convTitle.textContent = res.title;
      els.statMessages.textContent = String(res.messageCount || 0);
      els.statCode.textContent = String(res.codeBlockCount || 0);

      const hasMsgs = (res.messageCount || 0) > 0;
      setExportButtonsEnabled(hasMsgs);
      if (!hasMsgs) {
        setStatus("No messages found yet on this conversation view.");
      }
    } catch {
      els.platformBadge.textContent = "Unable to read page";
      setExportButtonsEnabled(false);
      setStatus("Reload the chat tab and reopen ChatVault.");
    }
  }

  async function handleExport(mode, actionType) {
    if (!extracted || !extracted.messages?.length) {
      setStatus("No conversation messages to export.");
      return;
    }

    const isProMode =
      mode === "obsidian" || mode === "obsidian-direct" || mode === "code" || mode === "json";
    if (isProMode) {
      const check = licenseApi.canUseProExport(isPro(), usageState.proTrialsUsed);
      if (!check.allowed) {
        openProModal(
          `Free trial limit (${licenseApi.FREE_PRO_TRIAL_LIMIT} Pro exports) reached. Upgrade for unlimited ${mode.toUpperCase()} exports.`
        );
        return;
      }
      if (!isPro()) {
        usageState.proTrialsUsed += 1;
        await chrome.storage.local.set({ [USAGE_KEY]: usageState });
        renderProState();
      }
    }

    if (mode === "obsidian-direct") {
      const built = md.buildObsidianUri(extracted, {
        assistantOnly: els.assistantOnly.checked
      });
      await navigator.clipboard.writeText(built.content).catch(() => {});
      await chrome.tabs.create({ url: built.uri });
      setStatus(
        built.useClipboardFallback
          ? "Copied to clipboard & opening Obsidian..."
          : "Opening note directly in Obsidian..."
      );
      await recordInsight("export", {
        platform: extracted.platform,
        mode,
        actionType,
        messages: extracted.messageCount,
        clipboardFallback: built.useClipboardFallback
      });
      renderReviewNudge();
      return;
    }

    const output = md.formatExport(extracted, {
      mode,
      assistantOnly: els.assistantOnly.checked
    });

    if (actionType === "copy") {
      await navigator.clipboard.writeText(output);
      setStatus("Copied clean Markdown to clipboard!");
    } else {
      const ext = mode === "json" ? "json" : "md";
      const suffix = mode === "code" ? "-code" : mode === "obsidian" ? "-obsidian" : "";
      const filename = md.sanitizeFilename(`${extracted.title}${suffix}`, ext);
      const mime =
        mode === "json" ? "application/json;charset=utf-8" : "text/markdown;charset=utf-8";
      triggerDownload(output, filename, mime);
      setStatus(`Downloaded ${filename}`);
    }

    await recordInsight("export", {
      platform: extracted.platform,
      mode,
      actionType,
      messages: extracted.messageCount
    });
    renderReviewNudge();
  }

  function wireEvents() {
    els.btnCopyMd.addEventListener("click", () => handleExport("markdown", "copy"));
    els.btnDlMd.addEventListener("click", () => handleExport("markdown", "download"));
    els.btnObsidianDirect?.addEventListener("click", () => handleExport("obsidian-direct", "uri"));
    els.btnObsidian.addEventListener("click", () => handleExport("obsidian", "download"));
    els.btnCodeOnly.addEventListener("click", () => handleExport("code", "download"));
    els.btnDlJson.addEventListener("click", () => handleExport("json", "download"));

    els.btnDismissReview?.addEventListener("click", async () => {
      reviewDismissed = true;
      await chrome.storage.local.set({ [REVIEW_DISMISSED_KEY]: true });
      renderReviewNudge();
    });

    els.btnProPill.addEventListener("click", () => openProModal());
    els.btnClosePro.addEventListener("click", () => showView("main"));

    els.btnBuyPro.addEventListener("click", (ev) => {
      if (!licenseApi.CHECKOUT_URL) {
        ev.preventDefault();
        setProStatus("Polar.sh checkout link will be enabled right after store review.");
      }
    });

    els.btnActivateLicense.addEventListener("click", async () => {
      const key = els.licenseKeyInput.value;
      setProStatus("Verifying license key...");
      const res = await licenseApi.activateLicense(key);
      if (!res.ok) {
        setProStatus(res.error || "License activation failed.");
        return;
      }
      licenseState = res.license;
      await chrome.storage.local.set({ [LICENSE_KEY]: licenseState });
      els.licenseKeyInput.value = "";
      renderProState();
      setProStatus("ChatVault Pro unlocked!");
      await recordInsight("license_activated");
    });

    els.btnDeactivateLicense.addEventListener("click", async () => {
      if (licenseState) {
        await licenseApi.deactivateLicense(licenseState.key, licenseState.activationId);
      }
      licenseState = null;
      await chrome.storage.local.remove(LICENSE_KEY);
      renderProState();
      setProStatus("License removed from this browser.");
    });

    els.btnInsights.addEventListener("click", () => {
      renderInsights();
      showView("insights");
    });
    els.btnCloseInsights.addEventListener("click", () => showView("main"));
    els.btnResetInsights.addEventListener("click", async () => {
      insightsState = {
        totalExports: 0,
        byPlatform: {},
        byMode: {},
        proModalOpens: 0,
        recentEvents: []
      };
      await chrome.storage.local.set({ [INSIGHTS_KEY]: insightsState });
      renderInsights();
    });
  }

  async function init() {
    const stored = await chrome.storage.local.get([
      LICENSE_KEY,
      USAGE_KEY,
      INSIGHTS_KEY,
      REVIEW_DISMISSED_KEY
    ]);
    licenseState = stored[LICENSE_KEY] || null;
    usageState = stored[USAGE_KEY] || { proTrialsUsed: 0 };
    insightsState = stored[INSIGHTS_KEY] || insightsState;
    reviewDismissed = Boolean(stored[REVIEW_DISMISSED_KEY]);

    renderProState();
    renderReviewNudge();
    wireEvents();

    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tabs[0] || null;
    await extractActiveConversation();
  }

  init();
})();
