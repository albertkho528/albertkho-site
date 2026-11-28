# Set up the portfolio editor for albertkho.com

The public portfolio stays on its current host. A separate Cloudflare Worker serves the editor at `https://admin.albertkho.com`. When you publish, it commits the project list to `albertkho528/albertkho-site` on `main`. Your existing hosting integration builds and deploys the English, Indonesian, and Chinese pages from that commit.

## How you post a project

Choose **Add project**, write the title, category, and description once in English, and add your links and tags. Click **Translate from English** to draft Indonesian and Chinese. Use the language tabs to review the wording, then click **Publish changes** once for all three pages. The same links, tags, screenshots, and display order apply in every language.

The translation button sends only the selected project's English text fields to Cloudflare Workers AI. You can edit its drafts before publishing. It fills missing translations and offers to refresh translations of English fields changed in the current editing session. To regenerate an existing translation later, clear its field and click Translate again. Leave a translation blank to use the current English text on that page. English fallback also works when AI is unavailable.

## 1. Connect the public site to the project list

From the **albertkho-site repository root**, check the remote and branch, then push the local implementation commit.

```powershell
git remote -v
git status -sb
git push origin main
```

The intended remote is `https://github.com/albertkho528/albertkho-site`. If Git reports that the remote has newer commits, fetch and reconcile them before pushing. Avoid a force push. If your repository requires a pull request, merge the implementation through your normal review.

In your **existing public hosting project**, confirm the production repository and branch match the above. The Astro build command is `npm run build`, the project root is the repository root, and the static output is `dist`. Set the site's build variable `SITE_URL` to `https://albertkho.com`. If this is an existing Workers Static Assets deployment, keep its working asset deployment command. If the host uses build watch paths, include `src/data/projects.json`. Wait for the deployment and check all three languages. A manual-upload host needs a Git-triggered deployment pipeline for automatic publishing.

The editor writes directly to the production branch. If your rules require every content change to go through a pull request, this version needs a pull-request publishing workflow before you can use its Publish button. Keep your existing branch protections.

## 2. Protect the admin hostname first

1. Sign into the Cloudflare account that manages the **active** `albertkho.com` DNS zone. The Worker custom domain requires that active zone. If Cloudflare is only your registrar and another provider serves your nameservers, resolve that hosting decision before attaching the admin hostname. Your apex and Market Lab records are outside this setup.
2. Open **Zero Trust → Access controls → Applications → Create new application**. Choose the self-hosted web application option. Name it **Albert portfolio editor**.
3. Add public hostname **admin.albertkho.com** and leave the path blank. This covers the editor, its assets, and its API. Set a short session duration, for example one hour.
4. Add an **Allow** policy. Under **Include → Emails**, enter only the exact email address you will use. Select your identity provider and require MFA there or enable Access independent MFA. Save the application.
5. Copy the application's **Application Audience (AUD) tag** from its details. Find your **team domain** in Zero Trust settings. The issuer looks like `https://your-team.cloudflareaccess.com`, with no trailing slash. Keep both values for step 4.

[Cloudflare Access application setup](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) · [Application token validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

## 3. Create a GitHub publishing credential

Open GitHub **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Choose your account as resource owner, set an expiration, select **Only select repositories**, and select **albertkho-site**. Under repository permissions, grant **Contents → Read and write**. GitHub includes read-only metadata access. Leave the remaining permissions at their defaults.

Copy the token into your password manager until step 4. The Worker limits browser operations to one file. GitHub grants the token repository-level Contents access, so anyone who obtains the token could modify other contents in this repository. Enter it only at Wrangler's secret prompt. Before it expires, create a replacement, update the Worker secret, verify a publish, and revoke the old token.

[GitHub fine-grained token settings](https://github.com/settings/personal-access-tokens/new) · [GitHub repository contents API](https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents)

## 4. Deploy the separate admin Worker

Use a current Node.js LTS with npm (Node 24 works for the project). From the **repository root**, run these PowerShell commands. Wrangler opens a browser for your Cloudflare login. Choose the account that owns the active zone.

```powershell
cd admin
npm ci
npm test
npx wrangler@4 login
npx wrangler@4 whoami
npx wrangler@4 deploy
```

The configuration attaches only `admin.albertkho.com`. Cloudflare creates its DNS record and certificate. If that hostname already has a record or service, inspect it before proceeding. Until the access settings exist, the Worker denies access.

Run the following commands one at a time. Paste the **value** at each interactive prompt.

| Command | Value to enter |
| --- | --- |
| `npx wrangler@4 secret put ACCESS_ISSUER` | Full team URL from step 2, such as `https://your-team.cloudflareaccess.com` |
| `npx wrangler@4 secret put ACCESS_AUD` | The admin application's AUD tag |
| `npx wrangler@4 secret put ADMIN_EMAIL` | The exact owner email in your Access policy |
| `npx wrangler@4 secret put GITHUB_TOKEN` | The fine-grained token from step 3 |

The admin Worker runs verification before serving any asset or API response. It checks the signed Access token against your team issuer and application audience, validates its expiry, enforces the owner email, and requires same-origin JSON writes. Alternate Workers preview and workers.dev addresses are disabled. All values above belong to the admin Worker.

The included Wrangler configuration also binds Workers AI as `AI`. Translation uses the account's Workers AI allowance or applicable usage charges when you click the translation button. It needs no additional API key. [Workers AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/) · [Translation model and pricing](https://developers.cloudflare.com/workers-ai/models/m2m100-1.2b/)

[Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

## 5. Verify your first publish

1. In a private browser window, open `https://admin.albertkho.com/api/projects`. You should see Cloudflare sign-in before any portfolio data. Open the homepage of the admin hostname and sign in with your allowed account.
2. Confirm the six migrated projects appear on first setup. Make a small English edit you want to publish. Click **Translate from English**, then review the generated Indonesian and Chinese wording, particularly finance terms and proper names.
3. Click **Publish changes** and confirm. The editor shows the Git commit ID. In the public hosting project's deployments, wait for that commit to succeed. Check the project on `https://albertkho.com/#builds`, `/id/#builds`, and `/zh/#builds`.
4. Sign out and revisit the editor from a signed-out window. Both the editor and its API should require authentication. Your public portfolio should open normally for a signed-out visitor.

Edits stay in the current tab until you publish. A single publish saves the whole list, including removals and order changes. Screenshots are selectable from the three bundled assets. Adding a new screenshot asset still requires a repository change.

## If something goes wrong

| Symptom | What to check |
| --- | --- |
| Sign-in works, then the editor returns 401 | Check the issuer, AUD, and the hostname on the Access application. Sign in again after changing them. |
| The editor returns 403 after sign-in | Match the identity provider's email claim to both the Access allow policy and `ADMIN_EMAIL`. |
| The editor reports missing settings or cannot load projects | Check all four Worker secrets, token expiration, repository selection, and that `src/data/projects.json` exists on `main`. |
| Publishing reports a conflict | Another edit changed the file. Copy your unsaved text, reload the latest list, then reapply your change. |
| A commit exists but the public site still shows old content | Look up that commit in the public host's deployment logs. Check the production branch, build watch paths, build result, and custom domain. |
| A published edit needs undoing | If it was the latest edit, revert the content commit on GitHub or run `git revert <commit-id>` from a current checkout and push through your normal workflow. For an older edit, review subsequent changes first. |
| The publishing token may have leaked | Revoke it in GitHub immediately. Inspect the repository history and deployments, then set a replacement using `wrangler secret put GITHUB_TOKEN`. |

Future editor code changes need a new `npx wrangler@4 deploy` from `admin/`. Routine portfolio edits only need the Publish button.
