const BASE_URL = "https://worktree.io"; // eslint-disable-line default/no-hardcoded-urls

/**
 * Build an Atlassian Document Format (ADF) comment body for a Jira issue.
 *
 * @param {{ host: string, issueKey: string, owner: string, repo: string, codeHost?: 'github' | 'gitlab' }} params
 * @returns {object} ADF document ready to POST to the Jira REST API v3.
 */
export function buildCommentBody({ host, issueKey, owner, repo, codeHost = "github" }) {
  const ownerParam = codeHost === "gitlab" ? "gitlab_owner" : "owner";
  const repoParam = codeHost === "gitlab" ? "gitlab_repo" : "repo";
  const url = `${BASE_URL}/open?jira_host=${encodeURIComponent(host)}&jira_issue_key=${encodeURIComponent(issueKey)}&${ownerParam}=${owner}&${repoParam}=${repo}`;

  return {
    version: 1,
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "A workspace is ready for this issue. ",
          },
          {
            type: "text",
            text: "Open workspace →",
            marks: [
              {
                type: "link",
                attrs: { href: url },
              },
            ],
          },
        ],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Powered by ",
          },
          {
            type: "text",
            text: "Worktree",
            marks: [
              {
                type: "link",
                attrs: { href: BASE_URL },
              },
            ],
          },
          {
            type: "text",
            text: " · ",
          },
          {
            type: "text",
            text: "Install",
            marks: [
              {
                type: "link",
                attrs: { href: `${BASE_URL}#install` },
              },
            ],
          },
        ],
      },
    ],
  };
}
