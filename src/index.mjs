import http from "node:http";
import { buildCommentBody } from "./comment.mjs";

const JIRA_HOST = process.env.JIRA_HOST;
const JIRA_USER_EMAIL = process.env.JIRA_USER_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;
const GITHUB_OWNER = process.env.GITHUB_OWNER;
const GITHUB_REPO = process.env.GITHUB_REPO;

for (const [name, val] of Object.entries({
  JIRA_HOST,
  JIRA_USER_EMAIL,
  JIRA_API_TOKEN,
  GITHUB_OWNER,
  GITHUB_REPO,
})) {
  if (!val) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

const auth = Buffer.from(`${JIRA_USER_EMAIL}:${JIRA_API_TOKEN}`).toString("base64");

const server = http.createServer(async (req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405);
    res.end("Method Not Allowed");
    return;
  }

  let body;
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    body = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    res.writeHead(400);
    res.end("Invalid JSON");
    return;
  }

  if (body.webhookEvent !== "jira:issue_created") {
    res.writeHead(200);
    res.end("OK (ignored)");
    return;
  }

  const issueKey = body.issue?.key;
  if (!issueKey) {
    res.writeHead(400);
    res.end("Missing issue key");
    return;
  }

  const commentBody = buildCommentBody({
    host: JIRA_HOST,
    issueKey,
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
  });

  const url = `https://${JIRA_HOST}/rest/api/3/issue/${issueKey}/comment`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ body: commentBody }),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`Jira API error ${response.status}: ${text}`);
    res.writeHead(500);
    res.end("Failed to post comment");
    return;
  }

  console.info(`Posted workspace link for issue ${issueKey}`);
  res.writeHead(200);
  res.end("OK");
});

const port = process.env.PORT ?? 3000;
server.listen(port, () => {
  console.info(`Listening on :${port}`);
});
