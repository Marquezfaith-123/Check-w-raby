"use strict";

/* =========================================
   VEYRA AI — ADDITIONAL FEATURES
   File: features.js

   Includes:
   1. Raby AI Assistant connection support
   2. Automatic Verification Report
   3. APA 7 Citation Generator
   4. Verification Analytics
   5. PDF and DOCX text extraction
   6. Supabase Cloud Save and History

   IMPORTANT:
   - AI responses require a deployed backend function.
   - File extraction does not automatically prove claims.
   - Verification statuses are recorded assessments,
     not guarantees that information is true.
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  initializeVeyraFeatures();
});

function initializeVeyraFeatures() {
  setupReportGenerator();
  setupCitationGenerator();
  setupFileUpload();
  setupCloudHistory();
  setupAnalytics();
  setupRabyAssistant();
  setupNotesSupport();

  updateVeyraAnalytics();

  console.log("Veyra AI additional features initialized.");
}

/* =========================================
   GENERAL HELPERS
========================================= */

function veyraElement(id) {
  return document.getElementById(id);
}

function veyraText(id, value) {
  const element = veyraElement(id);

  if (element) {
    element.textContent = value;
  }
}

function veyraEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

function veyraToast(message) {
  if (typeof showToast === "function") {
    showToast(message);
    return;
  }

  const toast = veyraElement("toast");

  if (toast) {
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
      toast.classList.remove("show");
    }, 2800);
  } else {
    alert(message);
  }
}

function veyraGetClaims() {
  try {
    if (typeof claims !== "undefined" && Array.isArray(claims)) {
      return claims;
    }
  } catch (error) {
    console.warn("Could not access claims:", error);
  }

  return [];
}

function veyraGetTopic() {
  const topicInput = veyraElement("topicSearch");

  if (topicInput?.value.trim()) {
    return topicInput.value.trim();
  }

  try {
    if (typeof currentTopic !== "undefined" && currentTopic) {
      return currentTopic;
    }
  } catch (error) {
    console.warn(error);
  }

  return "Verification Session";
}

function veyraGetAnswer() {
  return veyraElement("answerInput")?.value.trim() || "";
}

function veyraGetStatus(status) {
  const labels = {
    verified: "Verified",
    unverified: "Unverified",
    disputed: "Conflicting / Disputed",
    pending: "Pending"
  };

  return labels[status] || "Pending";
}

function veyraGetSources(claim) {
  const sources = [];

  if (claim?.source) {
    sources.push(claim.source);
  }

  if (Array.isArray(claim?.sources)) {
    sources.push(...claim.sources);
  }

  if (Array.isArray(claim?.references)) {
    sources.push(...claim.references);
  }

  return sources.filter(source => source && (source.url || source.title));
}

