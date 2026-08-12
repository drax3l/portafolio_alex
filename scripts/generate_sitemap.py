from pathlib import Path
from xml.etree import ElementTree as ET


ROOT = Path(__file__).resolve().parent.parent


def generate_sitemap(urls, output_path=ROOT / 'dist' / 'sitemap.xml') -> None:
    urlset = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')

    for url in urls:
        url_element = ET.SubElement(urlset, 'url')
        loc = ET.SubElement(url_element, 'loc')
        loc.text = url

    output_path.parent.mkdir(parents=True, exist_ok=True)
    ET.ElementTree(urlset).write(output_path, encoding='utf-8', xml_declaration=True)
    print(f'Sitemap generated at: {output_path}')


if __name__ == '__main__':
    generate_sitemap([
        'https://alexportfolio.dev/',
        'https://alexportfolio.dev/proyectos',
        'https://alexportfolio.dev/investigaciones',
        'https://alexportfolio.dev/contacto',
    ])
