#!/usr/bin/env python3
"""Generate the articulated 3D pixel-art book rig for nulis-web (Phase 1 rough asset).

Exports slice strips, normals, rig.json, and packed atlas_*.png sheets to public/book/.
All coordinates share one rig space (W=56, L=40, H=14) so closed layers stack cleanly
with zero overlap and open flat symmetrically around the spine pivot (X_OFF + 0.5, 19.5, 6.5).
"""
from __future__ import annotations

import sys
from pathlib import Path

SKILL_SCRIPTS = Path(r"C:\Users\Afrel\.agents\skills\sprite-stacking\scripts")
if str(SKILL_SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SKILL_SCRIPTS))

from articulate import (  # noqa: E402
    VoxelVolume,
    export_part,
    pack_rig_atlas,
    validate_rig,
    write_rig_manifest,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "public" / "book"

# Rig-space canvas: closed book sits at x=[X_OFF..X_OFF+27], opening flat to x=[1..55].
X_OFF = 28
W, L, H = 56, 40, 14

# Pure monochrome warm editorial palette aligned with nulis-web paper/ink theme.
# Paper values stay under 224 so cel highlight (x1.14) renders warm #FAF8F4 instead of clipping white.
CLOTH_DARK = (46, 45, 42)       # #2E2D2A charcoal cloth cover
CLOTH_EDGE = (69, 67, 62)       # #45433E cover bevel / trim
CLOTH_IN = (34, 33, 31)         # #22211F spine hinge crease
SPINE_BAND = (158, 154, 146)    # #9E9A92 stone silver spine bands & accent
PAPER_TOP = (221, 219, 213)     # #DDDBD5 -> lit ~#FAF8F4 warm page surface
PAPER_RULE = (192, 189, 182)    # #C0BDB6 subtle printed rule/margin
PAPER_EDGE_A = (212, 209, 202)  # #D4D1CA page stack light layer
PAPER_EDGE_B = (188, 185, 178)  # #BCB9B2 page stack dark layer
INK = (20, 20, 19)              # #141413 cover title bars
RIBBON = (42, 41, 39)           # #2A2927 dark ink bookmark tail


def _paint_page_edges(vol: VoxelVolume, x0: int, x1: int, y0: int, y1: int, z0: int, z1: int) -> None:
    """Layer horizontal cream striations on exposed page-block edges."""
    for z in range(z0, z1 + 1):
        col = PAPER_EDGE_A if (z % 2 == 0) else PAPER_EDGE_B
        vol.box(x1, x1, y0, y1, z, z, col)
        vol.box(x0, x1, y0, y0, z, z, col)
        vol.box(x0, x1, y1, y1, z, z, col)


def _paint_page_rules(vol: VoxelVolume, x0: int, x1: int, y0: int, y1: int, z: int) -> None:
    """Paint light editorial margin lines on an upward-facing page surface."""
    for y in range(y0 + 5, y1 - 4, 4):
        vol.box(x0 + 3, x1 - 4, y, y, z, z, PAPER_RULE)
    # Two wider gaps read as paragraph breaks without cluttering the rough surface.
    vol.box(x0 + 3, x1 - 9, y0 + 13, y0 + 13, z, z, PAPER_RULE)


def _new_vol() -> VoxelVolume:
    return VoxelVolume(W, L, H)


def build_rig() -> Path:
    parts_meta: list[dict] = []
    # Shared spine hinge axis in rig space; rotating by -180 deg around Y maps:
    #   x' = 2 * px - x = (2 * X_OFF + 1) - x,  z' = 2 * pz - z = 13 - z
    piv_hinge = (X_OFF + 0.5, 19.5, 6.5)

    # 1. back_cover (root, rests flush on ground Z=0)
    back = _new_vol()
    back.box(X_OFF + 2, X_OFF + 27, 0, L - 1, 0, 1, CLOTH_DARK)
    back.box(X_OFF + 2, X_OFF + 27, 0, 0, 1, 1, CLOTH_EDGE)
    back.box(X_OFF + 2, X_OFF + 27, L - 1, L - 1, 1, 1, CLOTH_EDGE)
    back.box(X_OFF + 27, X_OFF + 27, 0, L - 1, 1, 1, CLOTH_EDGE)
    parts_meta.append(
        export_part(
            back,
            OUT_DIR,
            "back_cover",
            pivot=(X_OFF + 14.5, 19.5, 0.0),
            export_emissive=False,
            export_materials=False,
        )
    )

    # 2. spine (lower half, fixed to back_cover)
    spine = _new_vol()
    spine.box(X_OFF, X_OFF + 1, 0, L - 1, 0, 6, CLOTH_DARK)
    spine.box(X_OFF, X_OFF, 0, L - 1, 1, 6, CLOTH_EDGE)
    for by in (7, 19, 31):
        spine.box(X_OFF, X_OFF, by, by + 1, 1, 6, SPINE_BAND)
    parts_meta.append(
        export_part(
            spine,
            OUT_DIR,
            "spine",
            parent="back_cover",
            pivot=(X_OFF + 1.5, 19.5, 1.0),
            export_emissive=False,
            export_materials=False,
        )
    )

    # 3. page_block_right (rests on back_cover, z=2..5)
    pbr = _new_vol()
    pbr.box(X_OFF + 2, X_OFF + 25, 2, L - 3, 2, 5, PAPER_TOP)
    _paint_page_edges(pbr, X_OFF + 2, X_OFF + 25, 2, L - 3, 2, 5)
    pbr.box(X_OFF + 2, X_OFF + 2, 2, L - 3, 5, 5, PAPER_EDGE_B)  # subtle gutter shade
    _paint_page_rules(pbr, X_OFF + 2, X_OFF + 25, 2, L - 3, 5)
    # Charcoal bookmark ribbon tail peeking out the bottom (+y) overhang.
    pbr.box(X_OFF + 12, X_OFF + 13, L - 2, L - 1, 2, 3, RIBBON)
    parts_meta.append(
        export_part(
            pbr,
            OUT_DIR,
            "page_block_right",
            parent="back_cover",
            pivot=(X_OFF + 2.0, 19.5, 2.0),
            export_emissive=False,
            export_materials=False,
        )
    )

    # 4. front_cover (upper spine wrap + top board, hinged at spine)
    #    -178 deg swings it cleanly to the left flat on ground Z=0..1.
    front = _new_vol()
    front.box(X_OFF, X_OFF + 1, 0, L - 1, 7, 13, CLOTH_DARK)
    front.box(X_OFF, X_OFF, 0, L - 1, 7, 12, CLOTH_EDGE)
    for by in (7, 19, 31):
        front.box(X_OFF, X_OFF, by, by + 1, 7, 12, SPINE_BAND)
    front.box(X_OFF + 2, X_OFF + 27, 0, L - 1, 12, 13, CLOTH_DARK)
    # Subtle cover rim and cream title plate with two ink strokes.
    front.box(X_OFF + 3, X_OFF + 26, 1, 1, 13, 13, CLOTH_EDGE)
    front.box(X_OFF + 3, X_OFF + 26, L - 2, L - 2, 13, 13, CLOTH_EDGE)
    front.box(X_OFF + 3, X_OFF + 3, 1, L - 2, 13, 13, CLOTH_IN)
    front.box(X_OFF + 26, X_OFF + 26, 1, L - 2, 13, 13, CLOTH_EDGE)
    front.box(X_OFF + 7, X_OFF + 22, 9, 20, 13, 13, PAPER_TOP)
    front.box(X_OFF + 9, X_OFF + 20, 12, 13, 13, 13, INK)
    front.box(X_OFF + 9, X_OFF + 17, 16, 17, 13, 13, INK)
    front.box(X_OFF + 11, X_OFF + 18, 30, 31, 13, 13, SPINE_BAND)
    parts_meta.append(
        export_part(
            front,
            OUT_DIR,
            "front_cover",
            parent="spine",
            axis="y",
            pivot=piv_hinge,
            limits=(-178.0, 0.0),
            export_emissive=False,
            export_materials=False,
        )
    )

    # 5. page_block_left (rides rigidly with front_cover so it lands at z=2..5 on the left)
    #    z=8 becomes the upward-facing surface after -180 deg rotation.
    pbl = _new_vol()
    pbl.box(X_OFF + 2, X_OFF + 25, 2, L - 3, 8, 11, PAPER_TOP)
    _paint_page_edges(pbl, X_OFF + 2, X_OFF + 25, 2, L - 3, 8, 11)
    pbl.box(X_OFF + 2, X_OFF + 2, 2, L - 3, 8, 8, PAPER_EDGE_B)  # subtle gutter shade
    _paint_page_rules(pbl, X_OFF + 2, X_OFF + 25, 2, L - 3, 8)
    parts_meta.append(
        export_part(
            pbl,
            OUT_DIR,
            "page_block_left",
            parent="front_cover",
            pivot=(X_OFF + 2.0, 19.5, 11.5),
            export_emissive=False,
            export_materials=False,
        )
    )

    # 6. turning_leaf (2-vox-thick flipping sheet resting at z=6..7 between both page blocks)
    leaf = _new_vol()
    leaf.box(X_OFF + 2, X_OFF + 25, 2, L - 3, 6, 7, PAPER_TOP)
    _paint_page_edges(leaf, X_OFF + 2, X_OFF + 25, 2, L - 3, 6, 7)
    leaf.box(X_OFF + 2, X_OFF + 2, 2, L - 3, 6, 7, PAPER_EDGE_B)
    _paint_page_rules(leaf, X_OFF + 2, X_OFF + 25, 2, L - 3, 7)
    _paint_page_rules(leaf, X_OFF + 2, X_OFF + 25, 2, L - 3, 6)
    parts_meta.append(
        export_part(
            leaf,
            OUT_DIR,
            "turning_leaf",
            parent="spine",
            axis="y",
            pivot=piv_hinge,
            limits=(-176.0, 0.0),
            export_emissive=False,
            export_materials=False,
        )
    )

    rig_path = write_rig_manifest(OUT_DIR, parts_meta, (W, L, H))
    pack_rig_atlas(rig_path)

    issues = validate_rig(rig_path)
    errors = [it for it in issues if it["level"] == "error"]
    for it in issues:
        print(f"{it['level']}: [{it['part']}] ({it['code']}) {it['message']}")
    if errors:
        raise SystemExit(1)

    print(f"Exported book rig ({len(parts_meta)} parts, bounds={W}x{L}x{H}) -> {rig_path}")
    return rig_path


if __name__ == "__main__":
    build_rig()
