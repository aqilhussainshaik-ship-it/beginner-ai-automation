# Beginner AI Automation Web App

A small web app for learning how AI automation works. Paste rough text, choose an action, and get an automated result.

## Run it

```powershell
npm start
```

Then open:

```text
http://localhost:3000
```

## Use real AI

Set your OpenAI API key before starting the server:

```powershell
$env:OPENAI_API_KEY="your_api_key_here"
npm start
```

Optional: choose a different model.

```powershell
$env:OPENAI_MODEL="gpt-5.4-mini"
npm start
```

Without an API key, the app runs in demo mode so beginners can still try the workflow.
