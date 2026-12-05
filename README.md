# readr

**Skimmable AI replies.** Each markdown style gets one fixed meaning, so you spot what matters at a glance. In Claude Code, those styles also get real colors.

![readr in Claude Code: a reply about deleting a folder safely](docs/images/readr-answer.png)

![readr in Claude Code: a project status update with a table, a risk and the next step](docs/images/readr-status.png)

*Real Claude Code replies with readr on. Yellow = key point, blue = technical, green = action, red = avoid, red badge = danger, magenta = numbers.*

Works with any LLM: Claude Code, Hermes Agent (Telegram included), Cursor, Codex, Windsurf and 30+ other CLIs, plus ChatGPT, Claude.ai and Gemini.

## The styles

| You see | Meaning | Written as | Color in Claude Code |
|---|---|---|---|
| **Bold** | the key point, the conclusion | `**text**` | yellow |
| `Code` | technical: files, commands, values | `` `text` `` | blue |
| ~~Strikethrough~~ | wrong, outdated, to avoid | `~~text~~` | red |
| *Italic* | the action to take, the fix | `*text*` | green |
| ***Bold italic*** | danger, irreversible or risky | `***text***` | white on red |
| Numbers | data: amounts, %, dates, times | nothing to write | magenta |

The AI also follows a few layout rules:

- the answer comes first, in one bold sentence;
- paragraphs stay short (3 lines max) and lists start at 3 items;
- emojis only in headings, never in the text;
- the reply ends with the next step.

The full rules are in [`rules.md`](rules.md) (under 1,500 characters). They apply to chat replies only, never to files, commits or code comments.

## Install

### Claude Code (always on, with colors)

```bash
claude plugin marketplace add thomashuangth/readr
claude plugin install readr@readr
```

New sessions use readr automatically. Colors follow your terminal's palette, so they read well on light and dark themes.

**Sessions already open:** type `/reload-plugins` (colors), then `/readr:readr` (writing rules).

### Other CLIs (Cursor, Codex, Windsurf, Cline…)

```bash
npx skills add thomashuangth/readr
```

Type `/readr` at the start of a session. To keep it always on, paste the content of [`rules.md`](rules.md) into your `AGENTS.md`, your Cursor rules or your CLI's rules file.

### Hermes Agent (CLI, Telegram and other chats)

```bash
hermes plugins install thomashuangth/readr/hermes --enable
```

<img src="docs/images/readr-telegram.png" alt="readr on Telegram through Hermes Agent: emoji section headings, bullets, a bold first line and the next step" width="380" align="right">

New sessions get the rules automatically. Telegram has no text colors and no heading sizes, so on Telegram readr adds phone layout rules ([`hermes/telegram.md`](hermes/telegram.md)):

- section headings start with an emoji that always means the same thing: ✅ done, ❌ problem, ⚠️ risk, 💡 why, 🔧 how to, 📌 key facts, ❓ question;
- the first line is a short bold answer, readable in the notification;
- the last line is the next step, after 👉;
- one idea per line, no tables, about one phone screen.

Before sending, readr also turns `-` bullets into `•`, plain emoji labels into bold headings and a danger line into a ⚠️ quote, which Telegram can't show otherwise.

*Image: a real model reply, sent through the plugin and Hermes's MarkdownV2 conversion, drawn in Telegram's dark theme.*

<br clear="right">

### Web chats (ChatGPT, Claude.ai, Gemini)

Paste the content of [`rules.md`](rules.md) into custom instructions:

- **ChatGPT:** Settings → Personalization → Custom instructions
- **Claude.ai:** Settings → Profile → Preferences
- **Gemini:** Saved info, or a Gem

There are no colors there, but the meanings stay the same: bold, italic, strikethrough, code.

## Use

There is nothing to do: ask your questions as usual.

