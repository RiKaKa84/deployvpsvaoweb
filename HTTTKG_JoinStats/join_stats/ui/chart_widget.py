# -*- coding: utf-8 -*-
"""Widget vẽ biểu đồ thống kê.

Ưu tiên dùng matplotlib (có sẵn trong bản cài QGIS cho Windows/OSGeo4W).
Nếu không có matplotlib, dùng biểu đồ cột đơn giản vẽ bằng QPainter.
"""
from qgis.PyQt.QtCore import Qt, QRectF
from qgis.PyQt.QtGui import QColor, QPainter, QPen, QFont
from qgis.PyQt.QtWidgets import QVBoxLayout, QWidget, QSizePolicy

try:
    from matplotlib.figure import Figure
    try:
        from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg as FigureCanvas
    except ImportError:
        from matplotlib.backends.backend_qt5agg import FigureCanvasQTAgg as FigureCanvas
    HAS_MPL = True
except Exception:  # pragma: no cover
    HAS_MPL = False

CHART_TYPES = [
    ('bar', 'Biểu đồ cột'),
    ('barh', 'Biểu đồ thanh ngang'),
    ('pie', 'Biểu đồ tròn (cơ cấu %)'),
    ('line', 'Biểu đồ đường'),
]

PALETTE = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b',
           '#e377c2', '#7f7f7f', '#bcbd22', '#17becf']


def _short(label, n=22):
    label = str(label)
    return label if len(label) <= n else label[:n - 1] + '…'


class _FallbackChart(QWidget):
    """Biểu đồ cột vẽ bằng QPainter khi không có matplotlib."""

    def __init__(self, parent=None):
        super(_FallbackChart, self).__init__(parent)
        self.labels, self.values, self.title = [], [], ''
        self.setMinimumHeight(260)

    def set_data(self, labels, values, title=''):
        self.labels, self.values, self.title = labels, values, title
        self.update()

    def paintEvent(self, _event):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        p.fillRect(self.rect(), Qt.white)
        w, h = self.width(), self.height()
        p.setFont(QFont('Arial', 10, QFont.Bold))
        p.drawText(QRectF(0, 4, w, 20), Qt.AlignCenter, self.title)
        if not self.values:
            return
        left, right, top, bottom = 60, 10, 30, 70
        vmax = max(max(self.values), 0) or 1.0
        vmin = min(min(self.values), 0)
        span = (vmax - vmin) or 1.0
        n = len(self.values)
        bw = (w - left - right) / float(n)
        y0 = top + (h - top - bottom) * vmax / span
        p.setPen(QPen(Qt.black))
        p.drawLine(left, int(y0), w - right, int(y0))
        p.setFont(QFont('Arial', 8))
        for i, (lab, v) in enumerate(zip(self.labels, self.values)):
            bh = (h - top - bottom) * abs(v) / span
            x = left + i * bw + bw * 0.15
            y = y0 - bh if v >= 0 else y0
            p.fillRect(QRectF(x, y, bw * 0.7, bh), QColor(PALETTE[i % len(PALETTE)]))
            p.save()
            p.translate(x + bw * 0.35, h - bottom + 5)
            p.rotate(45)
            p.drawText(0, 10, _short(lab, 16))
            p.restore()
            p.drawText(QRectF(x - 10, y - 15, bw * 0.7 + 20, 14), Qt.AlignCenter,
                       '{:,.0f}'.format(v))


