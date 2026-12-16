import os
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_ZIP = os.path.join(ROOT, "PURLA-SOURCE.zip")

EXCLUDE_DIRS = {
    "node_modules",
    "dist",
    ".git",
    ".expo",
    "data",
    "__pycache__",
}
EXCLUDE_FILES = {
    "PURLA-SOURCE.zip",
    ".env",
    ".env.local",
}


def build_zip():
    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS and not d.startswith(".aistudio")]
            rel_dir = os.path.relpath(dirpath, ROOT)
            if rel_dir.startswith(".."):
                continue
            for fname in filenames:
                if fname in EXCLUDE_FILES or fname.endswith(".db") or fname.endswith(".db-wal") or fname.endswith(".db-shm"):
                    continue
                full_path = os.path.join(dirpath, fname)
                arcname = fname if rel_dir == "." else os.path.join(rel_dir, fname)
                zf.write(full_path, arcname)
    size_kb = os.path.getsize(OUT_ZIP) / 1024.0
    print(f"Created {OUT_ZIP} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    build_zip()
