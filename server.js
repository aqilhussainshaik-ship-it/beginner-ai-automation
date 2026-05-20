const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const PUBLIC_DIR = path.join(__dirname, "public");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

const automationPrompts = {
  summarize:
    "Summarize the user's text into clear beginner-friendly bullet points. Keep the important details.",
  rewrite:
    "Rewrite the user's text so it sounds clear, polished, and professional. Keep the original meaning.",
  email:
    "Turn the user's text into a concise professional email with a subject line, greeting, body, and closing.",
  checklist:
    "Turn the user's text into a practical checklist with short action items."
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body is too large."));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function demoAutomation(action, text) {
  const cleanText = text.trim().replace(/\s+/g, " ");
  const preview = cleanText.length > 220 ? `${cleanText.slice(0, 220)}...` : cleanText;

  if (action === "email") {
    return `Subject: Quick follow-up\n\nHi there,\n\n${preview}\n\nPlease let me know what you think.\n\nBest,\nYour Name`;
  }

  if (action === "checklist") {
    return [
      "- Review the main request",
      "- Identify the next action",
      "- Prepare a clear response",
      "- Follow up if more information is needed"
    ].join("\n");
  }

  if (action === "summarize") {
    return [`- Main idea: ${preview}`, "- Next step: decide what action should happen first."].join("\n");
  }

  return `I wanted to let you know that ${preview.charAt(0).toLowerCase()}${preview.slice(
    1
  )}. Thank you for your patience while we work on this.`;
}

async function callOpenAI(action, text) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      result: demoAutomation(action, text),
      demo: true
    };
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      input: [
        {
          role: "developer",
          content:
            "You power a beginner AI automation app. Return only the finished output, with no extra explanation."
        },
        {
          role: "user",
          content: `${automationPrompts[action]}\n\nUser text:\n${text}`
        }
      ],
      max_output_tokens: 500
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const message = data.error?.message || "The AI request failed.";
    throw new Error(message);
  }

  const outputText =
    data.output_text ||
    data.output
      ?.flatMap((item) => item.content || [])
      .map((content) => content.text)
      .filter(Boolean)
      .join("\n")
      .trim();

  return {
    result: outputText || "No text was returned by the model.",
    demo: false
  };
}

async function handleApi(req, res) {
  try {
    const body = await readBody(req);
    const payload = JSON.parse(body || "{}");
    const action = String(payload.action || "");
    const text = String(payload.text || "").trim();

    if (!automationPrompts[action]) {
      sendJson(res, 400, { error: "Choose a valid automation action." });
      return;
    }

    if (!text) {
      sendJson(res, 400, { error: "Add some text first." });
      return;
    }

    const result = await callOpenAI(action, text);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, { error: error.message || "Something went wrong." });
  }
}

function serveStatic(req, res) {
  const requestedPath = req.url === "/" ? "/index.html" : req.url;
  const safePath = path.normalize(decodeURIComponent(requestedPath)).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/automate") {
    handleApi(req, res);
    return;
  }

  if (req.method === "GET") {
    serveStatic(req, res);
    return;
  }

  res.writeHead(405);
  res.end("Method not allowed");
});

server.listen(PORT, () => {
  console.log(`Beginner AI Automation app running at http://localhost:${PORT}`);
});
