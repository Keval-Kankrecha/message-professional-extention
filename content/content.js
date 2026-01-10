const GROQ_API_KEY = "";

// CONFIG

// GROQ TRANSFORM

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
Do not add extra information.
Do not provide explanations.
Do not change the meaning.

Message:
"${inputMessage}"
            `,
          },
        ],
      }),
    }
  );

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || inputMessage;
}

// UNIVERSAL REPLACER

function replaceSelectedText(oldValue, newValue) {
  const el = document.activeElement;

  // INPUT / TEXTAREA
  if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
    const start = el.selectionStart;
    const end = el.selectionEnd;

    if (start === end) return false;

    const selectedText = el.value.substring(start, end);
    if (selectedText !== oldValue) return false;

    el.value =
      el.value.substring(0, start) + newValue + el.value.substring(end);

    el.selectionStart = el.selectionEnd = start + newValue.length;
    return true;
  }

  // HTML / contentEditable
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;

  const range = selection.getRangeAt(0);
  const selectedText = selection.toString();

  if (selectedText !== oldValue) return false;

  range.deleteContents();
  range.insertNode(document.createTextNode(newValue));
  selection.removeAllRanges();

  return true;
}

// MESSAGE HANDLER

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action !== "GET_INPUT_VALUE") return;

  const el = document.activeElement;
  if (!el) return;

  const isInput = el.tagName === "INPUT" || el.tagName === "TEXTAREA";
  const isEditable = el.isContentEditable;

  if (!isInput && !isEditable) {
    console.log("❌ Active element not editable");
    return;
  }

  // Get selected text (universal)
  let selectedText = "";

  if (isInput) {
    selectedText = el.value.substring(el.selectionStart, el.selectionEnd);
  } else {
    const selection = window.getSelection();
    selectedText = selection ? selection.toString() : "";
  }

  if (!selectedText || !selectedText.trim()) {
    console.log("❌ No text selected");
    return;
  }

  console.log("✂️ Selected:", selectedText);

  (async () => {
    const transformedText = await transformMessage(selectedText);
    console.log("🤖 Transformed:", transformedText);

    const replaced = replaceSelectedText(selectedText, transformedText);

    if (!replaced) {
      console.log("❌ Replacement failed");
      return;
    }

    // Notify frameworks
    ["input", "change", "blur"].forEach((event) => {
      el.dispatchEvent(new Event(event, { bubbles: true }));
    });

    console.log("✅ Text replaced successfully");
  })();
});
