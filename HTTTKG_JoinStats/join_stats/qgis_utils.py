# -*- coding: utf-8 -*-
"""
Các hàm giao tiếp với QGIS: đọc bảng dữ liệu, tạo lớp kết quả liên kết,
xuất tệp, thu thập dữ liệu thống kê, đối chiếu với thuật toán Processing.
"""
import csv
import io
import os
import re
from collections import OrderedDict

from qgis.PyQt.QtCore import QVariant, QDate, QDateTime, QTime, QUrl, Qt
from qgis.core import (
    QgsApplication,
    QgsCoordinateReferenceSystem,
    QgsFeature,
    QgsFeatureRequest,
    QgsField,
    QgsFields,
    QgsGeometry,
    QgsMemoryProviderUtils,
    QgsProject,
    QgsVectorFileWriter,
    QgsVectorLayer,
    QgsWkbTypes,
)

from .core.join_engine import (join_pairs, output_field_names, HOW_LEFT,
                               REL_ONE_TO_ONE)
from .core.stats_engine import NULL_CATEGORY, SHORT_NAMES, FUNCTIONS, to_number

MATCH_FIELD = 'khop_lk'

# Định dạng xuất: mã driver OGR -> thông tin
FORMATS = OrderedDict([
    ('CSV', {'label': 'CSV – bảng (*.csv)', 'ext': '.csv', 'spatial': False,
             'layer_options': ['WRITE_BOM=YES', 'SEPARATOR=COMMA']}),
    ('XLSX', {'label': 'Microsoft Excel – bảng (*.xlsx)', 'ext': '.xlsx', 'spatial': False,
              'layer_options': []}),
    ('ODS', {'label': 'OpenDocument – bảng (*.ods)', 'ext': '.ods', 'spatial': False,
             'layer_options': []}),
    ('GPKG', {'label': 'GeoPackage – có hình học (*.gpkg)', 'ext': '.gpkg', 'spatial': True,
              'layer_options': []}),
    ('ESRI Shapefile', {'label': 'ESRI Shapefile – có hình học (*.shp)', 'ext': '.shp',
                        'spatial': True, 'layer_options': ['ENCODING=UTF-8']}),
    ('GeoJSON', {'label': 'GeoJSON – có hình học (*.geojson)', 'ext': '.geojson',
                 'spatial': True, 'layer_options': []}),
])

TABLE_FILE_FILTER = ('Bảng dữ liệu (*.csv *.txt *.tsv *.xlsx *.xls *.ods *.dbf);;'
                     'CSV (*.csv *.txt *.tsv);;Excel (*.xlsx *.xls);;'
                     'OpenDocument (*.ods);;dBASE (*.dbf);;Tất cả (*.*)')


# ----------------------------------------------------------------------------
# Chuyển đổi giá trị
# ----------------------------------------------------------------------------
def to_py(value):
    """Chuyển giá trị thuộc tính QGIS (QVariant/NULL/QDate...) sang kiểu Python."""
    if value is None:
        return None
    if isinstance(value, QVariant):
        if value.isNull():
            return None
        value = value.value()
    if isinstance(value, (QDateTime, QDate, QTime)):
        if not value.isValid():
            return None
        fmt = getattr(Qt, 'ISODate', None)
        if fmt is None and hasattr(Qt, 'DateFormat'):
            fmt = getattr(Qt.DateFormat, 'ISODate', None)
        return value.toString(fmt) if fmt is not None else value.toString()
    return value


def is_alive(layer):
    """Kiểm tra đối tượng lớp còn tồn tại (chưa bị QGIS xóa)."""
    if layer is None:
        return False
    try:
        layer.id()
        return layer.isValid()
    except RuntimeError:
        return False


def layer_info(layer):
    if not is_alive(layer):
        return ''
    n = layer.featureCount()
    if layer.isSpatial():
        geom = QgsWkbTypes.displayString(layer.wkbType())
        crs = layer.crs().authid() or layer.crs().description()
        return '{} đối tượng · {} · {} · {} trường · nguồn: {}'.format(
            n, geom, crs, layer.fields().count(), layer.providerType())
    return '{} dòng · {} trường · nguồn: {}'.format(
        n, layer.fields().count(), layer.providerType())


