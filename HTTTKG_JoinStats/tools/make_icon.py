# -*- coding: utf-8 -*-
"""Vẽ biểu tượng icon.png (64x64) cho plugin bằng matplotlib."""
import os

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Polygon, Rectangle, FancyBboxPatch  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'join_stats', 'icon.png')

fig = plt.figure(figsize=(1, 1), dpi=64)
ax = fig.add_axes([0, 0, 1, 1])
ax.set_xlim(0, 64)
ax.set_ylim(0, 64)
ax.axis('off')
# bản đồ (đa giác)
ax.add_patch(Polygon([[3, 30], [16, 40], [30, 34], [28, 16], [12, 10], [4, 18]],
                     closed=True, fc='#8fd18f', ec='#2e7d32', lw=1.5))
ax.add_patch(Polygon([[16, 40], [30, 34], [34, 52], [18, 58], [8, 48]],
                     closed=True, fc='#c5e1a5', ec='#2e7d32', lw=1.5))
# bảng
ax.add_patch(FancyBboxPatch((30, 4), 30, 26, boxstyle='round,pad=0,rounding_size=2',
                            fc='white', ec='#1565c0', lw=1.5))
for y in (11, 17, 23):
    ax.plot([30, 60], [y, y], color='#1565c0', lw=0.8)
ax.plot([40, 40], [4, 30], color='#1565c0', lw=0.8)
# biểu đồ cột
for x, h, c in ((38, 14, '#ef6c00'), (46, 22, '#d84315'), (54, 30, '#b71c1c')):
    ax.add_patch(Rectangle((x, 33), 6, h, fc=c, ec='none'))
# mũi tên liên kết
ax.annotate('', xy=(32, 22), xytext=(22, 26),
            arrowprops=dict(arrowstyle='->', color='#0d47a1', lw=2))
fig.savefig(OUT, transparent=True)
print('Đã tạo', os.path.abspath(OUT))
