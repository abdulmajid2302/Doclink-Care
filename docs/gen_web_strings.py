"""Copies the app's Urdu / Sindhi tables (Dart) to JSON for the website, so
both show the same wording. Run after changing app/lib/core/l10n/strings_*.dart."""
import json
import re

ENTRY = re.compile(r"^\s*'((?:[^'\\]|\\.)*)'\s*:\s*'((?:[^'\\]|\\.)*)',\s*$", re.M)


def unescape(s):
    return s.replace("\\'", "'").replace('\\n', '\n').replace('\\$', '$').replace('\\\\', '\\')


for lang in ('ur', 'sd'):
    src = open(f'G:/DocLink/app/lib/core/l10n/strings_{lang}.dart', encoding='utf-8').read()
    table = {unescape(k): unescape(v) for k, v in ENTRY.findall(src)}
    json.dump(table, open(f'G:/DocLink/frontend/src/i18n/{lang}.json', 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1, sort_keys=True)
    print(lang, len(table))
