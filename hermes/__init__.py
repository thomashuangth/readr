"""readr for Hermes Agent.

1. Injects readr's rules (rules.md) into every new session's system prompt, plus phone
   layout rules (telegram.md) on Telegram, which shows no colors and no heading sizes.
2. On Telegram, rewrites the reply before it is sent (code spans and code blocks untouched):
   - ***danger***: Hermes's MarkdownV2 conversion shows it with stray asterisks. A danger line
     alone becomes a warning quote, a danger span inside a sentence becomes bold.
   - "- " and "* " bullets become "•" (nested: "◦"): Telegram has no list rendering.
   - A section label written as plain text ("🔧 Steps") becomes bold, like a heading.
"""

import pathlib
import re

HERE = pathlib.Path(__file__).parent
RULES = HERE / "rules.md"
TELEGRAM = HERE / "telegram.md"

DANGER = re.compile(r"(?<!\*)\*\*\*(?=[^\s*])(.+?)(?<=[^\s*])\*\*\*(?!\*)")
DANGER_LINE = re.compile(r"^(\s*)\*\*\*(?=[^\s*])(.+?)(?<=[^\s*])\*\*\*\s*$")
FENCE = re.compile(r"^\s*(`{3,}|~{3,})")
CODE = re.compile(r"(`[^`]+`)")
BULLET = re.compile(r"^(\s*)[-*] (?=\S)")
# A section label: one of telegram.md's emojis, then 1 to 5 words, no final period.
LABEL = re.compile(r"^(?:✅|❌|⚠️|⚠|💡|🔧|📌|❓) ?\S+(?: \S+){0,4}$")


def _fix_line(line):
    m = DANGER_LINE.match(line)
    if m and "`" not in m.group(2):
        return "{}> ⚠️ **{}**".format(m.group(1), m.group(2))
    if LABEL.match(line) and not line.endswith((".", "!", "?", ":")):
        return "**{}**".format(line)
    line = BULLET.sub(lambda b: b.group(1) + ("◦ " if b.group(1) else "• "), line)
    parts = CODE.split(line)
    return "".join(p if i % 2 else DANGER.sub(r"**\1**", p) for i, p in enumerate(parts))


def fix_for_telegram(text):
    out, fence = [], None
    for line in text.split("\n"):
        m = FENCE.match(line)
        if fence:
            if m and m.group(1)[0] == fence[0] and len(m.group(1)) >= len(fence) \
                    and not line.strip()[len(m.group(1)):].strip():
                fence = None
            out.append(line)
        elif m:
            fence = m.group(1)
            out.append(line)
        else:
            out.append(_fix_line(line))
    return "\n".join(out)


def _section(session_info):
    rules = RULES.read_text(encoding="utf-8")
    if session_info.get("platform") == "telegram":
        return rules + "\n" + TELEGRAM.read_text(encoding="utf-8")
    return rules


def _transform(response_text="", platform="", **kwargs):
    if platform != "telegram" or not response_text:
        return None
    fixed = fix_for_telegram(response_text)
    return fixed if fixed != response_text else None


def register(ctx):
    ctx.register_system_prompt_section("readr.rules", _section, max_chars=4000)
    ctx.register_hook("transform_llm_output", _transform)
