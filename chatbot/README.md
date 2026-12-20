# IRF website assistant: relay setup

The chat box on the website (`chatbot.js` and `chatbot.css` in the site root) answers
common questions by itself. Typed questions are answered by Grandpa AI
(https://libgrandpaai.com), through the small relay in this folder.

**Why a relay?** The website is on GitHub Pages, which cannot keep secrets. Anything in
the site's files can be read by every visitor, so the Grandpa API key must never be put
there. The relay runs on Vercel, keeps the key as a secret setting, adds IRF's
instructions and facts, and only answers requests from impactreachglobal.org.

```
Visitor's browser → relay on Vercel (holds the key) → libgrandpaai.com
```

## Deploy it (about 10 minutes, free Vercel account)

1. Sign in at https://vercel.com with the GitHub account that owns this repository.
2. **Add New… → Project**, choose this repository, then **Import**.
3. Under **Root Directory**, click **Edit** and choose `chatbot`. Leave the other build
   settings as they are.
4. Open **Environment Variables** and add:
   - Name `GRANDPA_API_KEY`, value: your `gpa_…` key.
5. Click **Deploy**. When it finishes, copy the project address, for example
   `https://irf-assistant.vercel.app`.
6. In `chatbot.js` in the site root, set the address of the relay:

   ```js
   const ENDPOINT = 'https://irf-assistant.vercel.app/api/chat';
   ```

   Commit and push. Once GitHub Pages updates, typed questions are answered by Grandpa.

If you change the key later, update it in Vercel (**Settings → Environment Variables**)
and redeploy. A new setting only takes effect after a new deployment.

## Settings

| Setting | Where | Purpose |
| --- | --- | --- |
| `GRANDPA_API_KEY` | Vercel environment variable (secret) | Required. The Grandpa API key. |
| `EXTRA_ALLOWED_ORIGINS` | Vercel environment variable (optional) | Other sites allowed to use the relay, comma separated, e.g. a test address. `impactreachglobal.org` and `www.impactreachglobal.org` are always allowed. |

## What the relay does

- Answers only requests whose page is on impactreachglobal.org, so other sites cannot
  spend IRF's credit.
- Limits each visitor to 20 messages per 10 minutes, keeps only the latest 12 messages
  of a conversation, and caps each message at 1,200 characters.
- Gives Grandpa IRF's facts and rules (in `api/chat.js`, `SYSTEM_PROMPT`): stay on IRF
  topics, never invent results or programs, describe 2026–2031 targets as goals, never
  write out bank account numbers (it links to the Donate page instead), and point
  visitors to IRF's email or Contact page when unsure.
- Does not store conversations. The visitor's own browser keeps the conversation only
  until the tab is closed.

**Keep the facts current:** when programs, contacts or leadership change on the
website, update `SYSTEM_PROMPT` in `api/chat.js` too and redeploy.

## Cost

Each typed question is one paid Grandpa request. Check the key's remaining credit for
free:

```bash
curl https://libgrandpaai.com/v1/key -H "Authorization: Bearer $GRANDPA_API_KEY"
```

Buy more credit from the Grandpa AI developers page. Answers to the common-question
buttons are built into the chat box and cost nothing.
