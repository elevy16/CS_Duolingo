#!/usr/bin/env python3
"""Extract the public curriculum (content only) from a CS Duolingo state export.

Usage: python3 scripts/extract-curriculum.py <path-to-state-export.json>

The source export also contains one learner's personal progress (streak, XP,
error log, review dates). None of that is copied: this script whitelists
content fields only, so the generated src/data/curriculum.json starts every
new learner fresh. A few examples written for the original learner are
rewritten generically below.
"""
import json
import re
import pathlib
import sys

# Examples originally written for one specific learner, made generic for
# anyone using the public app. Patterns are regexes so no personal details
# are baked into this script. Order matters; longer phrases first.
GENERIC_REWRITES = [
    (r"after your psychology final on January \d+",
     "for the final stretch of MFT prep"),
    (r"MFT-only, for after your psychology final on January \d+\.",
     "MFT-only topics that round out the ETS outline."),
    (r"whether \w+ already signed up", "whether a student already signed up"),
    (r"store her time as the value for the key \w+, then ask for \w+",
     "store the time as the value under that student's name, then ask for the name"),
    (r"finding \w+ could mean", "finding that student could mean"),
    (r"one student object holds \w+'s actual name",
     "one student object holds a real student's actual name"),
    (r"the set of your piano students", "the set of a piano teacher's students"),
    (r"your piano students' information", "a piano teacher's student information"),
]


def clean(text):
    if not isinstance(text, str):
        return text
    for old, new in GENERIC_REWRITES:
        text = re.sub(old, new, text)
    return text


def main() -> None:
    src = pathlib.Path(sys.argv[1])
    data = json.loads(src.read_text())["data"]

    units = [
        {
            "id": u["id"],
            "level": u["level"],
            "title": clean(u["title"]),
            "tagline": clean(u["tagline"]),
            "color": u["color"],
            "dark": u["dark"],
            "checkpointTopicIds": u["checkpointTopicIds"],
        }
        for u in data["units"]
    ]

    topics = []
    for t in data["topics"]:
        topics.append(
            {
                "id": t["id"],
                "unit": t["unit"],
                "title": clean(t["title"]),
                "short": clean(t["short"]),
                "mftCategory": t["mftCategory"],
                "definition": clean(t["definition"]),
                "story": clean(t["story"]),
                "example": clean(t["example"]),
                "why": clean(t["why"]),
                "keyPoints": [clean(k) for k in t["keyPoints"]],
                "teachBackPrompt": clean(t["teachBackPrompt"]),
                "interviewQuestion": clean(t["interviewQuestion"]),
                "reviewQuestion": clean(t["reviewQuestion"]),
                "cards": [
                    {"front": clean(c["front"]), "back": clean(c["back"])}
                    for c in t["cards"]
                ],
                "questions": [
                    {
                        "q": clean(q["q"]),
                        "choices": [clean(c) for c in q["choices"]],
                        "answer": q["answer"],
                        "explanation": clean(q["explanation"]),
                    }
                    for q in t["questions"]
                ],
                "spot": {
                    "options": [clean(o) for o in t["spot"]["options"]],
                    "correctIndex": t["spot"]["correctIndex"],
                    "explanation": clean(t["spot"]["explanation"]),
                },
                "chunks": [
                    {
                        "id": c["id"],
                        "kind": c["kind"],
                        "title": clean(c["title"]),
                        "body": clean(c["body"]),
                    }
                    for c in t["chunks"]
                ],
            }
        )

    out = pathlib.Path(__file__).resolve().parent.parent / "src/data/curriculum.json"
    out.write_text(json.dumps({"units": units, "topics": topics}, indent=1) + "\n")
    chunks = sum(len(t["chunks"]) for t in topics)
    questions = sum(len(t["questions"]) for t in topics)
    cards = sum(len(t["cards"]) for t in topics)
    print(f"wrote {out}: {len(units)} units, {len(topics)} topics, "
          f"{chunks} chunks, {questions} practice questions, {cards} flashcards")


if __name__ == "__main__":
    main()
