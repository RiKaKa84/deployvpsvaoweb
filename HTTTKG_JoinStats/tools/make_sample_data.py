# -*- coding: utf-8 -*-
"""
Sinh bộ dữ liệu mẫu để chạy thử plugin (chạy bằng Python thường):
    python tools/make_sample_data.py

LƯU Ý: Hình học là các ô lưới GIẢ LẬP gần khu vực trung tâm Hà Nội, số liệu
dân số / tài sản là SỐ LIỆU GIẢ LẬP chỉ phục vụ minh họa chức năng plugin.

Ví dụ 1 – Phường xã & dân số 2025 (quan hệ 1-1):
    phuong_xa_mau.geojson   : lớp không gian (ma_px dạng chuỗi '00004')
    dan_so_2025.csv         : bảng thuộc tính (ma_px dạng số 4) – có cố ý
                              1 phường thiếu số liệu và 1 dòng không khớp.
Ví dụ 2 – Vùng điện lực & tài sản lưới điện (quan hệ 1-n):
    vung_dien_luc.geojson   : lớp không gian (ma_dv 'DL01'...)
    tai_san_luoi_dien.xlsx  : bảng tài sản (ma_dv viết thường/thừa khoảng trắng)
"""
import csv
import io
import json
import os
import random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sample_data')

# (mã, tên phường mới, khu vực – quận cũ, cột, hàng)
WARDS = [
    ('00004', 'Ba Đình', 'Ba Đình', 0, 2), ('00008', 'Ngọc Hà', 'Ba Đình', 1, 2),
    ('00025', 'Giảng Võ', 'Ba Đình', 0, 1),
    ('00070', 'Hoàn Kiếm', 'Hoàn Kiếm', 3, 2), ('00082', 'Cửa Nam', 'Hoàn Kiếm', 2, 2),
    ('00200', 'Văn Miếu - Quốc Tử Giám', 'Đống Đa', 1, 1), ('00226', 'Láng', 'Đống Đa', 0, 0),
    ('00229', 'Ô Chợ Dừa', 'Đống Đa', 1, 0), ('00235', 'Đống Đa', 'Đống Đa', 2, 1),
    ('00241', 'Kim Liên', 'Đống Đa', 2, 0),
    ('00256', 'Hai Bà Trưng', 'Hai Bà Trưng', 3, 1), ('00283', 'Bạch Mai', 'Hai Bà Trưng', 3, 0),
    ('00292', 'Vĩnh Tuy', 'Hai Bà Trưng', 4, 1),
]
X0, Y0, DX, DY = 105.800, 21.000, 0.014, 0.012


def rect(col, row, dx=DX, dy=DY, x0=X0, y0=Y0, jitter=0.0):
    x1, y1 = x0 + col * dx, y0 + row * dy
    x2, y2 = x1 + dx, y1 + dy
    return {'type': 'Polygon',
            'coordinates': [[[round(x1, 6), round(y1, 6)], [round(x2, 6), round(y1, 6)],
                             [round(x2, 6), round(y2, 6)], [round(x1, 6), round(y2, 6)],
                             [round(x1, 6), round(y1, 6)]]]}


def write_geojson(path, name, features):
    data = {'type': 'FeatureCollection', 'name': name,
            'crs': {'type': 'name', 'properties': {'name': 'urn:ogc:def:crs:OGC:1.3:CRS84'}},
            'features': features}
    with io.open(path, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)


def make_wards(rng):
    feats = []
    for code, name, _kv, c, r in WARDS:
        feats.append({'type': 'Feature',
                      'properties': {'ma_px': code, 'ten_px': name},
                      'geometry': rect(c, r)})
    write_geojson(os.path.join(OUT, 'phuong_xa_mau.geojson'), 'phuong_xa_mau', feats)

    rows = []
    for code, name, kv, _c, _r in WARDS:
        if code == '00292':   # cố ý thiếu số liệu -> kiểm tra "không khớp"
            continue
        dan_so = rng.randint(42, 125) * 1000 + rng.randint(0, 999)
        so_ho = int(dan_so / rng.uniform(3.1, 3.6))
        dt = round(rng.uniform(1.1, 3.4), 2)
        rows.append([int(code), name, kv, dan_so, so_ho, dt, round(dan_so / dt)])
    rows.append([99999, 'Phường không có trên bản đồ', 'Khác', 1000, 300, 0.5, 2000])
    with io.open(os.path.join(OUT, 'dan_so_2025.csv'), 'w', encoding='utf-8-sig',
                 newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['ma_px', 'ten_phuong', 'khu_vuc', 'dan_so_2025', 'so_ho',
                    'dien_tich_km2', 'mat_do_nguoi_km2'])
        w.writerows(rows)


