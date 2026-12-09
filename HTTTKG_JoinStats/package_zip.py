# -*- coding: utf-8 -*-
"""Đóng gói plugin thành tệp zip để cài đặt qua 'Install from ZIP' trong QGIS."""
import os
import zipfile

BASE = os.path.dirname(os.path.abspath(__file__))
PLUGIN_DIR = os.path.join(BASE, 'join_stats')
ZIP_OUT = os.path.join(BASE, 'join_stats.zip')

EXCLUDE_EXTS = {'.pyc', '.pyo'}
EXCLUDE_DIRS = {'__pycache__', '.git', '.vscode', '.idea'}

def package():
    with zipfile.ZipFile(ZIP_OUT, 'w', zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(PLUGIN_DIR):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            for f in files:
                ext = os.path.splitext(f)[1].lower()
                if ext in EXCLUDE_EXTS:
                    continue
                full_path = os.path.join(root, f)
                rel_path = os.path.relpath(full_path, BASE)
                zf.write(full_path, rel_path)
    print("Da tao goi cai dat:", ZIP_OUT)
    print("Dung luong: {:.1f} KB".format(os.path.getsize(ZIP_OUT) / 1024.0))

if __name__ == '__main__':
    package()