- **Turn off in Claude Code:** `claude plugin disable readr`, and `claude plugin enable readr` to turn it back on.
- **Rules without colors:** set the `NO_COLOR` environment variable.
- **Works with [caveman](https://github.com/JuliusBrussee/caveman):** caveman makes replies short, readr makes them skimmable. They stack.

## FAQ

**Does it change what Claude reads or stores?**
No. Colors are added on screen only, by a `MessageDisplay` hook. The conversation keeps the original text. If the hook fails, Claude Code shows the plain text.

**Some terminals showed `~~` around struck text.**
Claude Code prints raw `~~` in terminals it doesn't know support strikethrough. readr removes the markers and draws the strike itself, so you get red text in every terminal.

**Does it change `claude -p` output or the SDKs?**
No. Colors are added in the interactive terminal only. Print mode, the SDKs and the IDE or desktop apps get the plain text, so scripts never see escape codes.

**What is never colored?**
Code blocks, headings, links, URLs, list numbers and identifiers like `v2`.

## How it works

- [`rules.md`](rules.md) is the single source. `npm run sync` builds [`skills/readr/SKILL.md`](skills/readr/SKILL.md) from it.
- In Claude Code, a `SessionStart` hook injects the rules and a `MessageDisplay` hook colors the styles.
- [`hermes/`](hermes) is the Hermes plugin: a system prompt section with the rules and a `transform_llm_output` hook for Telegram. `npm run sync` copies `rules.md` into it.
- Tests: `npm test` (Node 18+, no dependencies) and `npm run test:hermes` (Python 3.9+).

---

## En français

**Des réponses d'IA lisibles en diagonale.** Chaque style markdown a un sens fixe, pour repérer l'essentiel d'un coup d'œil. Dans Claude Code, ces styles s'affichent en plus en vraies couleurs.

Fonctionne avec n'importe quel LLM : Claude Code, Cursor, Codex, Windsurf et plus de 30 autres CLI, ainsi que ChatGPT, Claude.ai et Gemini.

### Les styles

| Tu vois | Sens | Couleur dans Claude Code |
|---|---|---|
| **Gras** | l'essentiel, la conclusion | jaune |
| `Code` | technique : fichiers, commandes, valeurs | bleu |
| ~~Barré~~ | faux, obsolète, à éviter | rouge |
| *Italique* | l'action à faire, la solution | vert |
| ***Gras italique*** | danger, irréversible ou risqué | blanc sur fond rouge |
| Chiffres | données : montants, %, dates, heures (automatique) | magenta |

L'IA donne la réponse d'abord, garde des paragraphes courts, met les emojis seulement dans les titres et termine par la prochaine étape. Les règles s'appliquent aux réponses dans le chat, jamais aux fichiers, commits ou commentaires de code.

### Installation

**Claude Code** (toujours actif, avec couleurs) :

```bash
claude plugin marketplace add thomashuangth/readr
claude plugin install readr@readr
```

Dans les sessions déjà ouvertes, tape `/reload-plugins` puis `/readr:readr`.

**Autres CLI** : `npx skills add thomashuangth/readr`, puis tape `/readr` en début de session. Pour le mode toujours actif, colle le contenu de [`rules.md`](rules.md) dans ton `AGENTS.md` ou les règles de ton outil.

**Hermes Agent** (CLI, Telegram…) : `hermes plugins install thomashuangth/readr/hermes --enable`, et c'est actif dès la session suivante. Sur Telegram, pas de couleurs ni de tailles de titre : chaque section commence par un emoji au sens fixe (✅ fait, ❌ problème, ⚠️ risque, 💡 pourquoi, 🔧 comment, 📌 à retenir, ❓ question), la prochaine étape suit 👉, et le danger devient une citation ⚠️.

**ChatGPT, Claude.ai, Gemini** : colle le contenu de [`rules.md`](rules.md) dans les instructions personnalisées.

### Utilisation

Rien à faire : pose tes questions comme d'habitude.

- **Désactiver dans Claude Code :** `claude plugin disable readr`, puis `claude plugin enable readr` pour le réactiver.
- **Règles sans couleurs :** définis la variable d'environnement `NO_COLOR`.
- **Compatible avec caveman :** caveman raccourcit les réponses, readr les rend lisibles en diagonale.