class ChartWidget(QWidget):
    def __init__(self, parent=None):
        super(ChartWidget, self).__init__(parent)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(0, 0, 0, 0)
        if HAS_MPL:
            self.figure = Figure(figsize=(6, 4), dpi=100, tight_layout=True)
            self.canvas = FigureCanvas(self.figure)
            self.canvas.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Expanding)
            lay.addWidget(self.canvas)
        else:
            self.canvas = _FallbackChart(self)
            lay.addWidget(self.canvas)

    def clear(self):
        if HAS_MPL:
            self.figure.clear()
            self.canvas.draw_idle()
        else:
            self.canvas.set_data([], [], '')

    def plot(self, labels, values, kind='bar', title='', xlabel='', ylabel='',
             show_values=True):
        if not HAS_MPL:
            self.canvas.set_data(labels, values, title)
            return
        fig = self.figure
        fig.clear()
        ax = fig.add_subplot(111)
        colors = [PALETTE[i % len(PALETTE)] for i in range(len(values))]
        short = [_short(l) for l in labels]
        if kind == 'pie':
            pairs = [(l, v) for l, v in zip(short, values) if v and v > 0]
            if not pairs:
                ax.text(0.5, 0.5, 'Không có giá trị dương để vẽ biểu đồ tròn',
                        ha='center', va='center')
            else:
                ls, vs = zip(*pairs)
                ax.pie(vs, labels=ls, autopct='%1.1f%%' if show_values else None,
                       startangle=90, colors=colors[:len(vs)],
                       textprops={'fontsize': 8})
                ax.axis('equal')
        elif kind == 'barh':
            y = list(range(len(values)))
            bars = ax.barh(y, values, color=colors)
            ax.set_yticks(y)
            ax.set_yticklabels(short, fontsize=8)
            ax.invert_yaxis()
            ax.set_xlabel(ylabel)
            ax.set_ylabel(xlabel)
            ax.grid(axis='x', alpha=0.3)
            if show_values:
                self._annotate(ax, bars, horizontal=True)
        elif kind == 'line':
            x = list(range(len(values)))
            ax.plot(x, values, marker='o', color=PALETTE[0])
            ax.set_xticks(x)
            ax.set_xticklabels(short, rotation=45, ha='right', fontsize=8)
            ax.set_xlabel(xlabel)
            ax.set_ylabel(ylabel)
            ax.grid(alpha=0.3)
            if show_values:
                for xi, v in zip(x, values):
                    ax.annotate(self._fmt(v), (xi, v), textcoords='offset points',
                                xytext=(0, 5), ha='center', fontsize=7)
        else:
            x = list(range(len(values)))
            bars = ax.bar(x, values, color=colors)
            ax.set_xticks(x)
            ax.set_xticklabels(short, rotation=45, ha='right', fontsize=8)
            ax.set_xlabel(xlabel)
            ax.set_ylabel(ylabel)
            ax.grid(axis='y', alpha=0.3)
            if show_values:
                self._annotate(ax, bars)
        ax.set_title(title, fontsize=10, fontweight='bold')
        if kind != 'pie':
            try:
                from matplotlib.ticker import FuncFormatter
                fmt = FuncFormatter(lambda v, _p: '{:,.0f}'.format(v) if abs(v) >= 100
                                    else '{:,.2f}'.format(v))
                (ax.xaxis if kind == 'barh' else ax.yaxis).set_major_formatter(fmt)
            except Exception:
                pass
        self.canvas.draw_idle()

    @staticmethod
    def _fmt(v):
        if v is None:
            return ''
        return '{:,.0f}'.format(v) if abs(v) >= 100 or float(v).is_integer() \
            else '{:,.2f}'.format(v)

    def _annotate(self, ax, bars, horizontal=False):
        for b in bars:
            if horizontal:
                v = b.get_width()
                ax.annotate(self._fmt(v), (v, b.get_y() + b.get_height() / 2),
                            xytext=(3, 0), textcoords='offset points', va='center',
                            fontsize=7)
            else:
                v = b.get_height()
                ax.annotate(self._fmt(v), (b.get_x() + b.get_width() / 2, v),
                            xytext=(0, 3), textcoords='offset points', ha='center',
                            fontsize=7)

    def save(self, path):
        if HAS_MPL:
            self.figure.savefig(path, dpi=150)
        else:
            self.canvas.grab().save(path)
        return path
