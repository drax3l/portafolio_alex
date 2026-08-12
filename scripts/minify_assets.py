from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    """Placeholder para minificar CSS/JS antes de deploy."""
    static_dir = ROOT / "static"
    if static_dir.exists():
        print(f"Assets scanned in: {static_dir}")
    else:
        print("Static folder not found")


if __name__ == "__main__":
    main()
