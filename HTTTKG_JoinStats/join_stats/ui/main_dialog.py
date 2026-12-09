# -*- coding: utf-8 -*-
"""
Hộp thoại chính của plugin "Liên kết bảng thuộc tính & Thống kê".

Gồm 4 thẻ (tab) tương ứng quy trình:
    1. Dữ liệu   – chọn lớp không gian (vector) và bảng dữ liệu thuộc tính
    2. Liên kết  – chọn trường liên kết, kiểu liên kết, kiểm tra khớp khóa
    3. Xuất kết quả – chọn trường cần xuất, định dạng, đường dẫn/tên tệp
    4. Thống kê  – chọn trường số liệu, trường danh mục, hàm thống kê;
                   hiển thị bảng tổng hợp, biểu đồ và kiểm tra kết quả
"""
import os
import traceback

from qgis.PyQt.QtCore import Qt, QUrl
from qgis.PyQt.QtGui import QDesktopServices, QFont
from qgis.PyQt.QtWidgets import (QApplication, QButtonGroup, QCheckBox, QComboBox, QDialog,
                                 QFileDialog, QFormLayout, QGridLayout, QGroupBox,
                                 QHBoxLayout, QLabel, QLineEdit, QMessageBox,
                                 QPlainTextEdit, QPushButton, QRadioButton, QSpinBox,
                                 QSplitter, QTabWidget, QVBoxLayout, QWidget,
                                 QDialogButtonBox, QSizePolicy)
from qgis.core import (Qgis, QgsFieldProxyModel, QgsMapLayerProxyModel, QgsProject,
                       QgsSettings)
from qgis.gui import QgsFieldComboBox, QgsMapLayerComboBox, QgsMessageBar

from .. import qgis_utils as qu
from ..core import join_engine as je
from ..core import stats_engine as se
from .chart_widget import CHART_TYPES, ChartWidget, HAS_MPL
from .widgets import CheckableList, DataTable

SETTINGS_KEY = 'join_stats/'
MONO = QFont('Consolas')
MONO.setStyleHint(QFont.Monospace)


