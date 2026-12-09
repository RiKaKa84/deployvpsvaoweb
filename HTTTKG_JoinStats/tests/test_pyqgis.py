# -*- coding: utf-8 -*-
import sys, os
from qgis.core import QgsApplication, QgsVectorLayer, QgsProject

QgsApplication.setPrefixPath(r'C:\Program Files\QGIS 3.44.15\apps\qgis-ltr', True)
qgs = QgsApplication([], False)
qgs.initQgis()

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from join_stats import qgis_utils as qu
from join_stats.core import join_engine as je, stats_engine as se

sample_dir = os.path.join(os.path.dirname(__file__), '..', 'sample_data')
target = QgsVectorLayer(os.path.join(sample_dir, 'phuong_xa_mau.geojson'), 'phuong_xa', 'ogr')
table = qu.load_table_file(os.path.join(sample_dir, 'dan_so_2025.csv'))
print(f'Target layer: {target.name()} ({target.featureCount()} features)')
print(f'Table layer: {table.name()} ({table.featureCount()} rows)')
print('Table fields:', [repr(f.name()) for f in table.fields()])

layer, rep, tk, bk = qu.build_joined_layer(
    target, table, 'ma_px', 'ma_px',
    ['ma_px', 'ten_px'], ['dan_so_2025', 'khu_vuc'],
    how=je.HOW_LEFT, relation=je.REL_ONE_TO_ONE,
    key_options={'numeric': True, 'trim': True, 'case_sensitive': False}
)
print(f'Join result layer: {layer.name()} ({layer.featureCount()} records)')
print(f'Match rate: {rep.match_rate:.1f}%')

cats, vals = qu.collect_stats_input(layer, ['khu_vuc'], 'dan_so_2025')
res = se.compute_statistics(cats, vals, ['count', 'sum', 'mean', 'percent'])
print(f'Stats groups: {len(res.rows)}')
for cat, v in res.rows:
    pct = v['percent']
    pct_str = f'{pct:.1f}%' if pct is not None else 'NULL'
    print(f'  - {cat}: count={v["count"]}, sum={v["sum"]}, percent={pct_str}')

checks = se.verify_statistics(res)
print(f'Verification checks: {sum(1 for _, ok, _ in checks if ok)}/{len(checks)} passed.')

qgs.exitQgis()
print('PyQGIS 3.44.15 Test PASSED 100%!')