UNITS = [('DL01', 'Điện lực Ba Đình', 0, 1), ('DL02', 'Điện lực Hoàn Kiếm', 2, 1),
         ('DL03', 'Điện lực Đống Đa', 0, 0), ('DL04', 'Điện lực Hai Bà Trưng', 1, 0),
         ('DL05', 'Điện lực Tây Hồ', 1, 1), ('DL06', 'Điện lực Thanh Xuân', 2, 0)]
ASSETS = [  # loại, cấp điện áp, đơn vị tính, (nguyên giá min, max) triệu đồng / đơn vị
    ('Trạm biến áp phân phối', '22/0,4 kV', 'trạm', (650, 1800)),
    ('Đường dây trung thế', '22 kV', 'km', (900, 2600)),
    ('Đường dây hạ thế', '0,4 kV', 'km', (250, 700)),
    ('Cáp ngầm trung thế', '22 kV', 'km', (3500, 7000)),
    ('Tủ RMU', '22 kV', 'tủ', (380, 900)),
    ('Công tơ điện tử', '0,4 kV', 'chiếc', (1.2, 2.5)),
]


def make_power(rng):
    feats = []
    for code, name, c, r in UNITS:
        feats.append({'type': 'Feature', 'properties': {'ma_dv': code, 'ten_don_vi': name},
                      'geometry': rect(c, r, dx=0.025, dy=0.02)})
    write_geojson(os.path.join(OUT, 'vung_dien_luc.geojson'), 'vung_dien_luc', feats)

    header = ['ma_tai_san', 'ma_dv', 'loai_tai_san', 'cap_dien_ap', 'so_luong',
              'don_vi_tinh', 'nguyen_gia_trieu_dong', 'nam_van_hanh']
    rows, k = [], 1
    for code, _name, _c, _r in UNITS:
        if code == 'DL06':       # đơn vị chưa có dữ liệu tài sản
            continue
        for loai, cap, dvt, (gmin, gmax) in ASSETS:
            for _ in range(rng.randint(1, 3)):
                if dvt == 'chiếc':
                    sl = rng.randint(800, 6000)
                elif dvt in ('km',):
                    sl = round(rng.uniform(2, 35), 1)
                else:
                    sl = rng.randint(3, 40)
                gia = round(sl * rng.uniform(gmin, gmax), 1)
                key = rng.choice([code, code.lower(), ' ' + code + ' '])  # dữ liệu "bẩn"
                rows.append(['TS{:04d}'.format(k), key, loai, cap, sl, dvt, gia,
                             rng.randint(2005, 2025)])
                k += 1
    rows.append(['TS{:04d}'.format(k), 'DL99', 'Tủ RMU', '22 kV', 2, 'tủ', 1500.0, 2024])

    try:
        from openpyxl import Workbook
        wb = Workbook()
        ws = wb.active
        ws.title = 'tai_san'
        ws.append(header)
        for r in rows:
            ws.append(r)
        ws2 = wb.create_sheet('ghi_chu')
        ws2.append(['Số liệu giả lập phục vụ minh họa plugin – không phải số liệu thực.'])
        wb.save(os.path.join(OUT, 'tai_san_luoi_dien.xlsx'))
    except ImportError:
        print('Không có openpyxl – chỉ tạo bản CSV')
    with io.open(os.path.join(OUT, 'tai_san_luoi_dien.csv'), 'w', encoding='utf-8-sig',
                 newline='') as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    rng = random.Random(2025)
    make_wards(rng)
    make_power(rng)
    print('Đã tạo dữ liệu mẫu tại', os.path.abspath(OUT))
    for f in sorted(os.listdir(OUT)):
        print('  -', f)
