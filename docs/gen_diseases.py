import json
import sys

data = json.load(open(sys.argv[1], encoding='utf-8'))
web_out, app_out = sys.argv[2], sys.argv[3]
# Urdu / Sindhi texts live in a separate file keyed by disease id.
l10n_path = sys.argv[4] if len(sys.argv) > 4 else sys.argv[1].replace('.json', '_l10n.json')
l10n = json.load(open(l10n_path, encoding='utf-8'))
for d in data:
    t = l10n[d['id']]
    d['ur'] = {'name': d['urdu'], **t['ur']}
    d['sd'] = t['sd']
    for lang in ('ur', 'sd'):
        assert len(d[lang]['symptoms']) == len(d['symptoms']), (d['id'], lang)
        assert d[lang]['name'] and d[lang]['system'] and d[lang]['seeDoctor'], (d['id'], lang)
assert len(data) >= 30, len(data)
ids = [d['id'] for d in data]
assert len(ids) == len(set(ids))

js = ["// Common diseases shown after Elite Specialists (web). Generated from one",
      "// list shared with the app — keep both in sync by regenerating.",
      "// General health information only; it is not a diagnosis.",
      "export const COMMON_DISEASES = " + json.dumps(data, ensure_ascii=False, indent=2) + ";",
      "",
      "export const diseaseImage = (d) => `/diseases/${d.image}.jpg`;",
      ""]
open(web_out, 'w', encoding='utf-8').write('\n'.join(js))


def dart_str(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'").replace('$', '\\$') + "'"


lines = [
    "// Common diseases shown after Elite Specialists (app). Generated from one",
    "// list shared with the web — keep both in sync by regenerating.",
    "// General health information only; it is not a diagnosis.",
    "",
    "class CommonDisease {",
    "  const CommonDisease({",
    "    required this.id,",
    "    required this.name,",
    "    required this.urdu,",
    "    required this.system,",
    "    required this.image,",
    "    required this.specialty,",
    "    required this.search,",
    "    required this.symptoms,",
    "    required this.seeDoctor,",
    "    required this.ur,",
    "    required this.sd,",
    "  });",
    "",
    "  final String id;",
    "  final String name;",
    "  final String urdu;",
    "  final String system;",
    "  final String image;",
    "  final String specialty;",
    "",
    "  /// What to search the doctor directory for.",
    "  final String search;",
    "  final List<String> symptoms;",
    "  final String seeDoctor;",
    "",
    "  /// Urdu and Sindhi texts: name, system, symptoms, seeDoctor.",
    "  final DiseaseText ur;",
    "  final DiseaseText sd;",
    "",
    "  String get imageAsset => 'assets/images/disease_$image.jpg';",
    "}",
    "",
    "class DiseaseText {",
    "  const DiseaseText({required this.name, required this.system, required this.symptoms, required this.seeDoctor});",
    "  final String name;",
    "  final String system;",
    "  final List<String> symptoms;",
    "  final String seeDoctor;",
    "}",
    "",
    "const List<CommonDisease> kCommonDiseases = [",
]
for d in data:
    lines.append("  CommonDisease(")
    for k in ['id', 'name', 'urdu', 'system', 'image', 'specialty', 'search']:
        lines.append(f"    {k}: {dart_str(d[k])},")
    lines.append("    symptoms: [" + ", ".join(dart_str(s) for s in d['symptoms']) + "],")
    lines.append(f"    seeDoctor: {dart_str(d['seeDoctor'])},")
    for lang in ('ur', 'sd'):
        t = d[lang]
        lines.append(f"    {lang}: DiseaseText(")
        lines.append(f"      name: {dart_str(t['name'])},")
        lines.append(f"      system: {dart_str(t['system'])},")
        lines.append("      symptoms: [" + ", ".join(dart_str(x) for x in t['symptoms']) + "],")
        lines.append(f"      seeDoctor: {dart_str(t['seeDoctor'])},")
        lines.append("    ),")
    lines.append("  ),")
lines.append("];")
lines.append("")
open(app_out, 'w', encoding='utf-8').write('\n'.join(lines))
print(len(data), 'diseases')
