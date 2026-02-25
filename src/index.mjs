import http from "node:http";
import { buildCommentBody } from "./comment.mjs";

const JIRA_HOST = process.env.JIRA_HOST;
const JIRA_USER_EMAIL = process.env.JIRA_USER_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;
const GITHUB_OWNER = process.env.GITHUB_OWNER;
const GITHUB_REPO = process.env.GITHUB_REPO;
const GITLAB_OWNER = process.env.GITLAB_OWNER;
const GITLAB_REPO = process.env.GITLAB_REPO;

for (const [name, val] of Object.entries({ JIRA_HOST, JIRA_USER_EMAIL, JIRA_API_TOKEN })) {
  if (!val) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

const hasGitHub = GITHUB_OWNER && GITHUB_REPO;
const hasGitLab = GITLAB_OWNER && GITLAB_REPO;

if (!hasGitHub && !hasGitLab) {
  console.error(
    "Missing required environment variables: set GITHUB_OWNER + GITHUB_REPO or GITLAB_OWNER + GITLAB_REPO",
  );
  process.exit(1);
}

const codeHost = hasGitLab ? "gitlab" : "github";
const owner = hasGitLab ? GITLAB_OWNER : GITHUB_OWNER;
const repo = hasGitLab ? GITLAB_REPO : GITHUB_REPO;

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
    owner,
    repo,
    codeHost,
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
