from pathlib import Path
from git import Repo


class SkillStore:
    def __init__(self, path: str):
        self.path = path
        self.repo: Repo | None = None

    def initialize(self):
        path = Path(self.path)
        if not (path / ".git").exists():
            self.repo = Repo.init(self.path)
        else:
            self.repo = Repo(self.path)

    def save_skill(self, name: str, content: str):
        file_path = Path(self.path) / name
        file_path.write_text(content, encoding="utf-8")

    def get_skill(self, name: str) -> str:
        file_path = Path(self.path) / name
        return file_path.read_text(encoding="utf-8")

    def commit(self, message: str):
        self.repo.git.add(A=True)
        self.repo.index.commit(message)

    def get_log(self, name: str) -> list[dict]:
        commits = list(self.repo.iter_commits(paths=name))
        return [
            {"hash": c.hexsha[:8], "message": c.message.strip(), "date": c.committed_datetime.isoformat()}
            for c in commits
        ]

    def diff(self, name: str, ref_a: str, ref_b: str) -> str:
        return self.repo.git.diff(ref_a, ref_b, "--", name)

    def tag_best(self, experiment_id: str, iteration: int):
        tag_name = f"best-{experiment_id}-iter-{iteration}"
        for tag in self.repo.tags:
            if tag.name.startswith(f"best-{experiment_id}"):
                self.repo.delete_tag(tag)
        self.repo.create_tag(tag_name)

    def rollback(self, name: str, commit_hash: str):
        content = self.repo.git.show(f"{commit_hash}:{name}")
        self.save_skill(name, content)

    def get_current_diff(self, name: str) -> str:
        return self.repo.git.diff("--", name)
