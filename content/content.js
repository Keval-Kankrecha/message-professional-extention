const GROQ_API_KEY = "";

async function transformMessage(inputMessage) {
  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "user",
            content: `
            Convert the following message into a professional and polite tone.
Do not add extra information. Keep it clear and concise.
Rules:
- Do not provide explanations.
- Do not provide options.
- Do not change the meaning of the message.
- Maintain the original message's intent.

Message:
"${inputMessage}"
            `,
          },
        ],
      }),
    }
  );

  const data = await response.json();
  return data?.choices[0]?.message?.content?.trim() || inputMessage;
}

/**
 * A robust way to set text that works for both standard inputs
 * and Rich Text Editors (CKEditor, Draft.js, etc.)
 */
async function updateEditableElement(el, newText) {
  el.focus();
  console.log(
    "✍️ Updating element with new text.",
    el.tagName,
    el.isContentEditable,
    newText
  );

  // Handle Standard Inputs/Textareas
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
    el.value = newText;
  }
  // Handle ContentEditable Divs
  else if (el.isContentEditable) {
    // Select all existing content
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);

    // Use execCommand to "type" the new text.
    // This triggers the internal framework's state update.
    if (!document.execCommand("insertText", false, newText)) {
      // Fallback for strict browsers
      el.innerText = newText;
    }
  }

  // Dispatch events to notify the website's framework (React/Angular/Vue)
  const events = ["input", "change", "blur"];
  events.forEach((type) => {
    el.dispatchEvent(new Event(type, { bubbles: true }));
  });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action !== "GET_INPUT_VALUE") return;

  const el = document.activeElement;
  if (!el) return;

  // Determine if the element is actually something we can edit
  const isInput = el.tagName === "INPUT" || el.tagName === "TEXTAREA";
  const isEditable = el.isContentEditable;

  console.log("📝 Active element isInput:", isInput, "isEditable:", isEditable);

  if (!isInput && !isEditable) {
    console.log("❌ Active element is not editable");
    return;
  }

  (async () => {
    // 1. Get existing content
    const existingValue = isInput ? el.value : el.innerText;
    console.log("✏️ Existing value:", existingValue);
    if (!existingValue || existingValue.trim().length === 0) return;

    // 2. Visual Feedback (Loading)
    const originalPlaceholder = isInput ? el.value : el.innerText;
    if (isInput) el.value = "⏳ Transforming...";
    else el.innerText = "⏳ Transforming...";

    // 3. Get transformation from AI
    const updatedText = await transformMessage(existingValue);

    console.log("🤖 Updated value:", updatedText);

    // 4. Update the element
    await updateEditableElement(el, updatedText);

    console.log("✅ Transformation complete");
  })();
});
