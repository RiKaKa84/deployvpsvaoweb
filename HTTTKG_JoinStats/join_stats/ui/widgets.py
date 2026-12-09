# -*- coding: utf-8 -*-
"""Các widget dùng chung: danh sách có ô chọn, bảng hiển thị dữ liệu."""
from qgis.PyQt.QtCore import Qt
from qgis.PyQt.QtGui import QBrush, QColor, QFont
from qgis.PyQt.QtWidgets import (QAbstractItemView, QHBoxLayout, QHeaderView, QLabel,
                                 QListWidget, QListWidgetItem, QPushButton, QTableWidget,
                                 QTableWidgetItem, QVBoxLayout, QWidget)


def format_value(v, decimals=2):
    if v is None:
        return 'NULL'
    if isinstance(v, bool):
        return str(v)
    if isinstance(v, int):
        return '{:,}'.format(v)
    if isinstance(v, float):
        if v.is_integer() and abs(v) < 1e15:
            return '{:,.0f}'.format(v)
        return '{:,.{}f}'.format(v, decimals)
    return str(v)


class CheckableList(QWidget):
    """Danh sách mục có ô đánh dấu + nút Chọn tất cả / Bỏ chọn."""

    def __init__(self, title='', parent=None):
        super(CheckableList, self).__init__(parent)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(0, 0, 0, 0)
        if title:
            lbl = QLabel('<b>{}</b>'.format(title))
            lay.addWidget(lbl)
        self.list = QListWidget()
        self.list.setSelectionMode(QAbstractItemView.ExtendedSelection)
        lay.addWidget(self.list)
        row = QHBoxLayout()
        self.btnAll = QPushButton('Chọn tất cả')
        self.btnNone = QPushButton('Bỏ chọn')
        self.btnInvert = QPushButton('Đảo chọn')
        for b in (self.btnAll, self.btnNone, self.btnInvert):
            row.addWidget(b)
        row.addStretch()
        lay.addLayout(row)
        self.btnAll.clicked.connect(lambda: self.set_all(True))
        self.btnNone.clicked.connect(lambda: self.set_all(False))
        self.btnInvert.clicked.connect(self.invert)

    def set_items(self, items, checked=True, unchecked=()):
        """items: list[str] hoặc list[(key, label)]."""
        self.list.clear()
        for it in items:
            key, label = (it, it) if isinstance(it, str) else it
            item = QListWidgetItem(label)
            item.setData(Qt.UserRole, key)
            item.setFlags(item.flags() | Qt.ItemIsUserCheckable)
            state = checked and key not in unchecked
            item.setCheckState(Qt.Checked if state else Qt.Unchecked)
            self.list.addItem(item)

    def set_checked(self, keys):
        keys = set(keys)
        for i in range(self.list.count()):
            it = self.list.item(i)
            it.setCheckState(Qt.Checked if it.data(Qt.UserRole) in keys else Qt.Unchecked)

    def set_all(self, state):
        for i in range(self.list.count()):
            self.list.item(i).setCheckState(Qt.Checked if state else Qt.Unchecked)

    def invert(self):
        for i in range(self.list.count()):
            it = self.list.item(i)
            it.setCheckState(Qt.Unchecked if it.checkState() == Qt.Checked else Qt.Checked)

    def checked_keys(self):
        return [self.list.item(i).data(Qt.UserRole) for i in range(self.list.count())
                if self.list.item(i).checkState() == Qt.Checked]


class DataTable(QTableWidget):
    """Bảng chỉ đọc, hiển thị danh sách dòng."""

    def __init__(self, parent=None):
        super(DataTable, self).__init__(parent)
        self.setEditTriggers(QAbstractItemView.NoEditTriggers)
        self.setAlternatingRowColors(True)
        self.setSelectionBehavior(QAbstractItemView.SelectRows)
        self.horizontalHeader().setSectionResizeMode(QHeaderView.Interactive)
        self.horizontalHeader().setStretchLastSection(True)
        self.verticalHeader().setDefaultSectionSize(22)

    def fill(self, headers, rows, highlight_last=False, unmatched_flags=None, decimals=2):
        self.setSortingEnabled(False)
        self.clear()
        self.setColumnCount(len(headers))
        self.setRowCount(len(rows))
        self.setHorizontalHeaderLabels([str(h) for h in headers])
        bold = QFont()
        bold.setBold(True)
        warn = QBrush(QColor(255, 235, 230))
        total = QBrush(QColor(225, 240, 255))
        for r, row in enumerate(rows):
            for c, v in enumerate(row):
                item = QTableWidgetItem(format_value(v, decimals))
                if isinstance(v, (int, float)) and not isinstance(v, bool):
                    try:
                        align_flag = Qt.AlignRight | Qt.AlignVCenter
                    except TypeError:
                        align_flag = int(Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignVCenter)
                    item.setTextAlignment(align_flag)
                    item.setData(Qt.UserRole, v)
                if v is None:
                    item.setForeground(QBrush(QColor(150, 150, 150)))
                if highlight_last and r == len(rows) - 1:
                    item.setFont(bold)
                    item.setBackground(total)
                elif unmatched_flags is not None and r < len(unmatched_flags) \
                        and not unmatched_flags[r]:
                    item.setBackground(warn)
                self.setItem(r, c, item)
        self.resizeColumnsToContents()
        for c in range(self.columnCount()):
            if self.columnWidth(c) > 260:
                self.setColumnWidth(c, 260)