function veyraDownload(filename, content, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

async function veyraCopy(text) {
  try {
    await navigator.clipboard.writeText(text);
    veyraToast("Copied to clipboard!");
  } catch (error) {
    const temporary = document.createElement("textarea");

    temporary.value = text;
    document.body.appendChild(temporary);

    temporary.select();
    document.execCommand("copy");
    temporary.remove();

    veyraToast("Copied to clipboard!");
  }
}

/* =========================================
   1. AUTOMATIC VERIFICATION REPORT
========================================= */

function setupReportGenerator() {
  const button = veyraElement("generateFullReportBtn");

  if (!button || button.dataset.veyraReady) return;

  button.dataset.veyraReady = "true";

  button.addEventListener("click", generateVeyraReport);
}

function generateVeyraReport() {
  const currentClaims = veyraGetClaims();

  if (!currentClaims.length) {
    veyraToast("Add or extract claims before generating a report.");
    return;
  }

  const topic = veyraGetTopic();
  const answer = veyraGetAnswer();

  const now = new Date();

  const report = `
VEYRA AI
AI ANSWER VERIFICATION REPORT

========================================
GENERAL INFORMATION
========================================

Research Topic: ${topic}

Date Generated: ${now.toLocaleString()}

Total Claims Reviewed: ${currentClaims.length}

========================================
ORIGINAL AI-GENERATED ANSWER
========================================

${answer || "No original answer was provided."}

========================================
CLAIM ASSESSMENTS
========================================

${currentClaims.map((claim, index) => {
  const sources = veyraGetSources(claim);

  return `
CLAIM ${index + 1}

Statement:
${claim.text || "No claim text available."}

Recorded Status:
${veyraGetStatus(claim.status)}

References:
${sources.length
    ? sources.map(source => {
        return `- ${source.title || "Untitled source"}
  ${source.url || "No URL available"}`;
      }).join("\n")
    : "No references recorded."}

Review Notes:
${claim.notes || "No review notes recorded."}

----------------------------------------
`;
}).join("\n")}

========================================
REPORT LIMITATIONS
========================================

This report summarizes the claims, references,
notes, and assessment statuses recorded by the user.

A selected reference does not automatically prove
a claim. The actual source content must be examined
to determine whether it supports or contradicts
the statement.

The recorded statuses represent assessments made
during the verification process. They are not a
guarantee of factual accuracy.

Generated by Veyra AI.
`;

  const filename =
    "Veyra_Verification_Report_" +
    now.toISOString().slice(0, 10) +
    ".txt";

  veyraDownload(filename, report);

  veyraToast("Verification report generated!");
}

/* =========================================
   2. APA 7 CITATION GENERATOR
========================================= */

function setupCitationGenerator() {
  const button = veyraElement("generateCitationsBtn");
  const copyButton = veyraElement("copyCitationsBtn");

  if (button && !button.dataset.veyraReady) {
    button.dataset.veyraReady = "true";

    button.addEventListener("click", generateVeyraCitations);
  }

  if (copyButton && !copyButton.dataset.veyraReady) {
    copyButton.dataset.veyraReady = "true";

    copyButton.addEventListener("click", () => {
      const output = veyraElement("citationOutput");

      if (!output || !output.textContent.trim()) {
        veyraToast("Generate citations first.");
        return;
      }

      veyraCopy(output.textContent);
    });
  }
}

function generateVeyraCitations() {
  const currentClaims = veyraGetClaims();
  const allSources = [];

  currentClaims.forEach(claim => {
    veyraGetSources(claim).forEach(source => {
      if (source.url) {
        allSources.push(source);
      }
    });
  });

  const uniqueSources = [];

  const seenUrls = new Set();

  allSources.forEach(source => {
    if (!seenUrls.has(source.url)) {
      seenUrls.add(source.url);
      uniqueSources.push(source);
    }
  });

  if (!uniqueSources.length) {
    veyraToast("No saved source references found.");
    return;
  }

  const citations = uniqueSources.map(source => {
    const title = source.title || "Untitled source";

    const author =
      source.author ||
      source.organization ||
      source.publisher ||
      title;

    const date = source.date || "n.d.";

    const url = source.url;

    return `${author}. (${date}). ${title}. ${url}`;
  });

  const formatted = citations.join("\n\n");

  const output = veyraElement("citationOutput");

  if (output) {
    output.textContent =
      "REFERENCES\n\n" +
      formatted +
      "\n\nNote: These are draft APA-style references. " +
      "Check each source's author, publication date, title, " +
      "and publisher before submitting your work.";
  }

  veyraToast("Draft citations generated!");
}

/* =========================================
   3. VERIFICATION ANALYTICS DASHBOARD
========================================= */

function setupAnalytics() {
  const claimsContainer = veyraElement("claimsList");

  if (claimsContainer) {
    const observer = new MutationObserver(() => {
      updateVeyraAnalytics();
    });

    observer.observe(claimsContainer, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  document.addEventListener("click", event => {
    if (
      event.target.closest("#addClaimBtn") ||
      event.target.closest("#extractBtn") ||
      event.target.closest("#saveNotesBtn")
    ) {
      setTimeout(updateVeyraAnalytics, 100);
    }
  });
}

function updateVeyraAnalytics() {
  const currentClaims = veyraGetClaims();

  const reviewed = currentClaims.filter(claim =>
    claim.status === "verified" ||
    claim.status === "unverified" ||
    claim.status === "disputed"
  ).length;

  const verified = currentClaims.filter(
    claim => claim.status === "verified"
  ).length;

  const unverified = currentClaims.filter(
    claim => claim.status === "unverified"
  ).length;

  const conflicting = currentClaims.filter(
    claim => claim.status === "disputed"
  ).length;

  const pending = currentClaims.filter(
    claim => !claim.status || claim.status === "pending"
  ).length;

  veyraText("analytics-reviewed", reviewed);
  veyraText("analytics-verified", verified);
  veyraText("analytics-unverified", unverified);
  veyraText("analytics-conflicting", conflicting);
  veyraText("analytics-pending", pending);
}

/* =========================================
   4. PDF AND DOCX FILE EXTRACTION
========================================= */

function setupFileUpload() {
  const extractButton = veyraElement("extractUploadedFileBtn");
  const fileInput = veyraElement("verificationFile");

  if (!extractButton || !fileInput || extractButton.dataset.veyraReady) {
    return;
  }

  extractButton.dataset.veyraReady = "true";

  extractButton.addEventListener("click", async () => {
    const file = fileInput.files?.[0];

    if (!file) {
      veyraToast("Choose a PDF or DOCX file first.");
      return;
    }

    const status = veyraElement("fileUploadStatus");

    if (status) {
      status.textContent = "Reading your document...";
    }

    extractButton.disabled = true;

    try {
      let extractedText = "";

      const extension = file.name.split(".").pop().toLowerCase();

      if (extension === "pdf") {
        extractedText = await extractVeyraPDF(file);
      } else if (extension === "docx") {
        extractedText = await extractVeyraDOCX(file);
      } else {
        throw new Error("Please upload a PDF or DOCX file.");
      }

      if (!extractedText.trim()) {
        throw new Error("No readable text was found in this document.");
      }

      const answerInput = veyraElement("answerInput");

      if (answerInput) {
        answerInput.value = extractedText;
      }

      if (status) {
        status.textContent =
          "Text extracted successfully. Review the content before organizing claims.";
      }

      veyraToast("Document text extracted!");

      const extractExistingButton = veyraElement("extractBtn");

      if (extractExistingButton) {
        extractExistingButton.click();
      }

    } catch (error) {
      console.error("File extraction error:", error);

      if (status) {
        status.textContent = error.message;
      }

      veyraToast(error.message || "Unable to read this file.");

    } finally {
      extractButton.disabled = false;
    }
  });
}

async function extractVeyraPDF(file) {
  if (!window.pdfjsLib) {
    throw new Error("PDF.js is not loaded. Check your index.html script links.");
  }

  const pdfjs = window.pdfjsLib;

  if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }

  const buffer = await file.arrayBuffer();

  const pdf = await pdfjs.getDocument({
    data: buffer
  }).promise;

  let fullText = "";

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();

    const pageText = content.items
      .map(item => item.str)
      .join(" ");

    fullText += `\n\n${pageText}`;
  }

  return fullText.trim();
}

async function extractVeyraDOCX(file) {
  if (!window.mammoth) {
    throw new Error("Mammoth.js is not loaded. Check your index.html script links.");
  }

  const buffer = await file.arrayBuffer();

  const result = await window.mammoth.extractRawText({
    arrayBuffer: buffer
  });

  return result.value.trim();
}

/* =========================================
   5. SUPABASE CLOUD SAVE AND HISTORY
========================================= */

function setupCloudHistory() {
  const saveButton = veyraElement("saveCloudSessionBtn");
  const loadButton = veyraElement("loadCloudHistoryBtn");

  if (saveButton && !saveButton.dataset.veyraReady) {
    saveButton.dataset.veyraReady = "true";

    saveButton.addEventListener("click", saveVeyraCloudSession);
  }

  if (loadButton && !loadButton.dataset.veyraReady) {
    loadButton.dataset.veyraReady = "true";

    loadButton.addEventListener("click", loadVeyraCloudHistory);
  }
}

async function saveVeyraCloudSession() {
  const auth = window.veyraAuth;

  if (!auth || typeof auth.saveVerificationSession !== "function") {
    veyraToast("Cloud saving is not available.");
    return;
  }

  const currentClaims = veyraGetClaims();

  if (!currentClaims.length) {
    veyraToast("Add claims before saving your session.");
    return;
  }

  const session = {
    title: veyraGetTopic(),
    topic: veyraGetTopic(),
    answer: veyraGetAnswer(),
    claims: currentClaims,
    savedAt: new Date().toISOString()
  };

  try {
    const user = await auth.getCurrentUser();

    if (!user) {
      veyraToast("Please log in before saving to the cloud.");
      return;
    }

    await auth.saveVerificationSession(session);

    veyraToast("Session saved to your account!");

  } catch (error) {
    console.error("Cloud save error:", error);
    veyraToast("Could not save your session. Please try again.");
  }
}

async function loadVeyraCloudHistory() {
  const auth = window.veyraAuth;
  const historyContainer = veyraElement("cloudHistoryList");

  if (!auth || typeof auth.loadVerificationHistory !== "function") {
    veyraToast("Cloud history is not available.");
    return;
  }

  if (!historyContainer) {
    veyraToast("Cloud history display area was not found.");
    return;
  }

  historyContainer.textContent = "Loading your saved sessions...";

  try {
    const user = await auth.getCurrentUser();

    if (!user) {
      historyContainer.textContent = "Please log in to view cloud history.";
      return;
    }

    const result = await auth.loadVerificationHistory();

    const sessions = Array.isArray(result)
      ? result
      : result?.data || [];

    if (!sessions.length) {
      historyContainer.textContent = "No cloud sessions saved yet.";
      return;
    }

    historyContainer.innerHTML = sessions.map((session, index) => {
      const title = session.title || session.topic || "Verification Session";

      const date = session.created_at || session.savedAt;

      const claimData = session.claims || [];

      return `
        <article class="cloud-history-item">
          <h4>${veyraEscape(title)}</h4>

          <p>
            ${date ? veyraEscape(new Date(date).toLocaleString()) : "Date unavailable"}
          </p>

          <p>
            ${Array.isArray(claimData) ? claimData.length : 0} claims
          </p>

          <button
            type="button"
            class="load-veyra-session"
            data-session-index="${index}">
            View Session
          </button>
        </article>
      `;
    }).join("");

    historyContainer.dataset.sessions = JSON.stringify(sessions);

    historyContainer.querySelectorAll(".load-veyra-session").forEach(button => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.sessionIndex);
        const session = sessions[index];

        if (!session) return;

        restoreVeyraSession(session);
      });
    });

  } catch (error) {
    console.error("Cloud history error:", error);

    historyContainer.textContent =
      "Unable to load cloud history. Please try again.";

    veyraToast("Could not load cloud history.");
  }
}