# ----------------------------------------------------------------------------
# Đọc bảng dữ liệu thuộc tính từ tệp
# ----------------------------------------------------------------------------
def sniff_delimiter(path, encoding='UTF-8'):
    try:
        with io.open(path, 'r', encoding=encoding, errors='replace') as fh:
            sample = fh.read(8192)
        return csv.Sniffer().sniff(sample, delimiters=',;\t|').delimiter
    except Exception:
        return ','


def list_sheets(path):
    """Danh sách sheet/lớp con của tệp Excel/ODS."""
    layer = QgsVectorLayer(path, 'tmp', 'ogr')
    if not layer.isValid():
        return []
    sep = getattr(layer.dataProvider(), 'SUBLAYER_SEPARATOR', '!!::!!')
    names = []
    for item in layer.dataProvider().subLayers():
        parts = item.split(sep)
        if len(parts) > 1 and parts[1] not in names:
            names.append(parts[1])
    return names


def load_table_file(path, sheet=None, encoding='UTF-8'):
    """Đọc tệp bảng (CSV/XLSX/XLS/ODS/DBF) thành QgsVectorLayer không hình học."""
    if not path or not os.path.isfile(path):
        raise IOError('Không tìm thấy tệp: {}'.format(path))
    ext = os.path.splitext(path)[1].lower()
    name = os.path.splitext(os.path.basename(path))[0]
    if ext in ('.csv', '.txt', '.tsv'):
        layer = QgsVectorLayer(path, name, 'ogr')
        if not layer.isValid():
            delim = '\t' if ext == '.tsv' else sniff_delimiter(path, encoding)
            uri = 'file:///{}?type=csv&delimiter={}&detectTypes=yes&geomType=none'.format(
                path.replace('\\', '/'), delim)
            layer = QgsVectorLayer(uri, name, 'delimitedtext')
    else:
        uri = path
        if sheet:
            uri = '{}|layername={}'.format(path, sheet)
            name = '{} [{}]'.format(name, sheet)
        layer = QgsVectorLayer(uri, name, 'ogr')
        if layer.isValid() and encoding and ext == '.dbf':
            layer.setProviderEncoding(encoding)
    if not layer.isValid():
        raise IOError('Không đọc được tệp bảng dữ liệu: {}'.format(path))
    return layer


def column_values(layer, field_names, limit=None, selected_only=False):
    """{tên trường: [giá trị]} – dùng cho gợi ý khóa / xem trước."""
    out = {n: [] for n in field_names}
    idx = {n: layer.fields().indexOf(n) for n in field_names}
    req = QgsFeatureRequest().setFlags(QgsFeatureRequest.NoGeometry)
    if limit:
        req.setLimit(limit)
    feats = layer.getSelectedFeatures(req) if selected_only else layer.getFeatures(req)
    for f in feats:
        attrs = f.attributes()
        for n, i in idx.items():
            out[n].append(to_py(attrs[i]) if i >= 0 else None)
    return out


def preview_rows(layer, max_rows=200):
    headers = [f.name() for f in layer.fields()]
    rows = []
    req = QgsFeatureRequest().setFlags(QgsFeatureRequest.NoGeometry).setLimit(max_rows)
    for f in layer.getFeatures(req):
        rows.append([to_py(v) for v in f.attributes()])
    return headers, rows


# ----------------------------------------------------------------------------
# Liên kết
# ----------------------------------------------------------------------------
def find_field_index(fields, name):
    """Tìm chỉ số trường, tự động xử lý BOM (\ufeff), khoảng trắng và hoa/thường."""
    if not name:
        return -1
    idx = fields.indexOf(name)
    if idx >= 0:
        return idx
    clean = name.lstrip('\ufeff').strip().lower()
    for i in range(fields.count()):
        fn = fields.at(i).name().lstrip('\ufeff').strip().lower()
        if fn == clean:
            return i
    return -1


