# -*- coding: utf-8 -*-
"""Tạo bảng số liệu thống kê cho 63 tỉnh thành Việt Nam (Dân số, GRDP, Vùng kinh tế)."""
import csv
import io
import json
import os
import random

PROV_FILE = r'C:\Users\Raphael Da Silva\sample_data\vietnam_provinces.geojson'
CSV_OUT = r'C:\Users\Raphael Da Silva\sample_data\thong_ke_63_tinh_thanh.csv'

with io.open(PROV_FILE, 'r', encoding='utf-8') as f:
    data = json.load(f)

# Phân loại vùng kinh tế theo tên
def get_region(name):
    name = name.lower()
    if any(k in name for k in ['ha noi', 'hai phong', 'hai duong', 'hung yen', 'bac ninh', 'ha nam', 'nam dinh', 'ninh binh', 'thai binh', 'vinh phuc']):
        return 'Đồng bằng sông Hồng'
    if any(k in name for k in ['ha giang', 'cao bang', 'bac kan', 'tuyen quang', 'lao cai', 'yen bai', 'thai nguyen', 'lang son', 'bac giang', 'phu tho', 'dien bien', 'lai chau', 'son la', 'hoa binh']):
        return 'Trung du và miền núi phía Bắc'
    if any(k in name for k in ['thanh hoa', 'nghe an', 'ha tinh', 'quang binh', 'quang tri', 'thua thien hue', 'da nang', 'quang nam', 'quang ngai', 'binh dinh', 'phu yen', 'khanh hoa', 'ninh thuan', 'binh thuan']):
        return 'Bắc Trung Bộ và Duyên hải miền Trung'
    if any(k in name for k in ['kon tum', 'gia lai', 'dak lak', 'dak nong', 'lam dong']):
        return 'Tây Nguyên'
    if any(k in name for k in ['ho chi minh', 'ba ria', 'binh duong', 'binh phuoc', 'dong nai', 'tay ninh']):
        return 'Đông Nam Bộ'
    return 'Đồng bằng sông Cửu Long'

rng = random.Random(2026)
rows = []
for i, feat in enumerate(data['features']):
    name = feat['properties'].get('Name', f'Tinh_{i}')
    region = get_region(name)
    
    # Số liệu mô phỏng thực tế
    if 'ho chi minh' in name.lower():
        pop = 9456700
        grdp = 1620000
    elif 'ha noi' in name.lower():
        pop = 8520000
        grdp = 1350000
    elif 'da nang' in name.lower() or 'hai phong' in name.lower():
        pop = rng.randint(1200000, 2100000)
        grdp = rng.randint(200000, 400000)
    else:
        pop = rng.randint(650000, 3800000)
        grdp = rng.randint(50000, 280000)
        
    area = rng.randint(800, 16000)
    density = round(pop / area)
    
    rows.append([
        f"VN_{i+1:02d}",
        name,
        region,
        pop,
        area,
        density,
        grdp
    ])

# Ghi ra CSV (UTF-8)
with io.open(CSV_OUT, 'w', encoding='utf-8', newline='') as f:
    w = csv.writer(f)
    w.writerow(['ma_tinh', 'ten_tinh', 'vung_kinh_te', 'dan_so_nguoi', 'dien_tich_km2', 'mat_do_nguoi_km2', 'grdp_ty_dong'])
    w.writerows(rows)

print("Da tao bang so lieu 63 tinh thanh thanh cong:", CSV_OUT)
