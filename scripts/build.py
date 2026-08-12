#!/usr/bin/env python3
import json
import re
import shutil
import sys
import hashlib
from pathlib import Path
from datetime import datetime
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
TEMPLATES_DIR = ROOT / "templates"
STATIC_DIR = ROOT / "static"
DIST_DIR = ROOT / "dist"

def load_json(filepath: Path) -> dict:
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)

def load_all_data() -> dict[str, Any]:
    data: dict[str, Any] = {}
    for json_file in DATA_DIR.glob("*.json"):
        data[json_file.stem] = load_json(json_file)

    config_path = ROOT / "config.json"
    if config_path.exists():
        data["config"] = load_json(config_path)
    else:
        # Fallback config if it doesn't exist
        data["config"] = {
            "title": "Portafolio Alex",
            "description": "Portfolio personal con enfoque en ingeniería y desarrollo backend/móvil.",
            "base_url": "https://alexportfolio.dev"
        }

    proyectos_dir = DATA_DIR / "proyectos"
    data["proyectos"] = []
    if proyectos_dir.is_dir():
        for pf in sorted(proyectos_dir.glob("*.json")):
            data["proyectos"].append(load_json(pf))
            
    # Sort projects by "orden" if it exists
    data["proyectos"].sort(key=lambda x: x.get("orden", 99))

    investigaciones_dir = DATA_DIR / "investigaciones"
    data["investigaciones"] = []
    if investigaciones_dir.is_dir():
        for inv in sorted(investigaciones_dir.glob("*.json")):
            data["investigaciones"].append(load_json(inv))

    # Calculate a simple content hash for cache busting
    timestamp_hash = hashlib.md5(str(datetime.now().timestamp()).encode()).hexdigest()[:5]

    data["build_meta"] = {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "timestamp_hash": timestamp_hash,
        "version": "2.0.0",
        "generator": "build.py (SSG Custom Engine)",
    }
    return data

# Regex engine
RE_INCLUDE = re.compile(r'\{%\s*include\s+"([^"]+)"\s*%\}')
RE_VARIABLE = re.compile(r'\{\{\s*([\w.]+)\s*\}\}')
RE_FOR = re.compile(
    r'\{%\s*for\s+(\w+)\s+in\s+([\w.]+)\s*%\}(.*?)\{%\s*endfor\s*%\}',
    re.DOTALL,
)
RE_IF = re.compile(
    r'\{%\s*if\s+([\w.]+)\s*%\}(.*?)\{%\s*endif\s*%\}',
    re.DOTALL,
)
RE_IF_EQ = re.compile(
    r'\{%\s*if\s+([\w.]+)\s*==\s*"([^"]+)"\s*%\}(.*?)\{%\s*endif\s*%\}',
    re.DOTALL,
)

def resolve_variable(key: str, context: dict[str, Any]) -> Any:
    parts = key.split(".")
    value: Any = context
    for part in parts:
        if isinstance(value, dict) and part in value:
            value = value[part]
        elif isinstance(value, list):
            try:
                value = value[int(part)]
            except (ValueError, IndexError):
                return ""
        else:
            return ""
    return value

def process_includes(template: str, base_dir: Path) -> str:
    def replacer(match: re.Match) -> str:
        include_path = base_dir / match.group(1)
        if include_path.exists():
            content = include_path.read_text(encoding="utf-8")
            return process_includes(content, base_dir)
        print(f"  ⚠ Include no encontrado: {include_path}")
        return f"<!-- include not found: {match.group(1)} -->"
    return RE_INCLUDE.sub(replacer, template)

def process_for_loops(template: str, context: dict[str, Any]) -> str:
    start_tag = "{% for "
    end_tag = "{% endfor %}"
    
    while True:
        start_idx = template.find(start_tag)
        if start_idx == -1:
            break
            
        depth = 1
        search_idx = start_idx + len(start_tag)
        match_end_idx = -1
        
        while search_idx < len(template):
            next_start = template.find(start_tag, search_idx)
            next_end = template.find(end_tag, search_idx)
            
            if next_end == -1:
                break
                
            if next_start != -1 and next_start < next_end:
                depth += 1
                search_idx = next_start + len(start_tag)
            else:
                depth -= 1
                search_idx = next_end + len(end_tag)
                if depth == 0:
                    match_end_idx = next_end
                    break
                    
        if match_end_idx == -1:
            break
            
        loop_header_end = template.find("%}", start_idx)
        if loop_header_end == -1 or loop_header_end > match_end_idx:
            break
            
        header = template[start_idx + len(start_tag):loop_header_end].strip()
        body = template[loop_header_end + 2:match_end_idx]
        
        parts = header.split(" in ")
        if len(parts) != 2:
            break
            
        var_name = parts[0].strip()
        collection_key = parts[1].strip()
        
        collection = resolve_variable(collection_key, context)
        
        result_parts = []
        if isinstance(collection, list):
            for item in collection:
                local_ctx = {**context, var_name: item}
                rendered = process_for_loops(body, local_ctx)
                rendered = process_conditionals(rendered, local_ctx)
                rendered = process_variables(rendered, local_ctx)
                result_parts.append(rendered)
                
        replacement = "".join(result_parts)
        template = template[:start_idx] + replacement + template[match_end_idx + len(end_tag):]
        
    return template

