"""
Offline V6/G3 Star House asset cleaning pipeline (read-only on legacy public/art/cabin & shop).
- Cleans legacy WebP sprites (bottom studio shadows + interior enclosed white/light-gray cavities + fringe + alpha bleed).
- Supports --override-map <json> for fresh white-bg 3D clay renders (furniture & windows) and
  full-bleed opaque 2.5:1 (1920x768) 3D clay room backdrops with mathematically aligned y=60% baseboards.
- Outputs cleaned assets into Software/public/art/cabin-v6/ and emits Software/src/data/v6AssetManifest.ts.
"""

from __future__ import annotations

import argparse
import json
import math
import os
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

SOFTWARE_ROOT = Path(__file__).resolve().parent.parent
ART_ROOT = SOFTWARE_ROOT / "public" / "art"
OUT_DIR = ART_ROOT / "cabin-v6"
MANIFEST_TS = SOFTWARE_ROOT / "src" / "data" / "v6AssetManifest.ts"

SKIP_CABIN_PREFIXES = ("room-", "house-elevator", "house-rooftop")

BACKDROP_TARGET_W = 1920
BACKDROP_TARGET_H = 768
BACKDROP_HORIZON_RATIO = 0.60
SPRITE_MAX_DIM = 540

BACKDROP_SPECS: tuple[tuple[str, str, str], ...] = (
    ("bg-1f-living.webp", "floor-1", "奶油糖果客厅与星光花园"),
    ("bg-2f-study.webp", "floor-2", "星空学霸书房与音乐画室"),
    ("bg-3f-sweetcool.webp", "floor-3", "甜酷星月公主大套房"),
    ("bg-4f-observatory.webp", "floor-4", "星穹天文台与烘焙阁"),
)

STANDALONE_SPRITE_FILES: tuple[str, ...] = (
    "win-observatory.webp",
    "win-garden.webp",
)

# V2/V4 studio-lit renders that carry opaque neutral light-gray floor shadows at the bottom.
# Each entry maps filename -> (y_start_ratio, max_chroma, min_lum).
# Solid pets/booths without floor shadow (pet-fox, gacha-booth, fireplace-cozy) are strictly excluded;
# white/cream-paw pets and lilac/cream bases use tight achromatic gray thresholds (chroma <= 10)
# so paws and bases are never nibbled.
STUDIO_SHADOW_ASSETS: dict[str, tuple[float, int, float]] = {
    "bed-devil-lace.webp": (0.70, 22, 174.0),
    "vanity-berry.webp": (0.72, 22, 172.0),
    "table-dessert.webp": (0.68, 24, 170.0),
    "swing-star.webp": (0.925, 22, 174.0),
    "crystal-orrery.webp": (0.78, 16, 180.0),
    "wardrobe-starry.webp": (0.78, 20, 176.0),
    "trophy-cabinet.webp": (0.78, 20, 176.0),
    "cat-tree.webp": (0.76, 18, 178.0),
    "gramophone-retro.webp": (0.78, 16, 180.0),
    "guitar-sweetcool.webp": (0.80, 16, 180.0),
    "plant-monstera.webp": (0.86, 10, 192.0),
    "trophy-mistake-mirror.webp": (0.80, 16, 180.0),
    "trophy-star-hourglass.webp": (0.88, 10, 192.0),
    "pet-batcat.webp": (0.84, 10, 192.0),
    "pet-bunny.webp": (0.84, 10, 192.0),
    "pet-hamster.webp": (0.84, 12, 188.0),
}

# Solid silhouettes that must NEVER undergo interior cavity punching
SOLID_NO_CAVITY_PREFIXES = ("pet-",)
SOLID_NO_CAVITY_FILES = {"gacha-booth.webp", "fireplace-cozy.webp", "plant-monstera.webp"}

# Assets that may contain enclosed bright-neutral background triangles/cavities between legs or pillars.
# Each entry maps filename -> (y_start_ratio, min_lum, max_chroma, max_area_ratio)
INTERIOR_CAVITY_ASSETS: dict[str, tuple[float, float, int, float]] = {
    "table-dessert.webp": (0.64, 196.0, 22, 0.08),
    "cat-tree.webp": (0.18, 218.0, 18, 0.07),
    "vanity-berry.webp": (0.72, 200.0, 22, 0.08),
    "bed-devil-lace.webp": (0.76, 208.0, 20, 0.06),
    "swing-star.webp": (0.0, 228.0, 16, 0.06),
    "shop-wardrobe-rack.webp": (0.35, 222.0, 18, 0.08),
    "shop-art-easel.webp": (0.50, 220.0, 18, 0.08),
    "shop-chair-egg.webp": (0.20, 222.0, 16, 0.06),
    "shop-music-harp.webp": (0.18, 224.0, 16, 0.06),
    "shop-tea-bar.webp": (0.45, 218.0, 18, 0.07),
    "desk-oak.webp": (0.52, 218.0, 18, 0.08),
    "shop-desk-sweetcool.webp": (0.50, 218.0, 18, 0.08),
    "shop-vanity-star.webp": (0.65, 212.0, 18, 0.07),
}

