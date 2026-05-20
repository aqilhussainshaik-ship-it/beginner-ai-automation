const form = document.querySelector("#automation-form");
const input = document.querySelector("#input-text");
const output = document.querySelector("#result-output");
const statusMessage = document.querySelector("#status-message");
const runButton = document.querySelector("#run-button");
const copyButton = document.querySelector("#copy-button");
const actionButtons = Array.from(document.querySelectorAll(".action-button"));

let selectedAction = "rewrite";

function setStatus(message, type = "normal") {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-warning", type === "warning");
}

actionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedAction = button.dataset.action;
    actionButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    setStatus("");
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    setStatus("Add some text first.", "warning");
    input.focus();
    return;
  }

  runButton.disabled = true;
  runButton.textContent = "Running...";
  output.textContent = "Working on it...";
  setStatus("");

  try {
    const response = await fetch("/api/automate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        action: selectedAction,
        text
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "The automation failed.");
    }

    output.textContent = data.result;
    setStatus(data.demo ? "Demo mode: add OPENAI_API_KEY to use real AI." : "Done.");
  } catch (error) {
    output.textContent = "Something went wrong.";
    setStatus(error.message, "warning");
  } finally {
    runButton.disabled = false;
    runButton.textContent = "Run automation";
  }
});

copyButton.addEventListener("click", async () => {
  const text = output.textContent.trim();
  if (!text || text === "Your automated result will appear here.") {
    setStatus("Run an automation first.", "warning");
    return;
  }

  await navigator.clipboard.writeText(text);
  setStatus("Copied.");
});