def build_joined_layer(target, table, target_key, table_key, target_fields, table_fields,
                       prefix='', how=HOW_LEFT, relation=REL_ONE_TO_ONE, key_options=None,
                       add_match_field=True, selected_only=False, keep_geometry=True,
                       name='ket_qua_lien_ket'):
    """Liên kết bảng thuộc tính vào lớp không gian, tạo lớp bộ nhớ (memory) mới.

    :return: (lớp kết quả, JoinReport, danh sách khóa lớp, danh sách khóa bảng)
    """
    key_options = key_options or {}
    t_fields, b_fields = target.fields(), table.fields()
    ti = find_field_index(t_fields, target_key)
    bi = find_field_index(b_fields, table_key)
    if ti < 0:
        raise ValueError('Lớp không gian không có trường "{}"'.format(target_key))
    if bi < 0:
        raise ValueError('Bảng thuộc tính không có trường "{}"'.format(table_key))

    req_t = QgsFeatureRequest()
    if not keep_geometry:
        req_t.setFlags(QgsFeatureRequest.NoGeometry)
    t_feats = list(target.getSelectedFeatures(req_t) if selected_only
                   else target.getFeatures(req_t))
    b_feats = list(table.getFeatures(QgsFeatureRequest().setFlags(QgsFeatureRequest.NoGeometry)))

    target_keys = [to_py(f.attributes()[ti]) for f in t_feats]
    table_keys = [to_py(f.attributes()[bi]) for f in b_feats]
    report = join_pairs(target_keys, table_keys, how=how, relation=relation, **key_options)

    # Cấu trúc trường của lớp kết quả
    fields = QgsFields()
    t_idx = []
    for n in target_fields:
        i = find_field_index(t_fields, n)
        if i >= 0:
            fields.append(QgsField(t_fields.at(i)))
            t_idx.append(i)
    existing = [fields.at(k).name() for k in range(fields.count())]
    if add_match_field:
        existing.append(MATCH_FIELD)
    b_idx = [find_field_index(b_fields, n) for n in table_fields if find_field_index(b_fields, n) >= 0]
    new_names = output_field_names(existing, [b_fields.at(i).name() for i in b_idx], prefix)
    for i, new_name in zip(b_idx, new_names):
        fld = QgsField(b_fields.at(i))
        fld.setName(new_name)
        fields.append(fld)
    if add_match_field:
        fields.append(QgsField(MATCH_FIELD, QVariant.Int))

    wkb = target.wkbType() if keep_geometry else QgsWkbTypes.NoGeometry
    layer = QgsMemoryProviderUtils.createMemoryLayer(name, fields, wkb, target.crs())

    out_feats = []
    n_b = len(b_idx)
    for i, j in report.pairs:
        tf = t_feats[i]
        ta = tf.attributes()
        attrs = [ta[k] for k in t_idx]
        if j is None:
            attrs.extend([None] * n_b)
        else:
            ba = b_feats[j].attributes()
            attrs.extend(ba[k] for k in b_idx)
        if add_match_field:
            attrs.append(1 if j is not None else 0)
        feat = QgsFeature(fields)
        feat.setAttributes(attrs)
        if keep_geometry and tf.hasGeometry():
            feat.setGeometry(QgsGeometry(tf.geometry()))
        out_feats.append(feat)
    layer.dataProvider().addFeatures(out_feats)
    layer.updateExtents()
    return layer, report, target_keys, table_keys


# ----------------------------------------------------------------------------
# Xuất tệp
# ----------------------------------------------------------------------------
def copy_without_geometry(layer, name=None):
    out = QgsMemoryProviderUtils.createMemoryLayer(
        name or layer.name(), layer.fields(), QgsWkbTypes.NoGeometry, layer.crs())
    feats = []
    for f in layer.getFeatures(QgsFeatureRequest().setFlags(QgsFeatureRequest.NoGeometry)):
        nf = QgsFeature(layer.fields())
        nf.setAttributes(f.attributes())
        feats.append(nf)
    out.dataProvider().addFeatures(feats)
    return out


