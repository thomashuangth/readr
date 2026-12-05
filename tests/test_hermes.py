"""Tests for the Hermes plugin (hermes/__init__.py). Run: python3 -m unittest discover -s tests"""

import importlib.util
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent


def load_plugin():
    spec = importlib.util.spec_from_file_location(
        "readr_hermes", ROOT / "hermes" / "__init__.py",
        submodule_search_locations=[str(ROOT / "hermes")])
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


plugin = load_plugin()
fix = plugin.fix_for_telegram


class FakeCtx:
    def __init__(self):
        self.sections = {}
        self.hooks = {}

    def register_system_prompt_section(self, id, content, **kwargs):
        self.sections[id] = (content, kwargs)

    def register_hook(self, name, callback):
        self.hooks[name] = callback


class TelegramDanger(unittest.TestCase):
    def test_danger_alone_on_its_line_becomes_a_warning_quote(self):
        self.assertEqual(fix("Intro.\n\n***rm -rf is irreversible***\n\nNext."),
                         "Intro.\n\n> ⚠️ **rm -rf is irreversible**\n\nNext.")

    def test_danger_inside_a_sentence_becomes_bold(self):
        self.assertEqual(fix("The ***old server*** must stay up."),
                         "The **old server** must stay up.")

    def test_danger_in_a_list_item_becomes_bold(self):
        self.assertEqual(fix("- ***never*** do this"), "• **never** do this")

    def test_inline_code_is_untouched(self):
        self.assertEqual(fix("Type `***x***` literally."), "Type `***x***` literally.")

    def test_fenced_code_is_untouched(self):
        text = "```\n***x***\n```\n***y***"
        self.assertEqual(fix(text), "```\n***x***\n```\n> ⚠️ **y**")

    def test_bold_and_italic_are_untouched(self):
        text = "**key** and *action* and ~~old~~"
        self.assertEqual(fix(text), text)


class TelegramHeadings(unittest.TestCase):
    def test_plain_emoji_label_becomes_bold(self):
        self.assertEqual(fix("🔧 Before the switch\n- x"), "**🔧 Before the switch**\n• x")

    def test_markdown_heading_is_kept(self):
        self.assertEqual(fix("## ✅ Done"), "## ✅ Done")

    def test_bold_label_is_kept(self):
        self.assertEqual(fix("**⚠️ Risk**"), "**⚠️ Risk**")

    def test_next_step_line_is_not_a_heading(self):
        self.assertEqual(fix("👉 Lower the TTL today."), "👉 Lower the TTL today.")

    def test_long_emoji_sentence_is_not_a_heading(self):
        line = "✅ The files were copied to the new server yesterday."
        self.assertEqual(fix(line), line)


class TelegramBullets(unittest.TestCase):
    def test_dash_and_star_bullets_become_dots(self):
        self.assertEqual(fix("- one\n* two"), "• one\n• two")

    def test_nested_bullets_become_hollow_dots(self):
        self.assertEqual(fix("- one\n  - sub"), "• one\n  ◦ sub")

    def test_numbered_lists_are_kept(self):
        self.assertEqual(fix("1. one\n2. two"), "1. one\n2. two")

    def test_bullets_in_code_blocks_are_kept(self):
        self.assertEqual(fix("```\n- x\n```"), "```\n- x\n```")

    def test_italic_line_is_not_a_bullet(self):
        self.assertEqual(fix("*do this*"), "*do this*")


class Hooks(unittest.TestCase):
    def setUp(self):
        self.ctx = FakeCtx()
        plugin.register(self.ctx)
        self.transform = self.ctx.hooks["transform_llm_output"]

    def section(self, platform):
        content, _ = self.ctx.sections["readr.rules"]
        return content({"platform": platform}) if callable(content) else content

    def test_rules_are_injected_everywhere(self):
        rules = (ROOT / "rules.md").read_text(encoding="utf-8")
        self.assertEqual(self.section("discord"), rules)

    def test_telegram_gets_the_phone_rules_too(self):
        rules = (ROOT / "rules.md").read_text(encoding="utf-8")
        telegram = (ROOT / "hermes" / "telegram.md").read_text(encoding="utf-8")
        self.assertEqual(self.section("telegram"), rules + "\n" + telegram)

    def test_section_fits_hermes_limit(self):
        self.assertLessEqual(len(self.section("telegram")), 4000)

    def test_transform_rewrites_danger_on_telegram(self):
        self.assertEqual(self.transform(response_text="***x***", session_id="s", model="m",
                                        platform="telegram"), "> ⚠️ **x**")

    def test_transform_leaves_other_platforms_alone(self):
        self.assertIsNone(self.transform(response_text="***x***", session_id="s", model="m",
                                         platform="cli"))

    def test_transform_returns_none_when_nothing_changes(self):
        self.assertIsNone(self.transform(response_text="**x**", session_id="s", model="m",
                                         platform="telegram"))


if __name__ == "__main__":
    unittest.main()