# Furniture / prop semantic metadata (material for Unpacking-style softest-material-wins foley,
# contact shadow footprint mode & ratio, and secondary surface slots for parent-child stacking).
META_OVERRIDES: dict[str, dict] = {
    "bed-devil-lace.webp": {
        "material": "fabric",
        "shadowWidthRatio": 0.84,
        "shadowHeightRatio": 0.16,
        "footprintMode": "legs",
        "legSpreadRatio": 0.72,
        "surfaceSlots": [
            {"id": "bed-pillow-left", "label": "床面抱枕位", "uMin": 0.24, "uMax": 0.76, "topYPct": 0.56, "maxItems": 2, "surfaceMaterial": "fabric"}
        ],
    },
    "bed-cream.webp": {
        "material": "fabric",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.17,
        "footprintMode": "wide",
        "surfaceSlots": [
            {"id": "sofa-seat", "label": "沙发软垫", "uMin": 0.22, "uMax": 0.78, "topYPct": 0.56, "maxItems": 2, "surfaceMaterial": "fabric"}
        ],
    },
    "bed-star.webp": {
        "material": "plush",
        "shadowWidthRatio": 0.74,
        "shadowHeightRatio": 0.16,
        "footprintMode": "wide",
        "surfaceSlots": [
            {"id": "moon-cradle", "label": "月亮窝", "uMin": 0.30, "uMax": 0.72, "topYPct": 0.64, "maxItems": 1, "surfaceMaterial": "plush"}
        ],
    },
    "desk-oak.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.88,
        "shadowHeightRatio": 0.16,
        "footprintMode": "legs",
        "legSpreadRatio": 0.78,
        "surfaceSlots": [
            {"id": "desk-top", "label": "原木书桌面", "uMin": 0.12, "uMax": 0.88, "topYPct": 0.32, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "desk-nebula.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.88,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.80,
        "surfaceSlots": [
            {"id": "desk-top", "label": "星云书桌面", "uMin": 0.12, "uMax": 0.88, "topYPct": 0.20, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "vanity-berry.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.84,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.76,
        "surfaceSlots": [
            {"id": "vanity-top", "label": "梳妆台面", "uMin": 0.14, "uMax": 0.86, "topYPct": 0.61, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "wardrobe-starry.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.82,
    },
    "table-dessert.webp": {
        "material": "ceramic",
        "shadowWidthRatio": 0.76,
        "shadowHeightRatio": 0.18,
        "footprintMode": "oval",
        "surfaceSlots": [
            {"id": "table-top", "label": "甜品桌面", "uMin": 0.18, "uMax": 0.82, "topYPct": 0.38, "maxItems": 2, "surfaceMaterial": "ceramic"}
        ],
    },
    "fireplace-cozy.webp": {
        "material": "ceramic",
        "shadowWidthRatio": 0.88,
        "shadowHeightRatio": 0.16,
        "footprintMode": "wide",
        "surfaceSlots": [
            {"id": "mantel-top", "label": "壁炉台面", "uMin": 0.15, "uMax": 0.85, "topYPct": 0.18, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "cat-tree.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.17,
        "footprintMode": "wide",
    },
    "wall-shelf.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.0,
        "shadowHeightRatio": 0.0,
        "footprintMode": "wide",
        "surfaceSlots": [
            {"id": "shelf-ledge", "label": "壁挂置物架", "uMin": 0.14, "uMax": 0.86, "topYPct": 0.42, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "win-sunny.webp": {"material": "paper", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "wide"},
    "win-moon.webp": {"material": "paper", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "wide"},
    "win-observatory.webp": {"material": "paper", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "wide"},
    "win-garden.webp": {"material": "paper", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "wide"},
    "shop-desk-sweetcool.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.88,
        "shadowHeightRatio": 0.16,
        "footprintMode": "legs",
        "legSpreadRatio": 0.78,
        "surfaceSlots": [
            {"id": "desk-top", "label": "甜酷书桌面", "uMin": 0.12, "uMax": 0.88, "topYPct": 0.42, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "shop-vanity-star.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.82,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.76,
        "surfaceSlots": [
            {"id": "vanity-top", "label": "星光梳妆台", "uMin": 0.15, "uMax": 0.85, "topYPct": 0.56, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "shop-boba-bar.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.16,
        "footprintMode": "wide",
        "surfaceSlots": [
            {"id": "bar-top", "label": "吧台台面", "uMin": 0.14, "uMax": 0.86, "topYPct": 0.44, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "shop-tea-bar.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.84,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.74,
        "surfaceSlots": [
            {"id": "tea-top", "label": "茶吧台面", "uMin": 0.14, "uMax": 0.86, "topYPct": 0.44, "maxItems": 3, "surfaceMaterial": "wood"}
        ],
    },
    "shop-sofa-cloud.webp": {
        "material": "fabric",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.17,
        "footprintMode": "wide",
        "surfaceSlots": [
            {"id": "sofa-seat", "label": "云朵沙发面", "uMin": 0.22, "uMax": 0.78, "topYPct": 0.56, "maxItems": 2, "surfaceMaterial": "fabric"}
        ],
    },
    "shop-bed-cloud-canopy.webp": {
        "material": "fabric",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.16,
        "footprintMode": "legs",
        "legSpreadRatio": 0.74,
        "surfaceSlots": [
            {"id": "bed-surface", "label": "云朵床面", "uMin": 0.24, "uMax": 0.76, "topYPct": 0.66, "maxItems": 2, "surfaceMaterial": "fabric"}
        ],
    },
    "shop-piano-pastel.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.86,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.78,
        "surfaceSlots": [
            {"id": "piano-top", "label": "钢琴顶面", "uMin": 0.18, "uMax": 0.82, "topYPct": 0.20, "maxItems": 2, "surfaceMaterial": "wood"}
        ],
    },
    "shop-wardrobe-rack.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.84,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.78,
    },
    "shop-art-easel.webp": {
        "material": "wood",
        "shadowWidthRatio": 0.78,
        "shadowHeightRatio": 0.15,
        "footprintMode": "legs",
        "legSpreadRatio": 0.70,
    },
    "lamp-planet.webp": {"material": "ceramic", "shadowWidthRatio": 0.62, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "lamp-mushroom.webp": {"material": "ceramic", "shadowWidthRatio": 0.68, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "crystal-orrery.webp": {"material": "metal", "shadowWidthRatio": 0.66, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "gramophone-retro.webp": {"material": "metal", "shadowWidthRatio": 0.76, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "trophy-mistake-mirror.webp": {"material": "metal", "shadowWidthRatio": 0.66, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "trophy-star-hourglass.webp": {"material": "ceramic", "shadowWidthRatio": 0.64, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "shop-study-globe.webp": {"material": "metal", "shadowWidthRatio": 0.64, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True},
    "shop-plush-bear-pile.webp": {"material": "plush", "shadowWidthRatio": 0.82, "shadowHeightRatio": 0.17, "footprintMode": "wide", "stackable": True},
    "plant-monstera.webp": {"material": "ceramic", "shadowWidthRatio": 0.72, "shadowHeightRatio": 0.17, "footprintMode": "oval", "stackable": True},
    "shop-chandelier-star.webp": {"material": "metal", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "oval", "stackable": False, "zoneHint": "ceiling"},
    "shop-moon-lamp-floor.webp": {"material": "metal", "shadowWidthRatio": 0.58, "shadowHeightRatio": 0.15, "footprintMode": "oval", "stackable": False},
    "swing-star.webp": {
        "material": "plush",
        "shadowWidthRatio": 0.62,
        "shadowHeightRatio": 0.14,
        "footprintMode": "oval",
        "stackable": False,
        "zoneHint": "ceiling",
        "surfaceSlots": [
            {"id": "swing-seat", "label": "星月秋千垫", "uMin": 0.30, "uMax": 0.68, "topYPct": 0.76, "maxItems": 1, "surfaceMaterial": "plush"}
        ],
    },
}


def infer_defaults(filename: str) -> dict:
    if filename.startswith("rug-") or "rug" in filename:
        return {"material": "fabric", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "wide", "stackable": False}
    if filename.startswith("win-") or filename.startswith("wall-") or "window" in filename or "mirror" in filename:
        return {"material": "paper", "shadowWidthRatio": 0.0, "shadowHeightRatio": 0.0, "footprintMode": "wide", "stackable": False}
    if filename.startswith("pet-") or "pet-" in filename:
        return {"material": "plush", "shadowWidthRatio": 0.72, "shadowHeightRatio": 0.17, "footprintMode": "oval", "stackable": True}
    if filename.startswith("lamp-"):
        return {"material": "ceramic", "shadowWidthRatio": 0.60, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": True}
    if "wardrobe" in filename or "cabinet" in filename or "bookshelf" in filename:
        return {"material": "wood", "shadowWidthRatio": 0.84, "shadowHeightRatio": 0.15, "footprintMode": "wide", "stackable": False}
    if "guitar" in filename or "harp" in filename:
        return {"material": "wood", "shadowWidthRatio": 0.66, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": False}
    if "gacha" in filename or "aquarium" in filename:
        return {"material": "metal", "shadowWidthRatio": 0.78, "shadowHeightRatio": 0.16, "footprintMode": "wide", "stackable": False}
    if "fountain" in filename or "chair" in filename:
        return {"material": "ceramic", "shadowWidthRatio": 0.74, "shadowHeightRatio": 0.17, "footprintMode": "oval", "stackable": False}
    return {"material": "wood", "shadowWidthRatio": 0.80, "shadowHeightRatio": 0.16, "footprintMode": "oval", "stackable": False}


def strip_bottom_studio_shadow(
    img: Image.Image,
    y_start_ratio: float,
    max_chroma: int = 22,
    min_lum: float = 172.0,
) -> Image.Image:
    """BFS from transparent exterior in lower band to remove neutral light-gray studio floor shadows."""
    im = img.copy()
    w, h = im.size
    px = im.load()
    y_min = int(h * y_start_ratio)
    visited = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()
    seed_chroma = min(max_chroma, 18)
    seed_lum = max(min_lum, 180.0)

    for y in range(y_min, h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a <= 18 or y == h - 1 or x == 0 or x == w - 1:
                if a <= 18:
                    visited[y][x] = True
                    q.append((x, y))
                else:
                    chroma = max(r, g, b) - min(r, g, b)
                    lum = (r * 299 + g * 587 + b * 114) / 1000
                    if chroma <= seed_chroma and lum >= seed_lum:
                        px[x, y] = (r, g, b, 0)
                        visited[y][x] = True
                        q.append((x, y))

    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    removed_mask = [[False] * w for _ in range(h)]

    while q:
        cx, cy = q.popleft()
        for dx, dy in dirs:
            nx, ny = cx + dx, cy + dy
            if nx < 0 or nx >= w or ny < y_min or ny >= h or visited[ny][nx]:
                continue
            r, g, b, a = px[nx, ny]
            if a <= 18:
                visited[ny][nx] = True
                q.append((nx, ny))
                continue
            chroma = max(r, g, b) - min(r, g, b)
            lum = (r * 299 + g * 587 + b * 114) / 1000
            is_neutral_gray_shadow = (chroma <= max_chroma and lum >= min_lum) or (
                a < 150 and chroma <= max_chroma and lum >= (min_lum - 14.0)
            )
            if is_neutral_gray_shadow:
                px[nx, ny] = (r, g, b, 0)
                removed_mask[ny][nx] = True
                visited[ny][nx] = True
                q.append((nx, ny))

    for y in range(y_min, h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a <= 18:
                continue
            adj = any(
                0 <= x + dx < w and y_min <= y + dy < h and removed_mask[y + dy][x + dx]
                for dx, dy in dirs
            )
            if adj:
                chroma = max(r, g, b) - min(r, g, b)
                lum = (r * 299 + g * 587 + b * 114) / 1000
                if chroma <= max_chroma and lum >= min_lum:
                    px[x, y] = (r, g, b, int(a * 0.35))

    return im


def clean_interior_cavities(
    img: Image.Image,
    y_start_ratio: float,
    min_lum: float = 212.0,
    max_chroma: int = 20,
    max_area_ratio: float = 0.08,
) -> Image.Image:
    """
    Detect and clear enclosed bright-neutral background triangles and cavities
    (e.g. pedestal leg gaps, cat-tree pillar holes, vanity leg gaps, rattan weave holes)
    without damaging warm cream, pastel pink, lilac, or wood surfaces.
    """
    arr = np.array(img, dtype=np.uint8)
    h, w, _ = arr.shape
    y_min = max(0, int(h * y_start_ratio))

    r = arr[:, :, 0].astype(np.int32)
    g = arr[:, :, 1].astype(np.int32)
    b = arr[:, :, 2].astype(np.int32)
    a = arr[:, :, 3]

    chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    lum = (r * 299 + g * 587 + b * 114) / 1000.0

    # Candidate bright neutral pixels inside target vertical band
    cand = np.zeros((h, w), dtype=bool)
    cand[y_min:, :] = (a[y_min:, :] > 16) & (chroma[y_min:, :] <= max_chroma) & (lum[y_min:, :] >= min_lum)
    if not np.any(cand):
        return img

    visited = np.zeros((h, w), dtype=bool)
    removed = np.zeros((h, w), dtype=bool)
    max_pixels = max(24, int(h * w * max_area_ratio))
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))

    ys, xs = np.nonzero(cand)
    for sy, sx in zip(ys.tolist(), xs.tolist()):
        if visited[sy, sx]:
            continue
        comp: list[tuple[int, int]] = []
        q: deque[tuple[int, int]] = deque([(sx, sy)])
        visited[sy, sx] = True
        touches_transparent = False
        touches_y_cut = False
        while q:
            cx, cy = q.popleft()
            comp.append((cx, cy))
            if cy == y_min and y_min > 0:
                touches_y_cut = True
            for dx, dy in dirs:
                nx, ny = cx + dx, cy + dy
                if nx < 0 or nx >= w or ny < 0 or ny >= h:
                    touches_transparent = True
                    continue
                if a[ny, nx] <= 16:
                    touches_transparent = True
                    continue
                if ny >= y_min and cand[ny, nx] and not visited[ny, nx]:
                    visited[ny, nx] = True
                    q.append((nx, ny))

        area = len(comp)
        if area < 6 or area > max_pixels:
            continue
        # Never cut across a bright surface that extends continuously above y_min
        if touches_y_cut and area > max_pixels * 0.35:
            continue

        # Measure component purity: genuine background cavities are very bright & neutral
        comp_arr = np.array(comp, dtype=np.int32)
        comp_lum = lum[comp_arr[:, 1], comp_arr[:, 0]]
        comp_ch = chroma[comp_arr[:, 1], comp_arr[:, 0]]
        mean_lum = float(comp_lum.mean())
        mean_ch = float(comp_ch.mean())

        is_pure_hole = mean_lum >= (min_lum + 8.0) and mean_ch <= max(10, max_chroma - 4)
        is_border_triangle = touches_transparent and mean_lum >= min_lum and mean_ch <= max_chroma
        if is_pure_hole or is_border_triangle:
            removed[comp_arr[:, 1], comp_arr[:, 0]] = True

    if not np.any(removed):
        return img

    arr[removed, 3] = 0

    # 1px feather + white-matte decontamination around removed cavities
    dilated = np.zeros((h, w), dtype=bool)
    dilated[1:, :] |= removed[:-1, :]
    dilated[:-1, :] |= removed[1:, :]
    dilated[:, 1:] |= removed[:, :-1]
    dilated[:, :-1] |= removed[:, 1:]
    rim = dilated & (~removed) & (arr[:, :, 3] > 16)
    rim_bright = rim & (chroma <= max_chroma + 10) & (lum >= min_lum - 24)
    if np.any(rim_bright):
        arr[rim_bright, 3] = (arr[rim_bright, 3].astype(np.float32) * 0.32).astype(np.uint8)
        arr[arr[:, :, 3] <= 14, 3] = 0

    return Image.fromarray(arr, mode="RGBA")


def remove_white_background(img: Image.Image, clean_cavities: bool = False) -> Image.Image:
    """
    High-precision pure-white studio background removal for fresh 3D clay JPEG renders.
    Preserves warm cream, pastel pink, lilac, and soft lighting while eliminating white halos.
    """
    rgba = img.convert("RGBA")
    if max(rgba.size) > 768:
        sc = 768.0 / max(rgba.size)
        rgba = rgba.resize((int(round(rgba.size[0] * sc)), int(round(rgba.size[1] * sc))), Image.Resampling.LANCZOS)
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape

    r = arr[:, :, 0].astype(np.int32)
    g = arr[:, :, 1].astype(np.int32)
    b = arr[:, :, 2].astype(np.int32)
    min_rgb = np.minimum(np.minimum(r, g), b)
    max_rgb = np.maximum(np.maximum(r, g), b)
    chroma = max_rgb - min_rgb
    lum = (r * 299 + g * 587 + b * 114) / 1000.0

    # Strict pure/near-white studio backdrop predicate (never eats warm cream where R-B >= 15)
    bg_cand = (min_rgb >= 238) & (chroma <= 12) & (lum >= 242.0)

    bg_mask = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        if bg_cand[0, x] and not bg_mask[0, x]:
            bg_mask[0, x] = True
            q.append((x, 0))
        if bg_cand[h - 1, x] and not bg_mask[h - 1, x]:
            bg_mask[h - 1, x] = True
            q.append((x, h - 1))
    for y in range(h):
        if bg_cand[y, 0] and not bg_mask[y, 0]:
            bg_mask[y, 0] = True
            q.append((0, y))
        if bg_cand[y, w - 1] and not bg_mask[y, w - 1]:
            bg_mask[y, w - 1] = True
            q.append((w - 1, y))

    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    while q:
        cx, cy = q.popleft()
        for dx, dy in dirs:
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and not bg_mask[ny, nx] and bg_cand[ny, nx]:
                bg_mask[ny, nx] = True
                q.append((nx, ny))

    arr[bg_mask, 3] = 0

    # Anti-aliased 2px boundary feather + white-matte color un-premultiplication
    dil1 = np.zeros((h, w), dtype=bool)
    for dy, dx in dirs:
        sy0, sy1 = max(0, -dy), min(h, h - dy)
        sx0, sx1 = max(0, -dx), min(w, w - dx)
        ty0, ty1 = max(0, dy), min(h, h + dy)
        tx0, tx1 = max(0, dx), min(w, w + dx)
        dil1[ty0:ty1, tx0:tx1] |= bg_mask[sy0:sy1, sx0:sx1]

    dil2 = dil1.copy()
    for dy, dx in dirs:
        sy0, sy1 = max(0, -dy), min(h, h - dy)
        sx0, sx1 = max(0, -dx), min(w, w - dx)
        ty0, ty1 = max(0, dy), min(h, h + dy)
        tx0, tx1 = max(0, dx), min(w, w + dx)
        dil2[ty0:ty1, tx0:tx1] |= dil1[sy0:sy1, sx0:sx1]

    edge_band = dil2 & (~bg_mask)
    # Distance from pure white (0 = white, 255 = black)
    dist_white = np.sqrt(
        (255.0 - r.astype(np.float32)) ** 2
        + (255.0 - g.astype(np.float32)) ** 2
        + (255.0 - b.astype(np.float32)) ** 2
    ) / math.sqrt(3.0)

    # Outer 1px rim: strongly decontaminate bright neutral fringe pixels
    rim1 = dil1 & (~bg_mask) & (lum >= 205.0) & (chroma <= 26)
    if np.any(rim1):
        alpha_f = np.clip((dist_white[rim1] - 4.0) / 34.0, 0.0, 1.0)
        new_a = np.round(alpha_f * 255.0).astype(np.uint8)
        new_a[new_a <= 14] = 0
        arr[rim1, 3] = new_a
        # Un-premultiply white matte where alpha is partial
        partial = rim1 & (arr[:, :, 3] > 14) & (arr[:, :, 3] < 245)
        if np.any(partial):
            af = np.maximum(0.18, arr[partial, 3].astype(np.float32) / 255.0)[:, None]
            obs = arr[partial, :3].astype(np.float32)
            decontam = np.clip((obs - (1.0 - af) * 255.0) / af, 0.0, 255.0)
            arr[partial, :3] = np.round(decontam).astype(np.uint8)

    # Second 1px ring: gently trim very bright neutral leftover pixels
    rim2 = (edge_band & (~dil1)) & (lum >= 232.0) & (chroma <= 16)
    if np.any(rim2):
        alpha_f2 = np.clip((dist_white[rim2] - 2.0) / 24.0, 0.0, 1.0)
        arr[rim2, 3] = np.round(alpha_f2 * 255.0).astype(np.uint8)
        arr[rim2 & (arr[:, :, 3] <= 14), 3] = 0

    out = Image.fromarray(arr, mode="RGBA")
    if clean_cavities:
        out = clean_interior_cavities(out, y_start_ratio=0.0, min_lum=230.0, max_chroma=15, max_area_ratio=0.05)
    return out


def clean_white_fringe(img: Image.Image) -> Image.Image:
    """Vectorized decontamination of bright low-alpha matte fringes along exterior cutout borders."""
    arr = np.array(img, dtype=np.uint8)
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)
    a = arr[:, :, 3].astype(np.int16)
    arr[a <= 14, 3] = 0
    min_rgb = np.minimum(np.minimum(r, g), b)
    max_rgb = np.maximum(np.maximum(r, g), b)
    fringe = (a > 14) & (a < 170) & (min_rgb >= 210) & ((max_rgb - min_rgb) <= 22)
    if np.any(fringe):
        new_a = (a[fringe] * (a[fringe] / 170.0) * 0.45).astype(np.int16)
        new_a[new_a <= 12] = 0
        arr[fringe, 3] = new_a.astype(np.uint8)
    return Image.fromarray(arr, mode="RGBA")


def alpha_bleed(img: Image.Image, passes: int = 4) -> Image.Image:
    """Vectorized RGB dilation into alpha=0 pixels to prevent Safari bilinear white/black halos."""
    arr = np.array(img, dtype=np.uint8)
    rgb = arr[:, :, :3].astype(np.float32)
    alpha = arr[:, :, 3]
    known = alpha > 20
    offsets = ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1))
    h, w = alpha.shape
    for _ in range(passes):
        acc = np.zeros_like(rgb)
        cnt = np.zeros((h, w), dtype=np.float32)
        for dy, dx in offsets:
            sy0 = max(0, -dy)
            sy1 = min(h, h - dy)
            sx0 = max(0, -dx)
            sx1 = min(w, w - dx)
            ty0 = max(0, dy)
            ty1 = min(h, h + dy)
            tx0 = max(0, dx)
            tx1 = min(w, w + dx)
            m = known[sy0:sy1, sx0:sx1]
            acc[ty0:ty1, tx0:tx1] += rgb[sy0:sy1, sx0:sx1] * m[:, :, None]
            cnt[ty0:ty1, tx0:tx1] += m
        fill = (~known) & (cnt > 0)
        if not np.any(fill):
            break
        rgb[fill] = acc[fill] / cnt[fill, None]
        known[fill] = True
    arr[:, :, :3] = np.clip(np.round(rgb), 0, 255).astype(np.uint8)
    return Image.fromarray(arr, mode="RGBA")


def tight_crop(img: Image.Image, preserve_top: bool = False) -> tuple[Image.Image, int, int]:
    w, h = img.size
    alpha = img.getchannel("A")
    bbox = alpha.point(lambda a: 255 if a > 16 else 0).getbbox()
    if not bbox:
        return img, 0, 0
    x0, y0, x1, y1 = bbox
    orig_bot_pad = h - y1
    cx0 = max(0, x0 - 1)
    cy0 = 0 if preserve_top else max(0, y0 - 1)
    cx1 = min(w, x1 + 1)
    cy1 = min(h, y1)  # 0px bottom padding so visual feet sit strictly at y = 100%
    cropped = img.crop((cx0, cy0, cx1, cy1))
    new_alpha = cropped.getchannel("A")
    new_bbox = new_alpha.point(lambda a: 255 if a > 16 else 0).getbbox()
    cleaned_bot_pad = (cropped.size[1] - new_bbox[3]) if new_bbox else 0
    return cropped, orig_bot_pad, cleaned_bot_pad


def downscale_sprite_if_needed(img: Image.Image, max_dim: int = SPRITE_MAX_DIM) -> Image.Image:
    w, h = img.size
    longest = max(w, h)
    if longest <= max_dim:
        return img
    scale = max_dim / float(longest)
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale)))
    return img.resize((nw, nh), Image.Resampling.LANCZOS)


def detect_baseboard_row(arr_rgb: np.ndarray) -> int:
    """Detect the horizontal baseboard-to-floor boundary row within y in [64%, 76%]."""
    h, w, _ = arr_rgb.shape
    y0, y1 = int(h * 0.64), int(h * 0.76)
    band = arr_rgb[:, int(w * 0.10):int(w * 0.90), :].astype(np.float32).mean(axis=1)
    diff = np.linalg.norm(band[1:] - band[:-1], axis=1)
    return int(y0 + int(np.argmax(diff[y0:y1])))


def _find_structural_period(arr_rgb: np.ndarray, y_base: int, side: str, blend: int = 64) -> int:
    """Lock onto the architectural wainscot/beam/slat period via horizontal gradient matching."""
    _, w, _ = arr_rgb.shape
    gray = (
        arr_rgb[:y_base, :, 0] * 0.299
        + arr_rgb[:y_base, :, 1] * 0.587
        + arr_rgb[:y_base, :, 2] * 0.114
    )
    gx = np.abs(np.diff(gray, axis=1))
    safe_span = max(blend + 150, int(w * (0.29 if side == "left" else 0.34)))
    p_min = 148
    p_max = max(p_min + 1, min(safe_span - blend, 260 if side == "left" else 340, w // 2 - blend - 8))
    if side == "left":
        ref = gx[:, :blend]
        return min(
            range(p_min, p_max),
            key=lambda p: float(np.mean((ref - gx[:, p : p + blend]) ** 2)),
        )
    ref = gx[:, w - 1 - blend :]
    return min(
        range(p_min, p_max),
        key=lambda p: float(np.mean((ref - gx[:, w - 1 - p - blend : w - 1 - p]) ** 2)),
    )


def _build_shift_tile_extension(
    core: np.ndarray,
    y_base: int,
    need: int,
    side: str,
    blend: int = 64,
    match_w: int = 80,
) -> np.ndarray:
    """
    Extend left or right pure wall+floor margin using non-mirrored, gradient-locked
    periodic shift-tiling with 64px cosine cross-fade and drift-free 80px luminance matching.
    Eliminates both mirror chevron kinks (<>) and vignette vertical shadow bands.
    """
    if need <= 0:
        return core
    h, w, _ = core.shape
    period = _find_structural_period(core, y_base, side=side, blend=blend)
    eff_b = min(blend, max(16, period // 3))
    eff_m = min(match_w, period, w - period)

    t = np.linspace(0.0, 1.0, eff_b, dtype=np.float32)
    alpha = (0.5 * (1.0 - np.cos(np.pi * t)))[None, :, None]

    # Precompute drift-free luminance-matched tile of width (period + eff_b)
    tile_w = period + eff_b
    if side == "left":
        tile = core[:, :tile_w, :].copy()
        ref_wall = core[:y_base, :eff_m, :].mean(axis=(0, 1))
        cand_wall = core[:y_base, period : period + eff_m, :].mean(axis=(0, 1))
        ref_floor = core[y_base:, :eff_m, :].mean(axis=(0, 1))
        cand_floor = core[y_base:, period : period + eff_m, :].mean(axis=(0, 1))
        delta_wall = np.clip(ref_wall - cand_wall, -28.0, 28.0)
        delta_floor = np.clip(ref_floor - cand_floor, -28.0, 28.0)
        ramp = np.clip(np.arange(tile_w, dtype=np.float32) / float(period), 0.0, 1.0)[None, :, None]
        tile[:y_base, :, :] = np.clip(tile[:y_base, :, :] + delta_wall[None, None, :] * ramp, 0.0, 255.0)
        tile[y_base:, :, :] = np.clip(tile[y_base:, :, :] + delta_floor[None, None, :] * ramp, 0.0, 255.0)

        out = core.copy()
        rem = need
        while rem > 0:
            step = min(rem, period)
            sub_start = period - step
            sub_tile = tile[:, sub_start:, :]
            cur_w = out.shape[1]
            nxt = np.zeros((h, step + cur_w, 3), dtype=np.float32)
            nxt[:, :step, :] = sub_tile[:, :step, :]
            nxt[:, step:, :] = out
            nxt[:, step : step + eff_b, :] = (
                sub_tile[:, step : step + eff_b, :] * (1.0 - alpha)
                + out[:, :eff_b, :] * alpha
            )
            out = nxt
            rem -= step
        return out

    # Right side
    tile = core[:, w - tile_w :, :].copy()
    ref_wall = core[:y_base, w - eff_m :, :].mean(axis=(0, 1))
    cand_wall = core[:y_base, w - period - eff_m : w - period, :].mean(axis=(0, 1))
    ref_floor = core[y_base:, w - eff_m :, :].mean(axis=(0, 1))
    cand_floor = core[y_base:, w - period - eff_m : w - period, :].mean(axis=(0, 1))
    delta_wall = np.clip(ref_wall - cand_wall, -28.0, 28.0)
    delta_floor = np.clip(ref_floor - cand_floor, -28.0, 28.0)
    ramp = np.clip((tile_w - 1 - np.arange(tile_w, dtype=np.float32)) / float(period), 0.0, 1.0)[None, :, None]
    tile[:y_base, :, :] = np.clip(tile[:y_base, :, :] + delta_wall[None, None, :] * ramp, 0.0, 255.0)
    tile[y_base:, :, :] = np.clip(tile[y_base:, :, :] + delta_floor[None, None, :] * ramp, 0.0, 255.0)

    out = core.copy()
    rem = need
    while rem > 0:
        step = min(rem, period)
        sub_tile = tile[:, : eff_b + step, :]
        cur_w = out.shape[1]
        nxt = np.zeros((h, cur_w + step, 3), dtype=np.float32)
        nxt[:, :cur_w, :] = out
        nxt[:, cur_w:, :] = sub_tile[:, eff_b:, :]
        nxt[:, cur_w - eff_b : cur_w, :] = (
            out[:, cur_w - eff_b :, :] * (1.0 - alpha)
            + sub_tile[:, :eff_b, :] * alpha
        )
        out = nxt
        rem -= step
    return out


def process_backdrop(
    src_path: Path,
    out_path: Path,
    y_base_override: int | None = None,
    target_w: int = BACKDROP_TARGET_W,
    target_h: int = BACKDROP_TARGET_H,
    blend_v: int = 32,
    blend_h: int = 64,
) -> tuple[Image.Image, int, int, int]:
    """
    Transform a 16:9 3D clay empty room render into a full-bleed opaque 2.5:1 (1920x768) WebP:
    1) Preserve top wall 0..y_base 100% untouched (zero clipping/stretch of lights, beams, garlands);
    2) Smoothly Lanczos-extend wood floor y_base..H to floor_h = round(y_base * 40/60) so baseboard
       sits at mathematically exact y = 60.0% with ZERO horizontal mirror crease;
    3) Trim outer 4.5% vignette edges and extend left & right via non-mirrored gradient-locked
       periodic shift-tile + 64px cosine blend + 80px luminance matching to exact 2.5:1;
    4) Uniform Lanczos resize to 1920x768 (0% distortion) and save opaque WebP (Q86, <= 190 KB).
    """
    _ = blend_v
    orig = Image.open(src_path).convert("RGB")
    arr = np.array(orig, dtype=np.float32)
    h, w, _ = arr.shape

    y_base = int(y_base_override) if y_base_override is not None else detect_baseboard_row(arr)
    target_fh = int(round(y_base * (1.0 - BACKDROP_HORIZON_RATIO) / BACKDROP_HORIZON_RATIO))

    # Step 1: Keep wall 0..y_base untouched; smoothly Lanczos-resize wood floor band to target_fh
    floor_im = orig.crop((0, y_base, w, h)).resize((w, target_fh), Image.Resampling.LANCZOS)
    h_ext = y_base + target_fh
    v_canvas = np.zeros((h_ext, w, 3), dtype=np.float32)
    v_canvas[:y_base, :, :] = arr[:y_base, :, :]
    v_canvas[y_base:, :, :] = np.array(floor_im, dtype=np.float32)

    # Step 2: Trim left 10.5% (past lens vignette shadow) and right 5% before horizontal shift-tiling
    trim_left = max(16, int(round(w * 0.105)))
    trim_right = max(16, int(round(w * 0.05)))
    v_canvas = v_canvas[:, trim_left : w - trim_right, :].copy()
    w_core = v_canvas.shape[1]

    # Step 3: Non-mirrored periodic shift-tile extension on left & right to exact 2.5:1 (keeps pillar centered)
    desired_ratio = target_w / float(target_h)
    w_target = int(round(h_ext * desired_ratio))
    need_total = max(0, w_target - w_core)
    need_left = max(0, min(need_total, (need_total + (trim_left - trim_right)) // 2))
    need_right = need_total - need_left

    h_canvas = _build_shift_tile_extension(v_canvas, y_base, need_left, side="left", blend=blend_h)
    h_canvas = _build_shift_tile_extension(h_canvas, y_base, need_right, side="right", blend=blend_h)

    final_im = Image.fromarray(np.clip(np.round(h_canvas), 0, 255).astype(np.uint8), mode="RGB")
    final_im = final_im.resize((target_w, target_h), Image.Resampling.LANCZOS)

    # Save opaque WebP at Q86; gently step down quality only if file exceeds 190 KB disk gate
    quality = 86
    final_im.save(out_path, format="WEBP", quality=quality, method=4)
    while out_path.stat().st_size > 190 * 1024 and quality > 74:
        quality -= 3
        final_im.save(out_path, format="WEBP", quality=quality, method=4)

    horizon_px = int(round((y_base / float(h_ext)) * target_h))
    return final_im, y_base, horizon_px, quality


def main() -> None:
    parser = argparse.ArgumentParser(description="Clean V6/G3 Star House sprites & backdrops and emit v6AssetManifest.ts")
    parser.add_argument("--audit-out", type=str, default=None, help="Optional output PNG path for sprite before/after sheet")
    parser.add_argument("--backdrops-audit-out", type=str, default=None, help="Optional output PNG path for 2x2 backdrop horizon audit")
    parser.add_argument("--override-map", type=str, default=None, help="Optional JSON file mapping fresh external renders (backdrops & sprites)")
    args = parser.parse_args()

    audit_png_path = Path(args.audit_out) if args.audit_out else None
    backdrops_audit_path = Path(args.backdrops_audit_out) if args.backdrops_audit_out else None

    override_backdrops: dict[str, dict] = {}
    override_sprites: dict[str, dict] = {}
    if args.override_map:
        raw_map = json.loads(Path(args.override_map).read_text(encoding="utf-8-sig"))
        override_backdrops = raw_map.get("backdrops", {}) or {}
        override_sprites = raw_map.get("sprites", {}) or {}

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sources: list[tuple[str, Path, dict | None]] = []

    for sub in ("cabin", "shop"):
        sub_dir = ART_ROOT / sub
        for fname in sorted(os.listdir(sub_dir)):
            if not fname.endswith(".webp"):
                continue
            if sub == "cabin" and fname.startswith(SKIP_CABIN_PREFIXES):
                continue
            override_cfg = override_sprites.get(fname)
            src_path = Path(override_cfg["source"]) if override_cfg and "source" in override_cfg else (sub_dir / fname)
            sources.append((f"./art/{sub}/{fname}", src_path, override_cfg))

    # Register standalone V6-only sprites (win-observatory.webp, win-garden.webp)
    for fname in STANDALONE_SPRITE_FILES:
        override_cfg = override_sprites.get(fname)
        if override_cfg and "source" in override_cfg:
            sources.append((f"./art/cabin-v6/{fname}", Path(override_cfg["source"]), override_cfg))
        elif (OUT_DIR / fname).exists():
            sources.append((f"./art/cabin-v6/{fname}", OUT_DIR / fname, {"mode": "existing_v6"}))

    manifest: dict[str, dict] = {}
    audit_pairs: list[tuple[str, Image.Image, Image.Image]] = []
    total_out_bytes = 0

    audit_watchlist = {
        "bed-devil-lace.webp",
        "desk-nebula.webp",
        "wardrobe-starry.webp",
        "swing-star.webp",
        "win-observatory.webp",
        "win-garden.webp",
        "table-dessert.webp",
        "cat-tree.webp",
        "vanity-berry.webp",
        "bed-cream.webp",
        "desk-oak.webp",
        "lamp-planet.webp",
        "lamp-mushroom.webp",
        "crystal-orrery.webp",
        "rug-daisy.webp",
        "wall-shelf.webp",
    }

    for rel_src, src_path, override_cfg in sources:
        fname = Path(rel_src).name
        mode = (override_cfg or {}).get("mode", "legacy")
        preserve_top = bool((override_cfg or {}).get("preserveTop", False))

        orig_im = Image.open(src_path).convert("RGBA")
        ow, oh = orig_im.size

        if mode == "existing_v6":
            work = orig_im
            raw_bot_pad = 0
            cleaned_bot_pad = 0
            out_path = OUT_DIR / fname
            total_out_bytes += out_path.stat().st_size
        elif mode in ("white_bg", "white_bg_cavities"):
            raw_bot_pad = 0
            work = remove_white_background(orig_im, clean_cavities=(mode == "white_bg_cavities"))
            work, _, cleaned_bot_pad = tight_crop(work, preserve_top=preserve_top)
            work = downscale_sprite_if_needed(work, max_dim=SPRITE_MAX_DIM)
            # Re-verify zero bottom pad after Lanczos downscale
            work, _, cleaned_bot_pad = tight_crop(work, preserve_top=preserve_top)
            work = alpha_bleed(work, passes=4)
            out_path = OUT_DIR / fname
            work.save(out_path, format="WEBP", quality=86, method=4)
            total_out_bytes += out_path.stat().st_size
        else:
            raw_bbox = orig_im.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox()
            raw_bot_pad = (oh - raw_bbox[3]) if raw_bbox else oh

            work = orig_im
            if fname in STUDIO_SHADOW_ASSETS:
                y_start, max_ch, min_lum = STUDIO_SHADOW_ASSETS[fname]
                work = strip_bottom_studio_shadow(work, y_start, max_ch, min_lum)
            is_solid = fname.startswith(SOLID_NO_CAVITY_PREFIXES) or fname in SOLID_NO_CAVITY_FILES
            if (not is_solid) and fname in INTERIOR_CAVITY_ASSETS:
                y_ratio, min_lum, max_ch, max_area = INTERIOR_CAVITY_ASSETS[fname]
                work = clean_interior_cavities(work, y_ratio, min_lum, max_ch, max_area)
            work = clean_white_fringe(work)
            work, _, cleaned_bot_pad = tight_crop(work, preserve_top=preserve_top)
            work = alpha_bleed(work, passes=4)

            out_path = OUT_DIR / fname
            work.save(out_path, format="WEBP", quality=86, method=4)
            total_out_bytes += out_path.stat().st_size

        cw, ch = work.size
        meta = infer_defaults(fname)
        meta.update(META_OVERRIDES.get(fname, {}))

        entry: dict = {
            "v6AssetPath": f"./art/cabin-v6/{fname}",
            "width": cw,
            "height": ch,
            "aspectRatio": round(cw / max(1, ch), 4),
            "origWidth": ow,
            "origHeight": oh,
            "origBotPadPx": raw_bot_pad,
            "cleanedBotPadPx": cleaned_bot_pad,
            "footAnchorY": 1.0,
            "shadowWidthRatio": meta["shadowWidthRatio"],
            "shadowHeightRatio": meta["shadowHeightRatio"],
            "footprintMode": meta.get("footprintMode", "oval"),
            "material": meta["material"],
            "stackable": bool(meta.get("stackable", False)),
        }
        if "legSpreadRatio" in meta:
            entry["legSpreadRatio"] = meta["legSpreadRatio"]
        if "zoneHint" in meta:
            entry["zoneHint"] = meta["zoneHint"]
        if "surfaceSlots" in meta:
            entry["surfaceSlots"] = meta["surfaceSlots"]

        manifest[rel_src] = entry

        if fname in audit_watchlist:
            audit_pairs.append((fname, orig_im, work))

    # Process the 4 full-bleed opaque 2.5:1 (1920x768) 3D clay backdrops
    backdrop_manifest: list[dict] = []
    backdrop_audit_tiles: list[tuple[str, Image.Image, int]] = []
    backdrop_bytes = 0

    for fname, floor_id, label in BACKDROP_SPECS:
        out_path = OUT_DIR / fname
        cfg = override_backdrops.get(fname)
        if cfg and "source" in cfg:
            im_bg, y_base, horizon_px, used_q = process_backdrop(
                Path(cfg["source"]),
                out_path,
                y_base_override=cfg.get("yBase"),
                target_w=BACKDROP_TARGET_W,
                target_h=BACKDROP_TARGET_H,
            )
            backdrop_audit_tiles.append((f"{fname} (yBase={y_base} -> {horizon_px}px/768, Q{used_q})", im_bg, horizon_px))
            bw, bh = im_bg.size
            backdrop_bytes += out_path.stat().st_size
            backdrop_manifest.append({
                "floorId": floor_id,
                "label": label,
                "v6AssetPath": f"./art/cabin-v6/{fname}",
                "width": bw,
                "height": bh,
                "horizonYPct": 60,
            })
        elif out_path.exists():
            im_bg = Image.open(out_path).convert("RGB")
            bw, bh = im_bg.size
            backdrop_audit_tiles.append((f"{fname} (cached {bw}x{bh})", im_bg, int(round(bh * BACKDROP_HORIZON_RATIO))))
            backdrop_bytes += out_path.stat().st_size
            backdrop_manifest.append({
                "floorId": floor_id,
                "label": label,
                "v6AssetPath": f"./art/cabin-v6/{fname}",
                "width": bw,
                "height": bh,
                "horizonYPct": 60,
            })

    # Emit TypeScript manifest (zero emoji)
    ts_lines = [
        "/* Auto-generated by scripts/clean_v6_assets.py — do not hand-edit pixel metrics. */",
        "",
        "export type V6FoleyMaterial = 'wood' | 'fabric' | 'ceramic' | 'metal' | 'paper' | 'plush';",
        "",
        "export type V6FootprintMode = 'legs' | 'wide' | 'oval';",
        "",
        "export interface V6SurfaceSlotDef {",
        "  id: string;",
        "  label: string;",
        "  /** Horizontal usable span along parent furniture width (0..1) */",
        "  uMin: number;",
        "  uMax: number;",
        "  /** Vertical offset from parent image top to the resting tabletop plane (0..1) */",
        "  topYPct: number;",
        "  maxItems: number;",
        "  surfaceMaterial: V6FoleyMaterial;",
        "}",
        "",
        "export interface V6AssetEntry {",
        "  v6AssetPath: string;",
        "  width: number;",
        "  height: number;",
        "  aspectRatio: number;",
        "  origWidth: number;",
        "  origHeight: number;",
        "  origBotPadPx: number;",
        "  cleanedBotPadPx: number;",
        "  footAnchorY: number;",
        "  shadowWidthRatio: number;",
        "  shadowHeightRatio: number;",
        "  footprintMode: V6FootprintMode;",
        "  legSpreadRatio?: number;",
        "  material: V6FoleyMaterial;",
        "  stackable: boolean;",
        "  zoneHint?: 'ceiling';",
        "  surfaceSlots?: V6SurfaceSlotDef[];",
        "}",
        "",
        "export interface V6BackdropAssetEntry {",
        "  floorId: 'floor-1' | 'floor-2' | 'floor-3' | 'floor-4';",
        "  label: string;",
        "  v6AssetPath: string;",
        "  width: number;",
        "  height: number;",
        "  horizonYPct: number;",
        "}",
        "",
        f"export const V6_ASSET_MANIFEST: Readonly<Record<string, V6AssetEntry>> = {json.dumps(manifest, ensure_ascii=False, indent=2)} as const;",
        "",
        f"export const V6_BACKDROP_ASSETS: readonly V6BackdropAssetEntry[] = {json.dumps(backdrop_manifest, ensure_ascii=False, indent=2)} as const;",
        "",
        "export const V6_SPRITE_ASSET_PATHS: readonly string[] = Object.values(V6_ASSET_MANIFEST).map(",
        "  (entry) => entry.v6AssetPath",
        ");",
        "",
        "export const V6_BACKDROP_ASSET_PATHS: readonly string[] = V6_BACKDROP_ASSETS.map(",
        "  (entry) => entry.v6AssetPath",
        ");",
        "",
        "export const V6_CLEANED_ASSET_PATHS: readonly string[] = [",
        "  ...V6_SPRITE_ASSET_PATHS,",
        "  ...V6_BACKDROP_ASSET_PATHS,",
        "];",
        "",
        "export function resolveV6AssetEntry(legacyAssetPath: string): V6AssetEntry | undefined {",
        "  return V6_ASSET_MANIFEST[legacyAssetPath];",
        "}",
        "",
    ]
    MANIFEST_TS.write_text("\n".join(ts_lines), encoding="utf-8")

    # Render sprite before/after visual contact sheet on a warm wood floor + lilac wall backdrop
    if audit_png_path is not None and audit_pairs:
        cols = 4
        rows = (len(audit_pairs) + cols - 1) // cols
        cell_w, cell_h = 340, 216
        sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (242, 226, 206, 255))
        draw = ImageDraw.Draw(sheet)

        for idx, (fname, orig_im, clean_im) in enumerate(audit_pairs):
            col = idx % cols
            row = idx // cols
            bx = col * cell_w
            by = row * cell_h
            # Wall top (60%) + wood floor bottom (40%) with high-contrast lilac/rose wall so white remnants pop
            draw.rectangle([bx + 4, by + 4, bx + cell_w - 4, by + 130], fill=(168, 134, 198, 255))
            draw.rectangle([bx + 4, by + 130, bx + cell_w - 4, by + cell_h - 4], fill=(186, 146, 108, 255))
            draw.line([bx + 4, by + 130, bx + cell_w - 4, by + 130], fill=(116, 86, 62, 255), width=2)
            draw.text((bx + 10, by + 8), f"{fname} (L:Src | R:G3)", fill=(255, 250, 255, 255))

            for side_idx, im_part in enumerate((orig_im, clean_im)):
                max_w, max_h = 144, 152
                scale = min(max_w / max(1, im_part.size[0]), max_h / max(1, im_part.size[1]))
                nw = max(1, int(im_part.size[0] * scale))
                nh = max(1, int(im_part.size[1] * scale))
                resized = im_part.resize((nw, nh), Image.Resampling.LANCZOS)
                cx = bx + (86 if side_idx == 0 else 254)
                floor_y = by + 194
                sheet.alpha_composite(resized, (cx - nw // 2, floor_y - nh))
                draw.line([cx - 60, floor_y, cx + 60, floor_y], fill=(235, 58, 92, 190), width=1)

        audit_png_path.parent.mkdir(parents=True, exist_ok=True)
        sheet.convert("RGB").save(audit_png_path, format="PNG")

    # Render 2x2 backdrop audit sheet with crisp y=60% alignment guide
    if backdrops_audit_path is not None and backdrop_audit_tiles:
        tw, th = 960, 384
        pad = 16
        header = 28
        grid = Image.new("RGB", (tw * 2 + pad * 3, (th + header) * 2 + pad * 3), (34, 28, 44))
        gdraw = ImageDraw.Draw(grid)
        for idx, (caption, im_bg, horizon_px) in enumerate(backdrop_audit_tiles[:4]):
            col = idx % 2
            row = idx // 2
            ox = pad + col * (tw + pad)
            oy = pad + row * (th + header + pad)
            gdraw.text((ox + 6, oy + 6), caption, fill=(248, 240, 255))
            thumb = im_bg.resize((tw, th), Image.Resampling.LANCZOS)
            grid.paste(thumb, (ox, oy + header))
            guide_y = oy + header + int(round(th * BACKDROP_HORIZON_RATIO))
            gdraw.line([ox, guide_y, ox + tw, guide_y], fill=(255, 56, 96), width=2)
            # Mark horizontal mirror seam locations (~20% and ~80%) with subtle cyan ticks at bottom
            gdraw.line([ox + int(tw * 0.5), oy + header, ox + int(tw * 0.5), oy + header + 14], fill=(96, 224, 255), width=2)

        backdrops_audit_path.parent.mkdir(parents=True, exist_ok=True)
        grid.save(backdrops_audit_path, format="PNG")

    max_bot = max(v["cleanedBotPadPx"] for v in manifest.values())
    print(
        f"SPRITES={len(manifest)} SPRITES_KB={total_out_bytes/1024:.1f} "
        f"BACKDROPS={len(backdrop_manifest)} BACKDROPS_KB={backdrop_bytes/1024:.1f} "
        f"MAX_CLEANED_BOT_PAD={max_bot}px"
    )


if __name__ == "__main__":
    main()