def write_layer(layer, path, driver, layer_name=None):
    """Ghi lớp ra tệp bằng QgsVectorFileWriter (UTF-8). Trả về đường dẫn tệp."""
    info = FORMATS.get(driver, {})
    folder = os.path.dirname(path)
    if folder and not os.path.isdir(folder):
        os.makedirs(folder)
    if not info.get('spatial', True) and layer.isSpatial():
        layer = copy_without_geometry(layer)
    opts = QgsVectorFileWriter.SaveVectorOptions()
    opts.driverName = driver
    opts.fileEncoding = 'UTF-8'
    opts.layerOptions = list(info.get('layer_options', []))
    opts.layerName = layer_name or re.sub(r'\W+', '_', os.path.splitext(os.path.basename(path))[0])
    opts.actionOnExistingFile = QgsVectorFileWriter.CreateOrOverwriteFile
    ctx = QgsProject.instance().transformContext()
    if hasattr(QgsVectorFileWriter, 'writeAsVectorFormatV3'):
        res = QgsVectorFileWriter.writeAsVectorFormatV3(layer, path, ctx, opts)
    else:
        res = QgsVectorFileWriter.writeAsVectorFormatV2(layer, path, ctx, opts)
    if not isinstance(res, tuple):
        res = (res,)
    err = res[0]
    msg = res[1] if len(res) > 1 else ''
    if err != QgsVectorFileWriter.NoError:
        raise IOError(msg or 'Lỗi ghi tệp (mã lỗi {})'.format(err))
    return path


def safe_field_name(text, maxlen=None):
    name = re.sub(r'[^0-9A-Za-z_]+', '_', remove_vn(text)).strip('_') or 'truong'
    if name[0].isdigit():
        name = 'f_' + name
    return name[:maxlen] if maxlen else name


def remove_vn(text):
    from .core.join_engine import remove_accents
    return remove_accents(str(text))


def stats_to_layer(res, geometry_by_category=None, wkb=QgsWkbTypes.NoGeometry, crs=None,
                   include_total=True, name='bang_thong_ke'):
    """Chuyển kết quả thống kê thành lớp bộ nhớ (để xuất XLSX/ODS hoặc vẽ bản đồ)."""
    fields = QgsFields()
    fields.append(QgsField(safe_field_name(res.category_label, 30), QVariant.String))
    for f in res.functions:
        ftype = QVariant.Int if f in ('count', 'count_values', 'count_distinct') else QVariant.Double
        fields.append(QgsField(SHORT_NAMES[f], ftype))
    if crs is None:
        crs = QgsCoordinateReferenceSystem()
    if geometry_by_category is None:
        wkb = QgsWkbTypes.NoGeometry
    layer = QgsMemoryProviderUtils.createMemoryLayer(name, fields, wkb, crs)
    feats = []
    rows = list(res.rows)
    if include_total and geometry_by_category is None:
        rows.append(('TỔNG CỘNG', res.total))
    for cat, vals in rows:
        feat = QgsFeature(fields)
        feat.setAttributes([str(cat)] + [vals.get(f) for f in res.functions])
        if geometry_by_category is not None:
            geom = geometry_by_category.get(str(cat))
            if geom is None:
                continue
            feat.setGeometry(geom)
        feats.append(feat)
    layer.dataProvider().addFeatures(feats)
    layer.updateExtents()
    return layer