function restoreVeyraSession(session) {
  const topicInput = veyraElement("topicSearch");
  const answerInput = veyraElement("answerInput");

  const sessionTopic = session.topic || session.title || "";

  if (topicInput) {
    topicInput.value = sessionTopic;
  }

  if (answerInput) {
    answerInput.value = session.answer || "";
  }

  const savedClaims = Array.isArray(session.claims)
    ? session.claims
    : [];

  /*
    The original script.js stores claims in its own
    variable. Restore through its existing functions
    where possible to preserve the current workspace.
  */

  if (savedClaims.length) {
    const existingClaims = veyraGetClaims();

    if (existingClaims.length) {
      const shouldReplace = confirm(
        "Loading this session will replace your current claims. Continue?"
      );

      if (!shouldReplace) return;
    }

    try {
      if (typeof claims !== "undefined") {
        claims.splice(0, claims.length, ...savedClaims);
      }

      if (typeof selectedClaimId !== "undefined") {
        selectedClaimId = savedClaims[0]?.id || null;
      }

      if (typeof currentTopic !== "undefined") {
        currentTopic = sessionTopic;
      }

      if (typeof renderClaims === "function") {
        renderClaims();
      }

      if (typeof renderSources === "function") {
        renderSources();
      }

      if (typeof updateDashboard === "function") {
        updateDashboard();
      }

      updateVeyraAnalytics();

      veyraToast("Cloud session loaded!");

    } catch (error) {
      console.error("Session restoration error:", error);
      veyraToast("Unable to restore this session.");
    }

  } else {
    veyraToast("Session details loaded.");
  }
}

