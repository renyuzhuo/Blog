#!/usr/bin/env python3
"""Compatibility entry point for updating just the WeChat feed."""
from pathlib import Path
from subprocess import run


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    run(["node", "scripts/sync.js", "--wechat-only"], cwd=root, check=True)