def write_stats_csv(res, path, include_total=True):
    with io.open(path, 'w', encoding='utf-8-sig', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(res.headers())
        for row in res.table(include_total=include_total):
            w.writerow(['' if v is None else v for v in row])
    return path


# ----------------------------------------------------------------------------
# Thống kê
# ----------------------------------------------------------------------------
def collect_stats_input(layer, category_fields, value_field=None, selected_only=False):
    """Đọc danh sách (danh mục, số liệu) từ lớp."""
    fl = layer.fields()
    c_idx = [find_field_index(fl, c) for c in category_fields]
    if any(i < 0 for i in c_idx):
        raise ValueError('Không tìm thấy trường danh mục trong lớp')
    v_idx = find_field_index(fl, value_field) if value_field else -1
    if value_field and v_idx < 0:
        raise ValueError('Không tìm thấy trường số liệu "{}"'.format(value_field))
    cats, vals = [], []
    req = QgsFeatureRequest().setFlags(QgsFeatureRequest.NoGeometry)
    feats = layer.getSelectedFeatures(req) if selected_only else layer.getFeatures(req)
    for f in feats:
        a = f.attributes()
        if len(c_idx) == 1:
            cats.append(to_py(a[c_idx[0]]))
        else:
            cats.append(tuple(to_py(a[i]) for i in c_idx))
        vals.append(to_py(a[v_idx]) if v_idx >= 0 else None)
    return cats, vals


def category_key(values):
    """Khóa nhóm giống cách stats_engine đặt tên nhóm."""
    if len(values) == 1:
        v = values[0]
        if v is None or (isinstance(v, str) and v.strip() == ''):
            return NULL_CATEGORY
        return str(v)
    return ' | '.join(NULL_CATEGORY if v is None else str(v) for v in values)


def geometries_by_category(layer, category_fields, selected_only=False):
    """Gộp (union) hình học của các đối tượng theo nhóm danh mục."""
    fl = layer.fields()
    c_idx = [fl.indexOf(c) for c in category_fields]
    buckets = OrderedDict()
    feats = layer.getSelectedFeatures() if selected_only else layer.getFeatures()
    for f in feats:
        if not f.hasGeometry():
            continue
        a = f.attributes()
        key = category_key([to_py(a[i]) for i in c_idx])
        g = f.geometry()
        bucket = buckets.setdefault(key, OrderedDict())
        wkb = bytes(g.asWkb())
        if wkb not in bucket:            # bỏ hình học trùng (quan hệ 1-n)
            bucket[wkb] = QgsGeometry(g)
    result = {}
    for key, geoms in buckets.items():
        geoms = list(geoms.values())
        geom = geoms[0] if len(geoms) == 1 else QgsGeometry.unaryUnion(geoms)
        if layer.geometryType() == QgsWkbTypes.PolygonGeometry:
            geom.convertToMultiType()
        result[key] = geom
    return result


def processing_algorithm_id():
    reg = QgsApplication.processingRegistry()
    for cand in ('native:statisticsbycategories', 'qgis:statisticsbycategories'):
        if reg.algorithmById(cand) is not None:
            return cand
    return None


def processing_reference(layer, category_fields, value_field, selected_only=False):
    """Tính lại thống kê bằng thuật toán Processing có sẵn của QGIS
    ("Statistics by categories") để đối chiếu.

    :return: (mã thuật toán, {nhóm: {hàm: giá trị}})
    """
    import processing  # noqa – chỉ có trong môi trường QGIS
    from qgis.core import QgsProcessingFeatureSourceDefinition

    alg = processing_algorithm_id()
    if alg is None:
        raise RuntimeError('Không tìm thấy thuật toán "Statistics by categories"')
    temp_added = False
    src = layer
    if selected_only:
        if QgsProject.instance().mapLayer(layer.id()) is None:
            QgsProject.instance().addMapLayer(layer, False)
            temp_added = True
        src = QgsProcessingFeatureSourceDefinition(layer.id(), True)
    try:
        out = processing.run(alg, {
            'INPUT': src,
            'VALUES_FIELD_NAME': value_field,
            'CATEGORIES_FIELD_NAME': list(category_fields),
            'OUTPUT': 'memory:',
        })['OUTPUT']
    finally:
        if temp_added:
            QgsProject.instance().takeMapLayer(layer)
    if isinstance(out, str):
        out = QgsProject.instance().mapLayer(out) or QgsVectorLayer(out, 'ref', 'ogr')
    fl = out.fields()
    mapping = (('count_values', 'count'), ('sum', 'sum'), ('mean', 'mean'),
               ('median', 'median'), ('min', 'min'), ('max', 'max'))
    c_idx = [fl.indexOf(c) for c in category_fields]
    ref = {}
    for f in out.getFeatures():
        a = f.attributes()
        key = category_key([to_py(a[i]) if i >= 0 else None for i in c_idx])
        d = {}
        for ours, theirs in mapping:
            i = fl.indexOf(theirs)
            if i >= 0:
                v = to_py(a[i])
                d[ours] = to_number(v) if v is not None else None
        ref[key] = d
    return alg, ref


def is_numeric_field(layer, field_name):
    i = layer.fields().indexOf(field_name)
    return i >= 0 and layer.fields().at(i).isNumeric()


def function_label(code):
    return FUNCTIONS.get(code, code)
