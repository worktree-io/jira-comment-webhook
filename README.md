# jira-comment-webhook

A webhook server that automatically posts an [Open workspace](https://worktree.io) comment on newly created Jira issues.

When a Jira issue is created, the webhook posts a comment containing a direct link to open a [Worktree](https://worktree.io) workspace for that issue.

## How it works

1. Jira sends a `jira:issue_created` webhook event to this server
2. The server posts a comment on the issue with a link to open a Worktree workspace

## Setup

### Environment variables

| Variable | Description |
|---|---|
| `JIRA_HOST` | Your Jira instance hostname (e.g. `your-org.atlassian.net`) |
| `JIRA_USER_EMAIL` | Email address of the Jira user for API authentication |
| `JIRA_API_TOKEN` | Jira API token ([generate one here](https://id.atlassian.com/manage-profile/security/api-tokens)) |
| `GITHUB_OWNER` | GitHub repository owner/org (e.g. `my-org`) |
| `GITHUB_REPO` | GitHub repository name (e.g. `my-repo`) |
| `PORT` | Port to listen on (default: `3000`) |

### Running

```sh
pnpm install
JIRA_HOST=your-org.atlassian.net \
JIRA_USER_EMAIL=you@example.com \
JIRA_API_TOKEN=your-token \
GITHUB_OWNER=my-org \
GITHUB_REPO=my-repo \
pnpm start
```

### Jira webhook configuration

In your Jira project settings, create a webhook pointing to this server:

- **URL**: `http://your-server:3000`
- **Events**: Issue → created

## License

MIT
