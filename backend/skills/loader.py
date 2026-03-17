from dataclasses import dataclass, field
from pathlib import Path

import yaml


@dataclass
class SkillFile:
    path: str
    name: str
    description: str = ""
    frontmatter: dict = field(default_factory=dict)
    body: str = ""

    def to_string(self) -> str:
        if self.frontmatter:
            fm = yaml.dump(self.frontmatter, default_flow_style=False).strip()
            return f"---\n{fm}\n---\n\n{self.body}\n"
        return self.body


class SkillLoader:
    @staticmethod
    def load(path: str) -> SkillFile:
        text = Path(path).read_text(encoding="utf-8")
        frontmatter = {}
        body = text

        if text.startswith("---"):
            parts = text.split("---", 2)
            if len(parts) >= 3:
                frontmatter = yaml.safe_load(parts[1]) or {}
                body = parts[2].strip()

        name = frontmatter.get("name", Path(path).stem)
        description = frontmatter.get("description", "")

        return SkillFile(
            path=path,
            name=name,
            description=description,
            frontmatter=frontmatter,
            body=body,
        )

    @staticmethod
    def save(skill: SkillFile, path: str):
        Path(path).write_text(skill.to_string(), encoding="utf-8")
