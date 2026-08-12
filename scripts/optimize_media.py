from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


def optimize_media() -> None:
    """Optimización base de archivos multimedia del proyecto."""
    media_dirs = [
        ROOT / 'static' / 'media' / 'img',
        ROOT / 'static' / 'docs',
    ]

    for directory in media_dirs:
        if directory.exists():
            print(f'Checking media directory: {directory}')

    print('Optimization step completed. Add image/PDF compression logic here when needed.')


if __name__ == '__main__':
    optimize_media()
