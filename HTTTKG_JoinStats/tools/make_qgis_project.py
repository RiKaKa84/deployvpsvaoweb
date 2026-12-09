# -*- coding: utf-8 -*-
import os
import sys

from qgis.core import (
    QgsApplication, QgsProject, QgsVectorLayer, QgsRasterLayer,
    QgsPalLayerSettings, QgsVectorLayerSimpleLabeling, QgsTextFormat
)
from qgis.PyQt.QtGui import QFont, QColor

QgsApplication.setPrefixPath(r'C:\Program Files\QGIS 3.44.15\apps\qgis-ltr', True)
qgs = QgsApplication([], False)
qgs.initQgis()

project = QgsProject.instance()
project.clear()

sample_dir = r'C:\Users\Raphael Da Silva\sample_data'

# 1. Thêm bản đồ nền OpenStreetMap (XYZ Tiles)
osm_url = 'type=xyz&url=https://tile.openstreetmap.org/{z}/{x}/{y}.png&zmax=19&zmin=0'
osm_layer = QgsRasterLayer(osm_url, 'OpenStreetMap (Ban do nen the gioi)', 'wms')
if osm_layer.isValid():
    project.addMapLayer(osm_layer)

# 2. Lớp 63 Tỉnh thành Việt Nam (Hình học thật 100%)
vn_path = os.path.join(sample_dir, 'vietnam_provinces.geojson')
vn_layer = QgsVectorLayer(vn_path, '63_Tinh_Thanh_Viet_Nam', 'ogr')
if vn_layer.isValid():
    text_format = QgsTextFormat()
    text_format.setFont(QFont('Arial', 8))
    text_format.setColor(QColor(30, 41, 59))
    label_settings = QgsPalLayerSettings()
    label_settings.fieldName = 'Name'
    label_settings.setFormat(text_format)
    label_settings.enabled = True
    vn_layer.setLabeling(QgsVectorLayerSimpleLabeling(label_settings))
    vn_layer.setLabelsEnabled(True)
    project.addMapLayer(vn_layer)

# 3. Bảng số liệu thống kê 63 tỉnh thành
csv_path = os.path.join(sample_dir, 'thong_ke_63_tinh_thanh.csv')
tbl_layer = QgsVectorLayer(csv_path, 'Thong_Ke_63_Tinh_Thanh', 'ogr')
if tbl_layer.isValid():
    project.addMapLayer(tbl_layer)

# 4. Lớp dữ liệu mẫu ban đầu
lyr1 = QgsVectorLayer(os.path.join(sample_dir, 'phuong_xa_mau.geojson'), 'Phuong_Xa_Mau', 'ogr')
tbl1 = QgsVectorLayer(os.path.join(sample_dir, 'dan_so_2025.csv'), 'Dan_So_2025', 'ogr')
if lyr1.isValid():
    project.addMapLayer(lyr1)
if tbl1.isValid():
    project.addMapLayer(tbl1)

out_proj = r'C:\Users\Raphael Da Silva\Desktop\Du_An_Mau_HTTTKG.qgs'
project.write(out_proj)
print('Da cap nhat du an QGIS voi ban do 63 tinh thanh VN va OpenStreetMap!')

qgs.exitQgis()
