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


@dataclass
class SkillFolder:
    """A skill folder containing SKILL.md and supporting assets."""
    path: str
    name: str
    skill: SkillFile
    assets: dict[str, str] = field(default_factory=dict)  # relative_path -> content

    def asset_summary(self) -> str:
        """Return a formatted summary of all assets for use as LLM context."""
        if not self.assets:
            return ""
        parts = ["**Skill Assets:**"]
        for rel_path, content in sorted(self.assets.items()):
            parts.append(f"\n--- {rel_path} ---\n{content}")
        return "\n".join(parts)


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

    @staticmethod
    def load_folder(folder_path: str) -> SkillFolder:
        """Load a skill folder: SKILL.md + all supporting files."""
        folder = Path(folder_path)
        skill_md = folder / "SKILL.md"

        if not skill_md.exists():
            raise FileNotFoundError(f"No SKILL.md found in {folder_path}")

        skill = SkillLoader.load(str(skill_md))
        skill.name = skill.name if skill.frontmatter.get("name") else folder.name

        # Load all other files as assets (skip hidden files, __pycache__, etc.)
        assets: dict[str, str] = {}
        skip_prefixes = (".", "__")
        skip_extensions = {".pyc", ".pyo", ".exe", ".dll", ".so", ".db", ".sqlite"}

        for file_path in sorted(folder.rglob("*")):
            if not file_path.is_file():
                continue
            if file_path.name == "SKILL.md":
                continue
            # Skip hidden dirs and files
            rel = file_path.relative_to(folder)
            if any(part.startswith(skip_prefixes) for part in rel.parts):
                continue
            if file_path.suffix in skip_extensions:
                continue
            try:
                content = file_path.read_text(encoding="utf-8")
                assets[str(rel)] = content
            except (UnicodeDecodeError, PermissionError):
                assets[str(rel)] = f"[binary file, {file_path.stat().st_size} bytes]"

        return SkillFolder(
            path=str(folder),
            name=skill.name,
            skill=skill,
            assets=assets,
        )

    @staticmethod
    def list_skill_folders(base_path: str) -> list[dict]:
        """List all valid skill folders (containing SKILL.md) under base_path."""
        base = Path(base_path)
        if not base.exists():
            return []
        folders = []
        for item in sorted(base.iterdir()):
            if item.is_dir() and (item / "SKILL.md").exists():
                asset_count = sum(1 for f in item.rglob("*") if f.is_file() and f.name != "SKILL.md")
                folders.append({
                    "name": item.name,
                    "path": str(item),
                    "asset_count": asset_count,
                })
        return folders