class JoinStatsDialog(QDialog):

    def __init__(self, iface, parent=None):
        super(JoinStatsDialog, self).__init__(parent)
        self.iface = iface
        self.file_table_layer = None   # bảng đọc từ tệp (chưa thêm vào project)
        self.result_layer = None       # lớp kết quả liên kết gần nhất
        self.result_counter = 0
        self.last_report = None
        self.stats_result = None
        self.stats_inputs = None       # (cats, vals, category_fields, value_field)
        self.setWindowTitle('Liên kết bảng thuộc tính & Thống kê – Hệ thống thông tin không gian')
        self.setWindowFlags(self.windowFlags() | Qt.WindowMaximizeButtonHint)
        self.resize(1150, 800)
        self._build_ui()
        self._connect_signals()
        self._restore_settings()
        self._on_target_changed()
        self._on_table_source_changed()
        self._on_format_changed()
        self._on_stats_source_changed()

    # ==================================================================
    # Xây dựng giao diện
    # ==================================================================
    def _build_ui(self):
        root = QVBoxLayout(self)
        self.bar = QgsMessageBar(self)
        self.bar.setSizePolicy(QSizePolicy.Minimum, QSizePolicy.Fixed)
        root.addWidget(self.bar)
        self.tabs = QTabWidget()
        root.addWidget(self.tabs)
        self.tabs.addTab(self._build_tab_data(), '① Dữ liệu')
        self.tabs.addTab(self._build_tab_join(), '② Liên kết')
        self.tabs.addTab(self._build_tab_export(), '③ Trường & Xuất kết quả')
        self.tabs.addTab(self._build_tab_stats(), '④ Thống kê & Biểu đồ')
        buttons = QDialogButtonBox(QDialogButtonBox.Close | QDialogButtonBox.Help)
        buttons.rejected.connect(self.close)
        buttons.helpRequested.connect(self._show_help)
        root.addWidget(buttons)

    # ---------------- Tab 1: Dữ liệu ----------------
    def _build_tab_data(self):
        w = QWidget()
        lay = QVBoxLayout(w)

        g1 = QGroupBox('Lớp dữ liệu không gian (vector) – ví dụ: ranh giới phường/xã, '
                       'phân vùng quản lý điện lực')
        f1 = QGridLayout(g1)
        self.cbTarget = QgsMapLayerComboBox()
        self.cbTarget.setFilters(QgsMapLayerProxyModel.HasGeometry)
        self.btnOpenTargetFile = QPushButton('Mở tệp vector…')
        self.btnOpenTargetTable = QPushButton('Xem bảng thuộc tính')
        self.chkSelectedOnly = QCheckBox('Chỉ dùng các đối tượng đang được chọn trên bản đồ')
        self.lblTargetInfo = QLabel()
        self.lblTargetInfo.setStyleSheet('color:#555')
        f1.addWidget(QLabel('Lớp không gian:'), 0, 0)
        f1.addWidget(self.cbTarget, 0, 1)
        f1.addWidget(self.btnOpenTargetFile, 0, 2)
        f1.addWidget(self.btnOpenTargetTable, 0, 3)
        f1.addWidget(self.chkSelectedOnly, 1, 1, 1, 3)
        f1.addWidget(self.lblTargetInfo, 2, 1, 1, 3)
        f1.setColumnStretch(1, 1)
        lay.addWidget(g1)

        g2 = QGroupBox('Bảng dữ liệu thuộc tính – ví dụ: dân số 2025, tài sản lưới điện '
                       'theo đơn vị quản lý')
        f2 = QGridLayout(g2)
        self.rbTableLayer = QRadioButton('Bảng/lớp đã mở trong QGIS:')
        self.rbTableFile = QRadioButton('Đọc từ tệp (CSV, XLSX, XLS, ODS, DBF):')
        grp = QButtonGroup(self)
        grp.addButton(self.rbTableLayer)
        grp.addButton(self.rbTableFile)
        self.rbTableFile.setChecked(True)
        self.cbTable = QgsMapLayerComboBox()
        self.cbTable.setFilters(QgsMapLayerProxyModel.VectorLayer)
        self.leTableFile = QLineEdit()
        self.leTableFile.setPlaceholderText('Đường dẫn tệp bảng dữ liệu…')
        self.btnBrowseTable = QPushButton('Chọn tệp…')
        self.cbSheet = QComboBox()
        self.cbSheet.setMinimumWidth(140)
        self.cbEncoding = QComboBox()
        self.cbEncoding.addItems(['UTF-8', 'UTF-16', 'windows-1258', 'windows-1252', 'System'])
        self.btnLoadTable = QPushButton('Đọc bảng')
        self.btnLoadTable.setStyleSheet('font-weight:bold')
        self.chkAddTable = QCheckBox('Thêm bảng vào dự án QGIS sau khi đọc')
        f2.addWidget(self.rbTableLayer, 0, 0)
        f2.addWidget(self.cbTable, 0, 1, 1, 5)
        f2.addWidget(self.rbTableFile, 1, 0)
        f2.addWidget(self.leTableFile, 1, 1)
        f2.addWidget(self.btnBrowseTable, 1, 2)
        f2.addWidget(QLabel('Sheet:'), 1, 3)
        f2.addWidget(self.cbSheet, 1, 4)
        f2.addWidget(self.btnLoadTable, 1, 5)
        f2.addWidget(QLabel('Mã hóa ký tự (CSV/DBF):'), 2, 0)
        f2.addWidget(self.cbEncoding, 2, 1)
        f2.addWidget(self.chkAddTable, 2, 2, 1, 4)
        f2.setColumnStretch(1, 1)
        lay.addWidget(g2)

        g3 = QGroupBox('Xem trước bảng dữ liệu thuộc tính (tối đa 200 dòng)')
        v3 = QVBoxLayout(g3)
        self.lblTableInfo = QLabel()
        self.lblTableInfo.setStyleSheet('color:#555')
        self.tblPreview = DataTable()
        v3.addWidget(self.lblTableInfo)
        v3.addWidget(self.tblPreview)
        lay.addWidget(g3, 1)

        nav = QHBoxLayout()
        nav.addStretch()
        self.btnNext1 = QPushButton('Tiếp: Chọn trường liên kết ▶')
        nav.addWidget(self.btnNext1)
        lay.addLayout(nav)
        return w

    # ---------------- Tab 2: Liên kết ----------------
    def _build_tab_join(self):
        w = QWidget()
        lay = QVBoxLayout(w)
        g = QGroupBox('Trường liên kết (khóa)')
        f = QGridLayout(g)
        self.cbTargetKey = QgsFieldComboBox()
        self.cbTableKey = QgsFieldComboBox()
        self.btnSuggest = QPushButton('Gợi ý trường liên kết tự động')
        self.lblTargetKeyLayer = QLabel()
        self.lblTableKeyLayer = QLabel()
        f.addWidget(QLabel('Trường của lớp không gian:'), 0, 0)
        f.addWidget(self.cbTargetKey, 0, 1)
        f.addWidget(self.lblTargetKeyLayer, 0, 2)
        f.addWidget(QLabel('Trường của bảng thuộc tính:'), 1, 0)
        f.addWidget(self.cbTableKey, 1, 1)
        f.addWidget(self.lblTableKeyLayer, 1, 2)
        f.addWidget(self.btnSuggest, 2, 1)
        f.setColumnStretch(1, 1)
        lay.addWidget(g)

        g2 = QGroupBox('Tùy chọn liên kết')
        f2 = QGridLayout(g2)
        self.cbHow = QComboBox()
        self.cbHow.addItem('Left join – giữ tất cả đối tượng không gian', je.HOW_LEFT)
        self.cbHow.addItem('Inner join – chỉ giữ đối tượng có dữ liệu khớp', je.HOW_INNER)
        self.cbRelation = QComboBox()
        self.cbRelation.addItem('1 – 1: mỗi đối tượng lấy dòng khớp đầu tiên', je.REL_ONE_TO_ONE)
        self.cbRelation.addItem('1 – n: mỗi dòng khớp tạo một bản ghi '
                                '(vd. nhiều tài sản / một vùng)', je.REL_ONE_TO_MANY)
        self.chkCase = QCheckBox('Không phân biệt chữ hoa/thường')
        self.chkCase.setChecked(True)
        self.chkTrim = QCheckBox('Bỏ khoảng trắng đầu/cuối')
        self.chkTrim.setChecked(True)
        self.chkNumeric = QCheckBox('Chuẩn hóa mã số (007 = 7 = 7.0)')
        self.chkNumeric.setChecked(True)
        self.chkAccent = QCheckBox('Không phân biệt dấu tiếng Việt (Đống Đa = Dong Da)')
        f2.addWidget(QLabel('Kiểu liên kết:'), 0, 0)
        f2.addWidget(self.cbHow, 0, 1)
        f2.addWidget(QLabel('Quan hệ:'), 1, 0)
        f2.addWidget(self.cbRelation, 1, 1)
        f2.addWidget(self.chkCase, 2, 0)
        f2.addWidget(self.chkTrim, 2, 1)
        f2.addWidget(self.chkNumeric, 3, 0)
        f2.addWidget(self.chkAccent, 3, 1)
        f2.setColumnStretch(1, 1)
        lay.addWidget(g2)

        g3 = QGroupBox('Kiểm tra khớp khóa')
        v3 = QVBoxLayout(g3)
        self.btnCheckJoin = QPushButton('Kiểm tra khớp khóa')
        self.btnCheckJoin.setStyleSheet('font-weight:bold')
        self.txtJoinReport = QPlainTextEdit()
        self.txtJoinReport.setReadOnly(True)
        self.txtJoinReport.setFont(MONO)
        h = QHBoxLayout()
        h.addWidget(self.btnCheckJoin)
        h.addStretch()
        v3.addLayout(h)
        v3.addWidget(self.txtJoinReport)
        lay.addWidget(g3, 1)

        nav = QHBoxLayout()
        self.btnPrev2 = QPushButton('◀ Quay lại')
        self.btnNext2 = QPushButton('Tiếp: Chọn trường & xuất kết quả ▶')
        nav.addWidget(self.btnPrev2)
        nav.addStretch()
        nav.addWidget(self.btnNext2)
        lay.addLayout(nav)
        return w

    # ---------------- Tab 3: Xuất kết quả ----------------
    def _build_tab_export(self):
        w = QWidget()
        lay = QVBoxLayout(w)
        g = QGroupBox('Chọn các trường thuộc tính đưa vào bảng kết quả')
        h = QHBoxLayout(g)
        self.lstTargetFields = CheckableList('Trường của lớp không gian')
        self.lstTableFields = CheckableList('Trường của bảng thuộc tính (liên kết)')
        h.addWidget(self.lstTargetFields)
        h.addWidget(self.lstTableFields)
        lay.addWidget(g, 1)

        g2 = QGroupBox('Tệp kết quả')
        f2 = QGridLayout(g2)
        self.lePrefix = QLineEdit()
        self.lePrefix.setPlaceholderText('vd: ds_  (để trống nếu không cần)')
        self.lePrefix.setMaximumWidth(220)
        self.chkMatchField = QCheckBox('Thêm trường trạng thái khớp "{}" (1 = khớp, '
                                       '0 = không khớp)'.format(qu.MATCH_FIELD))
        self.chkMatchField.setChecked(True)
        self.cbFormat = QComboBox()
        for drv, info in qu.FORMATS.items():
            self.cbFormat.addItem(info['label'], drv)
        self.leOutput = QLineEdit()
        self.leOutput.setPlaceholderText('Đường dẫn và tên tệp kết quả…')
        self.btnBrowseOut = QPushButton('Chọn…')
        self.chkAddResult = QCheckBox('Thêm lớp kết quả vào bản đồ')
        self.chkAddResult.setChecked(True)
        self.chkOpenFolder = QCheckBox('Mở thư mục chứa tệp sau khi xuất')
        f2.addWidget(QLabel('Tiền tố tên trường liên kết:'), 0, 0)
        f2.addWidget(self.lePrefix, 0, 1)
        f2.addWidget(self.chkMatchField, 0, 2, 1, 2)
        f2.addWidget(QLabel('Định dạng:'), 1, 0)
        f2.addWidget(self.cbFormat, 1, 1, 1, 3)
        f2.addWidget(QLabel('Đường dẫn & tên tệp:'), 2, 0)
        f2.addWidget(self.leOutput, 2, 1, 1, 2)
        f2.addWidget(self.btnBrowseOut, 2, 3)
        f2.addWidget(self.chkAddResult, 3, 1)
        f2.addWidget(self.chkOpenFolder, 3, 2)
        f2.setColumnStretch(2, 1)
        lay.addWidget(g2)

        h2 = QHBoxLayout()
        self.btnPrev3 = QPushButton('◀ Quay lại')
        self.btnJoinOnly = QPushButton('Liên kết (tạo lớp tạm)')
        self.btnJoinExport = QPushButton('Liên kết && Xuất tệp')
        self.btnJoinExport.setStyleSheet('font-weight:bold')
        self.btnToStats = QPushButton('Tiếp: Thống kê ▶')
        h2.addWidget(self.btnPrev3)
        h2.addStretch()
        h2.addWidget(self.btnJoinOnly)
        h2.addWidget(self.btnJoinExport)
        h2.addWidget(self.btnToStats)
        lay.addLayout(h2)

        g3 = QGroupBox('Bảng dữ liệu kết quả (dòng tô hồng = không khớp; tối đa 500 dòng)')
        v3 = QVBoxLayout(g3)
        self.lblResultInfo = QLabel()
        self.lblResultInfo.setTextInteractionFlags(Qt.TextBrowserInteraction)
        self.lblResultInfo.setOpenExternalLinks(True)
        self.tblResult = DataTable()
        v3.addWidget(self.lblResultInfo)
        v3.addWidget(self.tblResult)
        lay.addWidget(g3, 2)
        return w

    # ---------------- Tab 4: Thống kê ----------------
    def _build_tab_stats(self):
        w = QWidget()
        lay = QVBoxLayout(w)
        g = QGroupBox('Thiết lập thống kê')
        f = QGridLayout(g)
        self.rbStatsResult = QRadioButton('Kết quả liên kết vừa tạo')
        self.rbStatsLayer = QRadioButton('Lớp/bảng trong QGIS:')
        grp = QButtonGroup(self)
        grp.addButton(self.rbStatsResult)
        grp.addButton(self.rbStatsLayer)
        self.rbStatsResult.setChecked(True)
        self.cbStatsLayer = QgsMapLayerComboBox()
        self.cbStatsLayer.setFilters(QgsMapLayerProxyModel.VectorLayer)
        self.chkStatsSelected = QCheckBox('Chỉ bản ghi đang chọn')

        self.cbCategory = QgsFieldComboBox()
        self.cbCategory2 = QgsFieldComboBox()
        self.cbCategory2.setAllowEmptyFieldName(True)
        self.cbValue = QgsFieldComboBox()
        self.cbValue.setAllowEmptyFieldName(True)
        self.cbValue.setFilters(QgsFieldProxyModel.Numeric)
        self.chkAllFields = QCheckBox('Hiện cả trường không phải số')

        self.lstFunctions = CheckableList()
        self.lstFunctions.set_items(list(se.FUNCTIONS.items()), checked=False)
        self.lstFunctions.set_checked(['count', 'sum', 'mean', 'percent'])
        self.lstFunctions.setMaximumHeight(170)

        self.cbSort = QComboBox()
        self.chkDesc = QCheckBox('Giảm dần')
        self.chkNullCat = QCheckBox('Gộp bản ghi thiếu danh mục vào nhóm "{}"'
                                    .format(se.NULL_CATEGORY))
        self.chkNullCat.setChecked(True)

        f.addWidget(QLabel('Nguồn dữ liệu:'), 0, 0)
        f.addWidget(self.rbStatsResult, 0, 1)
        f.addWidget(self.rbStatsLayer, 0, 2)
        f.addWidget(self.cbStatsLayer, 0, 3)
        f.addWidget(self.chkStatsSelected, 0, 4)
        f.addWidget(QLabel('Trường danh mục thống kê:'), 1, 0)
        f.addWidget(self.cbCategory, 1, 1, 1, 2)
        f.addWidget(QLabel('Danh mục phụ (tùy chọn):'), 1, 3)
        f.addWidget(self.cbCategory2, 1, 4)
        f.addWidget(QLabel('Trường số liệu cần thống kê:'), 2, 0)
        f.addWidget(self.cbValue, 2, 1, 1, 2)
        f.addWidget(self.chkAllFields, 2, 3, 1, 2)
        f.addWidget(QLabel('Hàm thống kê:'), 3, 0, Qt.AlignTop)
        f.addWidget(self.lstFunctions, 3, 1, 3, 2)
        f.addWidget(QLabel('Sắp xếp theo:'), 3, 3)
        hs = QHBoxLayout()
        hs.addWidget(self.cbSort, 1)
        hs.addWidget(self.chkDesc)
        f.addLayout(hs, 3, 4)
        f.addWidget(self.chkNullCat, 4, 3, 1, 2)
        hb = QHBoxLayout()
        self.btnCompute = QPushButton('Tính thống kê')
        self.btnCompute.setStyleSheet('font-weight:bold')
        self.btnVerify = QPushButton('Kiểm tra kết quả')
        self.btnExportStats = QPushButton('Xuất bảng thống kê…')
        self.btnStatsMap = QPushButton('Tạo bản đồ thống kê')
        self.btnStatsMap.setToolTip('Gộp hình học theo danh mục và tô màu bản đồ '
                                    'theo kết quả thống kê (bản đồ chuyên đề)')
        for b in (self.btnCompute, self.btnVerify, self.btnExportStats, self.btnStatsMap):
            hb.addWidget(b)
        f.addLayout(hb, 5, 3, 1, 2)
        f.setColumnStretch(1, 1)
        f.setColumnStretch(4, 1)
        lay.addWidget(g)

        split = QSplitter(Qt.Vertical)
        top = QSplitter(Qt.Horizontal)
        left = QWidget()
        vl = QVBoxLayout(left)
        vl.setContentsMargins(0, 0, 0, 0)
        self.lblStatsInfo = QLabel()
        self.lblStatsInfo.setWordWrap(True)
        self.tblStats = DataTable()
        vl.addWidget(QLabel('<b>Bảng tổng hợp</b>'))
        vl.addWidget(self.lblStatsInfo)
        vl.addWidget(self.tblStats)
        top.addWidget(left)

        right = QWidget()
        vr = QVBoxLayout(right)
        vr.setContentsMargins(0, 0, 0, 0)
        hc = QHBoxLayout()
        self.cbChartFunc = QComboBox()
        self.cbChartType = QComboBox()
        for code, label in CHART_TYPES:
            self.cbChartType.addItem(label, code)
        self.spTopN = QSpinBox()
        self.spTopN.setRange(0, 1000)
        self.spTopN.setValue(0)
        self.spTopN.setSpecialValueText('Tất cả')
        self.spTopN.setPrefix('')
        self.spTopN.setToolTip('Chỉ vẽ N nhóm đầu tiên (theo thứ tự sắp xếp)')
        self.chkValueLabels = QCheckBox('Nhãn giá trị')
        self.chkValueLabels.setChecked(True)
        self.btnSaveChart = QPushButton('Lưu ảnh…')
        hc.addWidget(QLabel('Đồ thị:'))
        hc.addWidget(self.cbChartFunc, 1)
        hc.addWidget(self.cbChartType)
        hc.addWidget(QLabel('Số nhóm:'))
        hc.addWidget(self.spTopN)
        hc.addWidget(self.chkValueLabels)
        hc.addWidget(self.btnSaveChart)
        self.chart = ChartWidget()
        vr.addLayout(hc)
        vr.addWidget(self.chart, 1)
        if not HAS_MPL:
            vr.addWidget(QLabel('<i>Không tìm thấy matplotlib – dùng biểu đồ cột đơn giản.</i>'))
        top.addWidget(right)
        top.setSizes([520, 600])
        split.addWidget(top)

        bottom = QWidget()
        vb = QVBoxLayout(bottom)
        vb.setContentsMargins(0, 0, 0, 0)
        vb.addWidget(QLabel('<b>Kiểm tra kết quả</b>'))
        self.txtVerify = QPlainTextEdit()
        self.txtVerify.setReadOnly(True)
        self.txtVerify.setFont(MONO)
        vb.addWidget(self.txtVerify)
        split.addWidget(bottom)
        split.setSizes([480, 160])
        lay.addWidget(split, 1)
        return w

    # ==================================================================
    # Kết nối tín hiệu
    # ==================================================================
    def _connect_signals(self):
        self.cbTarget.layerChanged.connect(self._on_target_changed)
        self.btnOpenTargetFile.clicked.connect(self._open_target_file)
        self.btnOpenTargetTable.clicked.connect(self._open_target_table)
        self.rbTableLayer.toggled.connect(self._on_table_source_changed)
        self.cbTable.layerChanged.connect(self._on_table_source_changed)
        self.btnBrowseTable.clicked.connect(self._browse_table)
        self.btnLoadTable.clicked.connect(self._load_table_file)
        self.leTableFile.editingFinished.connect(self._refresh_sheets)
        self.btnNext1.clicked.connect(lambda: self.tabs.setCurrentIndex(1))

        self.btnSuggest.clicked.connect(self._suggest_keys)
        self.btnCheckJoin.clicked.connect(self._check_join)
        self.cbTableKey.fieldChanged.connect(self._on_table_key_changed)
        self.btnPrev2.clicked.connect(lambda: self.tabs.setCurrentIndex(0))
        self.btnNext2.clicked.connect(lambda: self.tabs.setCurrentIndex(2))

        self.cbFormat.currentIndexChanged.connect(self._on_format_changed)
        self.btnBrowseOut.clicked.connect(self._browse_output)
        self.btnJoinOnly.clicked.connect(lambda: self._run_join(export=False))
        self.btnJoinExport.clicked.connect(lambda: self._run_join(export=True))
        self.btnPrev3.clicked.connect(lambda: self.tabs.setCurrentIndex(1))
        self.btnToStats.clicked.connect(lambda: self.tabs.setCurrentIndex(3))

        self.rbStatsResult.toggled.connect(self._on_stats_source_changed)
        self.cbStatsLayer.layerChanged.connect(self._on_stats_source_changed)
        self.chkAllFields.toggled.connect(self._on_all_fields_toggled)
        self.lstFunctions.list.itemChanged.connect(self._refresh_sort_combo)
        self.btnCompute.clicked.connect(self._compute_stats)
        self.btnVerify.clicked.connect(self._verify_stats)
        self.btnExportStats.clicked.connect(self._export_stats)
        self.btnStatsMap.clicked.connect(self._make_stats_map)
        self.cbChartFunc.currentIndexChanged.connect(self._draw_chart)
        self.cbChartType.currentIndexChanged.connect(self._draw_chart)
        self.spTopN.valueChanged.connect(self._draw_chart)
        self.chkValueLabels.toggled.connect(self._draw_chart)
        self.btnSaveChart.clicked.connect(self._save_chart)
        self._refresh_sort_combo()

    # ==================================================================
    # Tiện ích
    # ==================================================================
    def msg(self, text, level=Qgis.Info, duration=6):
        self.bar.pushMessage('', text, level=level, duration=duration)

    def error(self, text, exc=None):
        if exc is not None:
            text = '{}: {}'.format(text, exc)
            traceback.print_exc()
        self.bar.pushMessage('Lỗi', text, level=Qgis.Critical, duration=10)

    def _settings(self):
        return QgsSettings()

    def _restore_settings(self):
        s = self._settings()
        self.leOutput.setText(s.value(SETTINGS_KEY + 'output', ''))
        self.leTableFile.setText(s.value(SETTINGS_KEY + 'table_file', ''))
        idx = self.cbFormat.findData(s.value(SETTINGS_KEY + 'format', 'XLSX'))
        if idx >= 0:
            self.cbFormat.setCurrentIndex(idx)
        if self.leTableFile.text():
            self._refresh_sheets()

    def _save_settings(self):
        s = self._settings()
        s.setValue(SETTINGS_KEY + 'output', self.leOutput.text())
        s.setValue(SETTINGS_KEY + 'table_file', self.leTableFile.text())
        s.setValue(SETTINGS_KEY + 'format', self.cbFormat.currentData())

    def closeEvent(self, event):
        self._save_settings()
        super(JoinStatsDialog, self).closeEvent(event)

    def target_layer(self):
        lyr = self.cbTarget.currentLayer()
        return lyr if qu.is_alive(lyr) else None

    def table_layer(self):
        if self.rbTableLayer.isChecked():
            lyr = self.cbTable.currentLayer()
        else:
            lyr = self.file_table_layer
        return lyr if qu.is_alive(lyr) else None

    def key_options(self):
        return {
            'case_sensitive': not self.chkCase.isChecked(),
            'trim': self.chkTrim.isChecked(),
            'numeric': self.chkNumeric.isChecked(),
            'accent_insensitive': self.chkAccent.isChecked(),
        }

    # ==================================================================
    # Tab 1 – dữ liệu
    # ==================================================================
    def _on_target_changed(self, *_):
        lyr = self.target_layer()
        self.cbTargetKey.setLayer(lyr)
        self.lblTargetInfo.setText(qu.layer_info(lyr) if lyr else
                                   '<i>Chưa có lớp vector nào trong dự án – hãy mở tệp vector.</i>')
        self.lblTargetKeyLayer.setText('({})'.format(lyr.name()) if lyr else '')
        if lyr:
            self.lstTargetFields.set_items([f.name() for f in lyr.fields()])
            self._auto_pick_keys(silent=True)
        else:
            self.lstTargetFields.set_items([])

    def _open_target_file(self):
        path, _ = QFileDialog.getOpenFileName(
            self, 'Mở lớp dữ liệu không gian', self._last_dir(),
            'Dữ liệu vector (*.shp *.gpkg *.geojson *.json *.kml *.gml *.tab *.mif);;'
            'Tất cả (*.*)')
        if not path:
            return
        lyr = self.iface.addVectorLayer(path, os.path.splitext(os.path.basename(path))[0], 'ogr')
        if lyr is None or not lyr.isValid():
            self.error('Không mở được lớp vector: {}'.format(path))
            return
        self.cbTarget.setLayer(lyr)
        self.msg('Đã mở lớp "{}"'.format(lyr.name()), Qgis.Success)

    def _open_target_table(self):
        lyr = self.target_layer()
        if lyr:
            self.iface.showAttributeTable(lyr)

    def _last_dir(self):
        p = self.leTableFile.text() or self.leOutput.text()
        return os.path.dirname(p) if p else os.path.expanduser('~')

    def _browse_table(self):
        path, _ = QFileDialog.getOpenFileName(self, 'Chọn tệp bảng dữ liệu thuộc tính',
                                              self._last_dir(), qu.TABLE_FILE_FILTER)
        if path:
            self.leTableFile.setText(path)
            self.rbTableFile.setChecked(True)
            self._refresh_sheets()
            self._load_table_file()

    def _refresh_sheets(self):
        path = self.leTableFile.text().strip()
        self.cbSheet.clear()
        ext = os.path.splitext(path)[1].lower()
        if ext in ('.xlsx', '.xls', '.ods') and os.path.isfile(path):
            try:
                self.cbSheet.addItems(qu.list_sheets(path))
            except Exception as e:  # noqa
                self.error('Không đọc được danh sách sheet', e)
        self.cbSheet.setEnabled(self.cbSheet.count() > 0)

    def _load_table_file(self):
        path = self.leTableFile.text().strip()
        try:
            QApplication.setOverrideCursor(Qt.WaitCursor)
            enc = self.cbEncoding.currentText()
            lyr = qu.load_table_file(path, self.cbSheet.currentText() or None, enc)
        except Exception as e:
            QApplication.restoreOverrideCursor()
            self.error('Không đọc được bảng dữ liệu', e)
            return
        QApplication.restoreOverrideCursor()
        if self.chkAddTable.isChecked():
            QgsProject.instance().addMapLayer(lyr)
            self.cbTable.setLayer(lyr)
            self.rbTableLayer.setChecked(True)
            self.file_table_layer = None
        else:
            self.file_table_layer = lyr
            self.rbTableFile.setChecked(True)
        self._on_table_source_changed()
        self.msg('Đã đọc bảng "{}": {} dòng, {} trường'.format(
            lyr.name(), lyr.featureCount(), lyr.fields().count()), Qgis.Success)

    def _on_table_source_changed(self, *_):
        from_layer = self.rbTableLayer.isChecked()
        self.cbTable.setEnabled(from_layer)
        for wdg in (self.leTableFile, self.btnBrowseTable, self.cbSheet, self.btnLoadTable,
                    self.cbEncoding, self.chkAddTable):
            wdg.setEnabled(not from_layer)
        if not from_layer:
            self.cbSheet.setEnabled(self.cbSheet.count() > 0)
        lyr = self.table_layer()
        self.cbTableKey.setLayer(lyr)
        self.lblTableKeyLayer.setText('({})'.format(lyr.name()) if lyr else '')
        if lyr is None:
            self.tblPreview.fill([], [])
            self.lblTableInfo.setText('<i>Chưa có bảng dữ liệu – hãy chọn tệp rồi bấm '
                                      '"Đọc bảng".</i>')
            self.lstTableFields.set_items([])
            return
        headers, rows = qu.preview_rows(lyr, 200)
        types = ['{} ({})'.format(f.name(), f.typeName()) for f in lyr.fields()]
        self.tblPreview.fill(types, rows)
        self.lblTableInfo.setText(qu.layer_info(lyr))
        self._on_table_key_changed()
        self._auto_pick_keys(silent=True)

    def _on_table_key_changed(self, *_):
        lyr = self.table_layer()
        if not lyr:
            return
        key = self.cbTableKey.currentField()
        self.lstTableFields.set_items([f.name() for f in lyr.fields()], checked=True,
                                      unchecked=(key,))

    # ==================================================================
    # Tab 2 – liên kết
    # ==================================================================
    def _auto_pick_keys(self, silent=False):
        target, table = self.target_layer(), self.table_layer()
        if not target or not table:
            return None
        try:
            t_cols = qu.column_values(target, [f.name() for f in target.fields()], limit=5000)
            b_cols = qu.column_values(table, [f.name() for f in table.fields()], limit=5000)
            sugg = je.suggest_key_pairs(t_cols, b_cols, top=5, **self.key_options())
        except Exception as e:
            if not silent:
                self.error('Không gợi ý được trường liên kết', e)
            return None
        if sugg:
            self.cbTargetKey.setField(sugg[0][0])
            self.cbTableKey.setField(sugg[0][1])
        return sugg

    def _suggest_keys(self):
        sugg = self._auto_pick_keys()
        if not sugg:
            self.msg('Không tìm thấy cặp trường nào có giá trị trùng nhau.', Qgis.Warning)
            return
        lines = ['GỢI Ý TRƯỜNG LIÊN KẾT (theo số giá trị trùng khớp):']
        for tn, bn, n, rate in sugg:
            lines.append('  {:<20} ↔ {:<20} {:>6} giá trị khớp ({:.1f}% giá trị của lớp)'
                         .format(tn, bn, n, rate))
        lines.append('=> Đã chọn: {} ↔ {}'.format(sugg[0][0], sugg[0][1]))
        self.txtJoinReport.setPlainText('\n'.join(lines))

    def _validate_join_inputs(self):
        target, table = self.target_layer(), self.table_layer()
        if not target:
            self.error('Chưa chọn lớp dữ liệu không gian')
            self.tabs.setCurrentIndex(0)
            return None
        if not table:
            self.error('Chưa chọn/đọc bảng dữ liệu thuộc tính')
            self.tabs.setCurrentIndex(0)
            return None
        tkey, bkey = self.cbTargetKey.currentField(), self.cbTableKey.currentField()
        if not tkey or not bkey:
            self.error('Chưa chọn đủ trường liên kết của lớp và của bảng')
            self.tabs.setCurrentIndex(1)
            return None
        if self.chkSelectedOnly.isChecked() and target.selectedFeatureCount() == 0:
            self.error('Đã chọn "chỉ đối tượng đang được chọn" nhưng chưa chọn đối tượng nào')
            return None
        return target, table, tkey, bkey

    def _check_join(self):
        v = self._validate_join_inputs()
        if not v:
            return
        target, table, tkey, bkey = v
        try:
            t_keys = qu.column_values(target, [tkey],
                                      selected_only=self.chkSelectedOnly.isChecked())[tkey]
            b_keys = qu.column_values(table, [bkey])[bkey]
            rep = je.join_pairs(t_keys, b_keys, how=self.cbHow.currentData(),
                                relation=self.cbRelation.currentData(), **self.key_options())
        except Exception as e:
            self.error('Lỗi kiểm tra khớp khóa', e)
            return
        lines = ['LIÊN KẾT: {}.{}  ↔  {}.{}'.format(target.name(), tkey, table.name(), bkey)]
        lines += rep.summary_lines(t_keys, b_keys)
        self.txtJoinReport.setPlainText('\n'.join(lines))
        level = Qgis.Success if not rep.unmatched_target else Qgis.Warning
        self.msg('Khớp {}/{} đối tượng ({:.1f}%)'.format(
            len(rep.matched_target), rep.n_target, rep.match_rate), level)

    # ==================================================================
    # Tab 3 – xuất kết quả
    # ==================================================================
    def _on_format_changed(self, *_):
        drv = self.cbFormat.currentData()
        ext = qu.FORMATS[drv]['ext']
        path = self.leOutput.text().strip()
        if path:
            base = os.path.splitext(path)[0]
            self.leOutput.setText(base + ext)

    def _browse_output(self):
        drv = self.cbFormat.currentData()
        info = qu.FORMATS[drv]
        default = self.leOutput.text().strip() or os.path.join(
            self._last_dir(), 'ket_qua_lien_ket' + info['ext'])
        path, _ = QFileDialog.getSaveFileName(self, 'Lưu bảng dữ liệu kết quả', default,
                                              info['label'])
        if path:
            if not path.lower().endswith(info['ext']):
                path += info['ext']
            self.leOutput.setText(path)

    def _run_join(self, export=False):
        v = self._validate_join_inputs()
        if not v:
            return
        target, table, tkey, bkey = v
        t_fields = self.lstTargetFields.checked_keys()
        b_fields = self.lstTableFields.checked_keys()
        if not t_fields and not b_fields:
            self.error('Hãy chọn ít nhất một trường để đưa vào bảng kết quả')
            return
        drv = self.cbFormat.currentData()
        out_path = self.leOutput.text().strip()
        if export:
            if not out_path:
                self._browse_output()
                out_path = self.leOutput.text().strip()
                if not out_path:
                    return
            if not out_path.lower().endswith(qu.FORMATS[drv]['ext']):
                out_path += qu.FORMATS[drv]['ext']
                self.leOutput.setText(out_path)
        self.result_counter += 1
        name = 'LK_{}_{}'.format(target.name(), table.name())
        try:
            QApplication.setOverrideCursor(Qt.WaitCursor)
            layer, rep, t_keys, b_keys = qu.build_joined_layer(
                target, table, tkey, bkey, t_fields, b_fields,
                prefix=self.lePrefix.text().strip(), how=self.cbHow.currentData(),
                relation=self.cbRelation.currentData(), key_options=self.key_options(),
                add_match_field=self.chkMatchField.isChecked(),
                selected_only=self.chkSelectedOnly.isChecked(), name=name)
            written = None
            if export:
                written = qu.write_layer(layer, out_path, drv)
        except Exception as e:
            QApplication.restoreOverrideCursor()
            self.error('Liên kết/xuất dữ liệu thất bại', e)
            return
        QApplication.restoreOverrideCursor()

        self.result_layer = layer
        self.last_report = rep
        if self.chkAddResult.isChecked():
            if written and qu.FORMATS[drv]['spatial']:
                disk = self.iface.addVectorLayer(written, os.path.splitext(
                    os.path.basename(written))[0], 'ogr')
                if disk is not None and disk.isValid():
                    self.result_layer = disk
            else:
                QgsProject.instance().addMapLayer(layer)

        # Hiển thị kết quả
        headers, rows = qu.preview_rows(self.result_layer, 500)
        flags = rep.matched_flags()[:len(rows)] if self.result_layer is layer or \
            self.result_layer.featureCount() == len(rep.pairs) else None
        self.tblResult.fill(headers, rows, unmatched_flags=flags)
        info = ('<b>Kết quả:</b> {} bản ghi, {} trường · khớp {}/{} đối tượng ({:.1f}%) · '
                '{} dòng bảng không khớp').format(
            rep.n_output, len(headers), len(rep.matched_target), rep.n_target,
            rep.match_rate, len(rep.unmatched_table))
        if written:
            info += '<br><b>Đã xuất:</b> <a href="{}">{}</a>'.format(
                QUrl.fromLocalFile(written).toString(), written)
        self.lblResultInfo.setText(info)
        self.txtJoinReport.setPlainText('\n'.join(
            ['LIÊN KẾT: {}.{}  ↔  {}.{}'.format(target.name(), tkey, table.name(), bkey)] +
            rep.summary_lines(t_keys, b_keys)))
        if written:
            self.msg('Đã xuất bảng kết quả: {}'.format(written), Qgis.Success, 8)
            if self.chkOpenFolder.isChecked():
                QDesktopServices.openUrl(QUrl.fromLocalFile(os.path.dirname(written)))
            self._save_settings()
        else:
            self.msg('Đã tạo lớp liên kết tạm "{}" ({} bản ghi)'.format(
                layer.name(), rep.n_output), Qgis.Success)
        if drv == 'ESRI Shapefile' and export:
            long_names = [h for h in headers if len(h) > 10]
            if long_names:
                self.msg('Shapefile giới hạn tên trường 10 ký tự – các trường sẽ bị cắt tên: '
                         + ', '.join(long_names), Qgis.Warning, 10)

        # Chuẩn bị thống kê
        self.rbStatsResult.setChecked(True)
        self._on_stats_source_changed()

    # ==================================================================
    # Tab 4 – thống kê
    # ==================================================================
    def stats_layer(self):
        if self.rbStatsResult.isChecked():
            return self.result_layer if qu.is_alive(self.result_layer) else None
        lyr = self.cbStatsLayer.currentLayer()
        return lyr if qu.is_alive(lyr) else None

    def _on_stats_source_changed(self, *_):
        self.cbStatsLayer.setEnabled(self.rbStatsLayer.isChecked())
        lyr = self.stats_layer()
        for cb in (self.cbCategory, self.cbCategory2, self.cbValue):
            cb.setLayer(lyr)
        if lyr is None:
            self.lblStatsInfo.setText('<i>Chưa có dữ liệu thống kê – hãy thực hiện liên kết '
                                      '(thẻ ③) hoặc chọn một lớp trong QGIS.</i>')
            return
        self.cbCategory2.setField('')
        self.lblStatsInfo.setText('Nguồn: <b>{}</b> – {}'.format(lyr.name(), qu.layer_info(lyr)))
        # Gợi ý: trường danh mục là trường chữ đầu tiên, số liệu là trường số đầu tiên
        names = [f.name() for f in lyr.fields() if f.name() != qu.MATCH_FIELD]
        text_fields = [f.name() for f in lyr.fields() if not f.isNumeric()]
        num_fields = [f.name() for f in lyr.fields()
                      if f.isNumeric() and f.name() != qu.MATCH_FIELD]
        if text_fields:
            self.cbCategory.setField(text_fields[0])
        elif names:
            self.cbCategory.setField(names[0])
        if num_fields:
            self.cbValue.setField(num_fields[-1])

    def _on_all_fields_toggled(self, on):
        self.cbValue.setFilters(QgsFieldProxyModel.AllTypes if on else QgsFieldProxyModel.Numeric)

    def _refresh_sort_combo(self, *_):
        current = self.cbSort.currentData()
        self.cbSort.blockSignals(True)
        self.cbSort.clear()
        self.cbSort.addItem('Tên danh mục', 'category')
        for f in self.lstFunctions.checked_keys():
            self.cbSort.addItem(se.FUNCTIONS[f], f)
        idx = self.cbSort.findData(current)
        self.cbSort.setCurrentIndex(idx if idx >= 0 else 0)
        self.cbSort.blockSignals(False)

    def _compute_stats(self):
        lyr = self.stats_layer()
        if lyr is None:
            self.error('Chưa có dữ liệu để thống kê')
            return
        cat_fields = [c for c in (self.cbCategory.currentField(),
                                  self.cbCategory2.currentField()) if c]
        if not cat_fields:
            self.error('Hãy chọn trường danh mục thống kê')
            return
        if len(cat_fields) == 2 and cat_fields[0] == cat_fields[1]:
            cat_fields = cat_fields[:1]
        value_field = self.cbValue.currentField() or None
        funcs = self.lstFunctions.checked_keys()
        if not funcs:
            self.error('Hãy chọn ít nhất một hàm thống kê')
            return
        if not value_field and any(f not in se.FUNCTIONS_WITHOUT_VALUE for f in funcs):
            self.error('Các hàm đã chọn cần trường số liệu – hãy chọn trường số liệu '
                       '(hoặc chỉ dùng hàm "Đếm số bản ghi")')
            return
        selected = self.chkStatsSelected.isChecked()
        try:
            QApplication.setOverrideCursor(Qt.WaitCursor)
            cats, vals = qu.collect_stats_input(lyr, cat_fields, value_field, selected)
            res = se.compute_statistics(
                cats, vals, funcs, category_label=' | '.join(cat_fields),
                value_label=value_field or '', include_null_category=self.chkNullCat.isChecked(),
                sort_by=self.cbSort.currentData() or 'category',
                descending=self.chkDesc.isChecked())
        except Exception as e:
            QApplication.restoreOverrideCursor()
            self.error('Lỗi tính thống kê', e)
            return
        QApplication.restoreOverrideCursor()
        self.stats_result = res
        self.stats_inputs = (cats, vals, cat_fields, value_field, selected)
        self.tblStats.fill(res.headers(), res.table(include_total=True), highlight_last=True)
        info = ('Nguồn: <b>{}</b> · {} bản ghi · {} nhóm · số liệu: <b>{}</b>'.format(
            lyr.name(), res.n_records, len(res.rows), value_field or '(chỉ đếm)'))
        if res.n_non_numeric:
            info += (' · <span style="color:#c00">{} giá trị không phải số đã bị bỏ qua'
                     '</span>'.format(res.n_non_numeric))
        self.lblStatsInfo.setText(info)
        # biểu đồ
        cur = self.cbChartFunc.currentData()
        self.cbChartFunc.blockSignals(True)
        self.cbChartFunc.clear()
        for f in funcs:
            self.cbChartFunc.addItem(se.FUNCTIONS[f], f)
        default = cur if cur in funcs else ('sum' if 'sum' in funcs else funcs[0])
        self.cbChartFunc.setCurrentIndex(max(0, self.cbChartFunc.findData(default)))
        self.cbChartFunc.blockSignals(False)
        self._draw_chart()
        self._verify_stats(silent=True)
        self.msg('Đã tính thống kê {} nhóm'.format(len(res.rows)), Qgis.Success, 4)

    def _draw_chart(self, *_):
        res = self.stats_result
        if res is None:
            self.chart.clear()
            return
        func = self.cbChartFunc.currentData()
        if not func:
            return
        labels, values = res.series(func)
        n = self.spTopN.value()
        if n:
            labels, values = labels[:n], values[:n]
        kind = self.cbChartType.currentData()
        title = '{} của "{}" theo "{}"'.format(se.FUNCTIONS[func].split(' (')[0],
                                                res.value_label or 'bản ghi',
                                                res.category_label)
        self.chart.plot(labels, values, kind=kind, title=title, xlabel=res.category_label,
                        ylabel=se.FUNCTIONS[func], show_values=self.chkValueLabels.isChecked())

    def _save_chart(self):
        if self.stats_result is None:
            self.error('Chưa có biểu đồ – hãy tính thống kê trước')
            return
        default = os.path.join(self._last_dir(), 'bieu_do_thong_ke.png')
        path, _ = QFileDialog.getSaveFileName(self, 'Lưu biểu đồ', default,
                                              'Ảnh PNG (*.png);;Ảnh JPG (*.jpg);;PDF (*.pdf);;'
                                              'SVG (*.svg)')
        if path:
            try:
                self.chart.save(path)
                self.msg('Đã lưu biểu đồ: {}'.format(path), Qgis.Success)
            except Exception as e:
                self.error('Không lưu được biểu đồ', e)

    def _verify_stats(self, silent=False):
        res = self.stats_result
        if res is None:
            if not silent:
                self.error('Chưa có kết quả thống kê để kiểm tra')
            return
        cats, vals, cat_fields, value_field, selected = self.stats_inputs
        lines = ['1) KIỂM TRA NỘI BỘ (tổng các nhóm so với tính trực tiếp trên toàn bộ dữ liệu)']
        checks = se.verify_statistics(res)
        n_ok = 0
        for name, ok, detail in checks:
            n_ok += 1 if ok else 0
            lines.append('  [{}] {:<55} {}'.format('ĐẠT' if ok else 'LỖI', name, detail))
        lines.append('  => {}/{} phép kiểm tra đạt'.format(n_ok, len(checks)))

        lyr = self.stats_layer()
        lines.append('')
        lines.append('2) ĐỐI CHIẾU VỚI THUẬT TOÁN CÓ SẴN CỦA QGIS (Processing: '
                     '"Statistics by categories")')
        ref_ok = None
        if True:  # đối chiếu Processing
            if not value_field:
                lines.append('  Bỏ qua: chưa chọn trường số liệu.')
            elif lyr is None or not qu.is_numeric_field(lyr, value_field):
                lines.append('  Bỏ qua: trường số liệu không phải kiểu số trong lớp nguồn.')
            elif self.chkNullCat.isChecked() is False:
                lines.append('  Bỏ qua: chỉ đối chiếu khi gộp bản ghi thiếu danh mục.')
            else:
                try:
                    alg, ref = qu.processing_reference(lyr, cat_fields, value_field, selected)
                    ours = se.compute_statistics(
                        cats, vals, ['count_values', 'sum', 'mean', 'median', 'min', 'max'],
                        include_null_category=True)
                    ok, total, diffs = se.compare_with_reference(
                        ours, ref, functions=('count_values', 'sum', 'mean', 'median',
                                              'min', 'max'))
                    lines.append('  Thuật toán: {}'.format(alg))
                    lines.append('  Số ô so sánh khớp: {}/{} (count, sum, mean, median, '
                                 'min, max cho {} nhóm)'.format(ok, total, len(ours.rows)))
                    for d in diffs[:20]:
                        lines.append('  ≠ ' + d)
                    ref_ok = (ok == total and not diffs)
                    lines.append('  => {}'.format('KẾT QUẢ TRÙNG KHỚP VỚI QGIS' if ref_ok
                                                  else 'CÓ SAI KHÁC – cần xem lại dữ liệu'))
                except Exception as e:  # noqa
                    lines.append('  Không chạy được thuật toán đối chiếu: {}'.format(e))
        self.txtVerify.setPlainText('\n'.join(lines))
        if not silent:
            good = n_ok == len(checks) and ref_ok is not False
            self.msg('Kiểm tra kết quả: {}'.format('ĐẠT' if good else 'CÓ LỖI'),
                     Qgis.Success if good else Qgis.Warning)

    def _export_stats(self):
        res = self.stats_result
        if res is None:
            self.error('Chưa có kết quả thống kê để xuất')
            return
        default = os.path.join(self._last_dir(), 'bang_thong_ke.xlsx')
        path, flt = QFileDialog.getSaveFileName(
            self, 'Xuất bảng thống kê', default,
            'Microsoft Excel (*.xlsx);;CSV (*.csv);;OpenDocument (*.ods)')
        if not path:
            return
        ext = os.path.splitext(path)[1].lower()
        if ext not in ('.xlsx', '.csv', '.ods'):
            ext = '.csv' if 'CSV' in flt else ('.ods' if 'ods' in flt else '.xlsx')
            path += ext
        try:
            if ext == '.csv':
                qu.write_stats_csv(res, path)
            else:
                lyr = qu.stats_to_layer(res)
                qu.write_layer(lyr, path, 'XLSX' if ext == '.xlsx' else 'ODS',
                               layer_name='thong_ke')
            self.msg('Đã xuất bảng thống kê: {}'.format(path), Qgis.Success, 8)
        except Exception as e:
            self.error('Không xuất được bảng thống kê', e)

    def _make_stats_map(self):
        res = self.stats_result
        lyr = self.stats_layer()
        if res is None or lyr is None:
            self.error('Hãy tính thống kê trước')
            return
        if not lyr.isSpatial():
            self.error('Nguồn dữ liệu không có hình học – không tạo được bản đồ')
            return
        cats, vals, cat_fields, value_field, selected = self.stats_inputs
        try:
            geoms = qu.geometries_by_category(lyr, cat_fields, selected)
            wkb = lyr.wkbType()
            from qgis.core import QgsWkbTypes
            wkb = QgsWkbTypes.multiType(wkb)
            out = qu.stats_to_layer(res, geometry_by_category=geoms, wkb=wkb, crs=lyr.crs(),
                                    name='Thong_ke_theo_{}'.format('_'.join(cat_fields)))
            func = self.cbChartFunc.currentData() or res.functions[0]
            self._apply_graduated(out, se.SHORT_NAMES[func])
            QgsProject.instance().addMapLayer(out)
            self.msg('Đã tạo bản đồ thống kê "{}" (tô màu theo {})'.format(
                out.name(), se.FUNCTIONS[func]), Qgis.Success)
        except Exception as e:
            self.error('Không tạo được bản đồ thống kê', e)

    @staticmethod
    def _apply_graduated(layer, field):
        from qgis.core import QgsGraduatedSymbolRenderer, QgsStyle
        renderer = QgsGraduatedSymbolRenderer(field)
        ramp = QgsStyle.defaultStyle().colorRamp('Reds')
        if ramp:
            renderer.setSourceColorRamp(ramp)
        try:
            from qgis.core import QgsClassificationJenks
            renderer.setClassificationMethod(QgsClassificationJenks())
            renderer.updateClasses(layer, 5)
        except Exception:
            renderer.updateClasses(layer, QgsGraduatedSymbolRenderer.Jenks, 5)
        layer.setRenderer(renderer)
        try:
            from qgis.core import QgsPalLayerSettings, QgsVectorLayerSimpleLabeling
            pal = QgsPalLayerSettings()
            pal.fieldName = layer.fields().at(0).name()
            pal.enabled = True
            layer.setLabeling(QgsVectorLayerSimpleLabeling(pal))
            layer.setLabelsEnabled(True)
        except Exception:
            pass
        layer.triggerRepaint()

    # ==================================================================
    def _show_help(self):
        here = os.path.dirname(os.path.dirname(__file__))
        doc = os.path.join(here, 'help', 'huong_dan.html')
        if os.path.isfile(doc):
            QDesktopServices.openUrl(QUrl.fromLocalFile(doc))
        else:
            QMessageBox.information(self, 'Hướng dẫn', 'Xem tài liệu hướng dẫn kèm theo plugin.')