/* =========================================
   6. RABY AI ASSISTANT
========================================= */

/*
  The original script.js already handles the chat form.

  This feature does not add a second submit listener,
  because that would cause duplicate chat messages.

  If a Supabase Edge Function named "veyra-assistant"
  is deployed and your Supabase client is exposed,
  this function can be called by your chat integration.
*/

async function askVeyraAI(message) {
  const client =
    window.supabaseClient ||
    window.veyraAuth?.client;

  if (!client?.functions?.invoke) {
    return {
      success: false,
      message:
        "The AI assistant backend is not connected yet. " +
        "The current chat uses the built-in guidance from the prototype."
    };
  }

  try {
    const response = await client.functions.invoke(
      "veyra-assistant",
      {
        body: {
          message,
          topic: veyraGetTopic(),
          claims: veyraGetClaims().map(claim => ({
            text: claim.text,
            status: claim.status,
            notes: claim.notes
          }))
        }
      }
    );

    if (response.error) {
      throw response.error;
    }

    const reply =
      response.data?.reply ||
      response.data?.message;

    if (!reply) {
      throw new Error("The assistant returned an empty response.");
    }

    return {
      success: true,
      message: reply
    };

  } catch (error) {
    console.error("Raby AI error:", error);

    return {
      success: false,
      message:
        "I couldn't connect to the AI service right now. " +
        "Please check the backend configuration and try again."
    };
  }
}

function setupRabyAssistant() {
  /*
    This function is intentionally available for
    future connection to the chat interface.

    The original chat remains functional even if
    no AI backend has been deployed.
  */

  window.askVeyraAI = askVeyraAI;
}

/* =========================================
   7. NOTES SUPPORT
========================================= */

function setupNotesSupport() {
  const notes = veyraElement("sourceNotes");

  if (!notes) return;

  notes.addEventListener("input", () => {
    notes.dataset.unsaved = "true";
  });

  const saveButton = veyraElement("saveNotesBtn");

  if (saveButton) {
    saveButton.addEventListener("click", () => {
      setTimeout(() => {
        notes.dataset.unsaved = "false";
        updateVeyraAnalytics();
      }, 100);
    });
  }
}

/* =========================================
   8. PUBLIC FUNCTIONS
========================================= */

window.VeyraFeatures = {
  generateReport: generateVeyraReport,
  generateCitations: generateVeyraCitations,
  updateAnalytics: updateVeyraAnalytics,
  askAI: askVeyraAI,
  saveCloudSession: saveVeyraCloudSession,
  loadCloudHistory: loadVeyraCloudHistory
};