def process_conditionals(template: str, context: dict[str, Any]) -> str:
    # First pass: == condition
    def replacer_eq(match: re.Match) -> str:
        var_key = match.group(1)
        target_val = match.group(2)
        body = match.group(3)
        value = resolve_variable(var_key, context)
        if str(value) == target_val:
            return body
        return ""
    template = RE_IF_EQ.sub(replacer_eq, template)

    # Second pass: truthy condition
    def replacer(match: re.Match) -> str:
        var_key = match.group(1)
        body = match.group(2)
        value = resolve_variable(var_key, context)
        if value and value not in ("", "False", "false", "0", "None", []):
            return body
        return ""
    return RE_IF.sub(replacer, template)

def process_variables(template: str, context: dict[str, Any]) -> str:
    def replacer(match: re.Match) -> str:
        val = resolve_variable(match.group(1), context)
        if isinstance(val, list):
            return ", ".join(str(v) for v in val)
        return str(val)
    return RE_VARIABLE.sub(replacer, template)

def render_template(template_str: str, context: dict[str, Any]) -> str:
    result = process_includes(template_str, TEMPLATES_DIR)
    result = process_for_loops(result, context)
    result = process_conditionals(result, context)
    result = process_variables(result, context)
    return result

def minify_css(content: str) -> str:
    # Remover comentarios
    content = re.sub(r'/\*[\s\S]*?\*/', '', content)
    # Remover múltiples espacios
    content = re.sub(r'\s+', ' ', content)
    # Remover espacios alrededor de tokens
    content = re.sub(r'\s*([{}:;,>+~])\s*', r'\1', content)
    return content.strip()

def copy_static_assets():
    dest = DIST_DIR / "static"
    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(STATIC_DIR, dest)
    
    # Minify CSS in the dist folder
    css_minified = 0
    for css_file in dest.rglob("*.css"):
        original_content = css_file.read_text(encoding="utf-8")
        minified = minify_css(original_content)
        css_file.write_text(minified, encoding="utf-8")
        css_minified += 1
        
    print(f"  ✓ Assets copiados: {STATIC_DIR} → {dest}")
    print(f"  ✓ CSS minificados: {css_minified} archivos")

def copy_public_assets():
    """Copiar root level public files (favicon, robots.txt, etc.) a dist/"""
    public_dir = STATIC_DIR / "public"
    if public_dir.exists():
        for item in public_dir.iterdir():
            if item.is_file():
                shutil.copy2(item, DIST_DIR / item.name)
        print(f"  ✓ Public root assets copiados a dist/")

def main() -> None:
    # Ensure stdout handles emojis correctly on Windows
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    
    print("═" * 60)
    print("  🔨 Build SSG v2.0 — Portafolio Alex")
    print("═" * 60)
    print()

    data = load_all_data()
    perfil = data.get("perfil", {}).get("persona", {})
    print(f"  📦 Datos cargados: {perfil.get('nombre', 'N/A')}")
    print(f"     → Proyectos: {len(data.get('proyectos', []))} encontrados")
    print()

    DIST_DIR.mkdir(exist_ok=True)

    print("  🧩 Ensamblando index.html mediante motor SSG propio...")
    base_template = (TEMPLATES_DIR / "base.html").read_text(encoding="utf-8")
    
    html = render_template(base_template, data)
    
    output_path = DIST_DIR / "index.html"
    output_path.write_text(html, encoding="utf-8")
    print(f"     → {output_path} ({len(html):,} bytes)")
    print()

    print("  📁 Procesando estáticos...")
    copy_static_assets()
    copy_public_assets()
    print()

    print("═" * 60)
    print(f"  ✅ Build completado: {data['build_meta']['timestamp']}")
    print("═" * 60)

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"\n  ❌ Error en el build: {e}", file=sys.stderr)
        raise SystemExit(1) from e
