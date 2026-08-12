from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    """Genera la estructura base para un sitio estático del portfolio."""
    dist_dir = ROOT / "dist"
    dist_dir.mkdir(exist_ok=True)

    print(f"Portfolio build scaffold ready in: {dist_dir}")


if __name__ == "__main__":
    main()
