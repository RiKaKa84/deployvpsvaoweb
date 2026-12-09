# -*- coding: utf-8 -*-
"""Lớp plugin: đăng ký nút trên thanh công cụ và mục trong menu Vector."""
import os

from qgis.PyQt.QtGui import QIcon
from qgis.PyQt.QtWidgets import QAction

MENU = '&Liên kết && Thống kê (HTTTKG)'


class JoinStatsPlugin(object):

    def __init__(self, iface):
        self.iface = iface
        self.plugin_dir = os.path.dirname(__file__)
        self.action = None
        self.dialog = None

    def initGui(self):  # noqa: N802
        icon = QIcon(os.path.join(self.plugin_dir, 'icon.png'))
        self.action = QAction(icon, 'Liên kết bảng thuộc tính && Thống kê…',
                              self.iface.mainWindow())
        self.action.setObjectName('joinStatsAction')
        self.action.setToolTip('Liên kết bảng dữ liệu thuộc tính với lớp không gian, '
                               'xuất bảng kết quả và thống kê báo cáo')
        self.action.triggered.connect(self.run)
        self.iface.addToolBarIcon(self.action)
        self.iface.addPluginToVectorMenu(MENU, self.action)

    def unload(self):
        if self.action:
            self.iface.removePluginVectorMenu(MENU, self.action)
            self.iface.removeToolBarIcon(self.action)
            self.action.deleteLater()
            self.action = None
        if self.dialog is not None:
            self.dialog.close()
            self.dialog.deleteLater()
            self.dialog = None

    def run(self):
        if self.dialog is None:
            from .ui.main_dialog import JoinStatsDialog
            self.dialog = JoinStatsDialog(self.iface, self.iface.mainWindow())
        # Hộp thoại không chặn (modeless) để vẫn thao tác được với bản đồ
        self.dialog.show()
        self.dialog.raise_()
        self.dialog.activateWindow()
