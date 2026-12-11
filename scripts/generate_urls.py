#!/usr/bin/env python3
"""Gera urls/index.csv com a URL pública de cada arquivo de mídia do repositório.

Uso local (opcional):  python scripts/generate_urls.py --repo usuario/viquitor-midia
Na automação do GitHub, o repositório e a branch são lidos do ambiente.
"""
import argparse
import csv
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import quote

# Extensões tratadas como mídia e incluídas no índice.
MEDIA_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4"}

# Pastas do repositório que nunca entram no índice.
IGNORED_FOLDERS = {".git", ".github", ".claude", "scripts", "urls", "shopee", "entrada"}

# Limite de tamanho de imagem aceito pela Shopee (2 MB).
SHOPEE_MAX_BYTES = 2 * 1024 * 1024

# Nome seguro para URL: letras, números, ponto, hífen e sublinhado.
SAFE_FILE_NAME = re.compile(r"^[A-Za-z0-9._-]+$")

REPOSITORY_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_FILE = REPOSITORY_ROOT / "urls" / "index.csv"


def run_git(*arguments):
    """Executa um comando git na raiz do repositório e devolve a saída, ou '' se falhar."""
    try:
        result = subprocess.run(
            ["git", *arguments], cwd=REPOSITORY_ROOT,
            capture_output=True, text=True, check=True)
        return result.stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return ""


def resolve_repository(cli_value):
    """Descobre 'usuario/repositorio' pelo argumento, pelo ambiente do GitHub ou pelo remote do git."""
    if cli_value:
        return cli_value
    if os.environ.get("GITHUB_REPOSITORY"):
        return os.environ["GITHUB_REPOSITORY"]
    remote_url = run_git("config", "--get", "remote.origin.url")
    match = re.search(r"github\.com[:/]([^/]+)/([^/]+?)(?:\.git)?$", remote_url)
    if match:
        return f"{match.group(1)}/{match.group(2)}"
    raise SystemExit("Informe o repositório com --repo usuario/repositorio.")


def resolve_branch(cli_value):
    """Descobre a branch pelo argumento, pelo ambiente do GitHub ou pelo git; padrão 'main'."""
    return (cli_value
            or os.environ.get("GITHUB_REF_NAME")
            or run_git("rev-parse", "--abbrev-ref", "HEAD")
            or "main")


def list_media_files():
    """Lista os arquivos de mídia do repositório, ordenados pelo caminho relativo."""
    media_files = []
    for current_folder, folder_names, file_names in os.walk(REPOSITORY_ROOT):
        folder_names[:] = [name for name in folder_names
                           if name not in IGNORED_FOLDERS and not name.startswith(".")]
        for file_name in file_names:
            if Path(file_name).suffix.lower() in MEDIA_EXTENSIONS:
                full_path = Path(current_folder) / file_name
                media_files.append(full_path.relative_to(REPOSITORY_ROOT).as_posix())
    return sorted(media_files)


def build_rows(repository, branch):
    """Monta uma linha do índice por arquivo, com as três formas de URL e os avisos."""
    owner, name = repository.split("/", 1)
    if name.lower() == f"{owner.lower()}.github.io":
        pages_base = f"https://{owner.lower()}.github.io"
    else:
        pages_base = f"https://{owner.lower()}.github.io/{name}"
    raw_base = f"https://raw.githubusercontent.com/{owner}/{name}/{branch}"
    cdn_base = f"https://cdn.jsdelivr.net/gh/{owner}/{name}@{branch}"

    rows = []
    for relative_path in list_media_files():
        encoded_path = quote(relative_path)
        size_bytes = (REPOSITORY_ROOT / relative_path).stat().st_size
        file_name = relative_path.rsplit("/", 1)[-1]
        warnings = []
        if not SAFE_FILE_NAME.match(file_name):
            warnings.append("nome com espaço, acento ou símbolo")
        if size_bytes > SHOPEE_MAX_BYTES:
            warnings.append("maior que 2 MB (limite da Shopee)")
        rows.append({
            "pasta": relative_path.rsplit("/", 1)[0] if "/" in relative_path else "",
            "arquivo": file_name,
            "url_pages": f"{pages_base}/{encoded_path}",
            "url_raw": f"{raw_base}/{encoded_path}",
            "url_cdn": f"{cdn_base}/{encoded_path}",
            "tamanho_kb": round(size_bytes / 1024),
            "avisos": "; ".join(warnings),
        })
    return rows


def write_index(rows):
    """Grava o CSV (separador ';' e BOM, para abrir direto no Excel em português)."""
    OUTPUT_FILE.parent.mkdir(exist_ok=True)
    columns = ["pasta", "arquivo", "url_pages", "url_raw", "url_cdn", "tamanho_kb", "avisos"]
    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8-sig") as output:
        writer = csv.DictWriter(output, fieldnames=columns, delimiter=";", lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def main():
    """Ponto de entrada: lê os argumentos, gera o índice e imprime um resumo."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--repo", help="usuario/repositorio (padrão: detecta sozinho)")
    parser.add_argument("--branch", help="branch publicada (padrão: detecta sozinho)")
    arguments = parser.parse_args()

    rows = build_rows(resolve_repository(arguments.repo), resolve_branch(arguments.branch))
    write_index(rows)

    flagged = [row for row in rows if row["avisos"]]
    print(f"{len(rows)} arquivos indexados em {OUTPUT_FILE.relative_to(REPOSITORY_ROOT)}")
    for row in flagged:
        print(f"AVISO: {row['pasta']}/{row['arquivo']} -> {row['avisos']}")


if __name__ == "__main__":
    main()
