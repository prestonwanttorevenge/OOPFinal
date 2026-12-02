#!/usr/bin/env python3
"""Extract chapter images and raw notes from Giải OOP (tổng hợp).docx into .staging/."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}

CHAPTER_RE = re.compile(r"^C([1-6])$")


def extract_paragraph_text(el: ET.Element) -> str:
    parts: list[str] = []
    for node in el.iter():
        tag = node.tag.split("}")[-1]
        if tag == "t" and node.text:
            parts.append(node.text)
        elif tag in ("br", "cr"):
            parts.append("\n")
        elif tag == "tab":
            parts.append("\t")
    return "".join(parts).strip()


def extract_blips(el: ET.Element) -> list[str]:
    embed_attr = f"{{{NS['r']}}}embed"
    rids: list[str] = []
    for blip in el.findall(".//a:blip", NS):
        rid = blip.attrib.get(embed_attr)
        if rid:
            rids.append(rid)
    return rids


def extract_chapter(
    docx_path: Path, staging_root: Path, target_chapters: set[str]
) -> dict[str, dict]:
    results: dict[str, dict] = {}

    with zipfile.ZipFile(docx_path) as zf:
        rels_root = ET.fromstring(zf.read("word/_rels/document.xml.rels"))
        rel_map = {
            el.attrib["Id"]: el.attrib["Target"]
            for el in rels_root.findall("rel:Relationship", NS)
        }
        doc_root = ET.fromstring(zf.read("word/document.xml"))
        body = doc_root.find("w:body", NS)
        if body is None:
            raise RuntimeError("Invalid docx: missing w:body")

        current_chapter: str | None = None
        chapters_items: dict[str, list[dict]] = {}
        current_item: dict | None = None

        for p_idx, el in enumerate(body):
            blips = extract_blips(el)
            text = extract_paragraph_text(el)

            if not blips:
                m = CHAPTER_RE.match(text)
                if m:
                    current_chapter = f"C{m.group(1)}"
                    chapters_items.setdefault(current_chapter, [])
                    current_item = None
                    continue
                if current_chapter and current_item is not None and text:
                    current_item["trailingNotes"].append(text)
                continue

            if current_chapter is None:
                continue

            current_item = {
                "chapter": current_chapter,
                "paragraphIndex": p_idx,
                "sameParaText": text,
                "trailingNotes": [],
                "rids": blips,
            }
            chapters_items.setdefault(current_chapter, []).append(current_item)

        for ch, raw_items in chapters_items.items():
            if ch not in target_chapters:
                continue

            ch_lower = ch.lower()
            ch_dir = staging_root / ch_lower
            img_dir = ch_dir / "images"
            img_dir.mkdir(parents=True, exist_ok=True)

            seen_hashes: dict[str, str] = {}
            duplicates: list[dict] = []
            manifest_items: list[dict] = []

            for raw in raw_items:
                hasher = hashlib.md5()
                img_blobs: list[tuple[str, bytes]] = []
                for rid in raw["rids"]:
                    rel_target = rel_map.get(rid)
                    if not rel_target:
                        continue
                    zip_member = (
                        rel_target
                        if rel_target.startswith("word/")
                        else f"word/{rel_target.lstrip('/')}"
                    )
                    blob = zf.read(zip_member)
                    hasher.update(blob)
                    ext = Path(zip_member).suffix.lower() or ".png"
                    img_blobs.append((ext, blob))

                if not img_blobs:
                    continue

                digest = hasher.hexdigest()
                source_id = f"{ch_lower}-p{raw['paragraphIndex']:03d}"

                if digest in seen_hashes:
                    duplicates.append(
                        {
                            "skippedSourceId": source_id,
                            "duplicateOf": seen_hashes[digest],
                            "md5": digest,
                        }
                    )
                    continue

                seen_hashes[digest] = source_id
                saved_paths: list[str] = []
                for img_i, (ext, blob) in enumerate(img_blobs, start=1):
                    fname = f"{source_id}_{img_i}{ext}"
                    out_file = img_dir / fname
                    out_file.write_bytes(blob)
                    saved_paths.append(str(out_file.resolve()))

                notes: list[str] = []
                if raw["sameParaText"]:
                    notes.append(raw["sameParaText"])
                notes.extend(raw["trailingNotes"])
                raw_note = "\n".join(notes).strip()

                manifest_items.append(
                    {
                        "sourceId": source_id,
                        "chapter": ch,
                        "sourceOrder": len(manifest_items) + 1,
                        "paragraphIndex": raw["paragraphIndex"],
                        "rawNote": raw_note,
                        "images": saved_paths,
                        "md5": digest,
                    }
                )

            manifest = {
                "chapter": ch,
                "totalRawItems": len(raw_items),
                "uniqueItems": len(manifest_items),
                "duplicatesSkipped": len(duplicates),
                "duplicates": duplicates,
                "items": manifest_items,
            }
            manifest_path = ch_dir / "manifest.json"
            manifest_path.write_text(
                json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            results[ch] = manifest
            print(
                f"[{ch}] Extracted {len(manifest_items)} unique items "
                f"({len(duplicates)} exact duplicates skipped) -> {manifest_path}"
            )

    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract OOP docx questions.")
    parser.add_argument(
        "--chapter",
        default="C1",
        help="Chapter to extract: C1..C6 or ALL (default: C1)",
    )
    parser.add_argument(
        "--docx",
        default=str(Path(__file__).resolve().parent.parent / "Giải OOP (tổng hợp).docx"),
        help="Path to source .docx file",
    )
    parser.add_argument(
        "--staging",
        default=str(Path(__file__).resolve().parent.parent / ".staging"),
        help="Staging output directory",
    )
    args = parser.parse_args()

    ch_arg = args.chapter.upper()
    targets = (
        {f"C{i}" for i in range(1, 7)} if ch_arg == "ALL" else {ch_arg}
    )
    extract_chapter(Path(args.docx), Path(args.staging), targets)


if __name__ == "__main__":
    main()
