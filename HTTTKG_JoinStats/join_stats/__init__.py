# -*- coding: utf-8 -*-
"""
Plugin QGIS: Liên kết bảng dữ liệu thuộc tính & Thống kê (Join & Statistics)
Bài tập nhóm môn Hệ thống thông tin không gian.
"""


def classFactory(iface):  # noqa: N802 – tên hàm do QGIS quy định
    from .plugin import JoinStatsPlugin
    return JoinStatsPlugin(iface)
