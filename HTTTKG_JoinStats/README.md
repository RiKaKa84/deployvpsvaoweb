# BÀI TẬP NHÓM MÔN HỆ THỐNG THÔNG TIN KHÔNG GIAN (GIS)
## PLUGIN QGIS: JOIN & STATISTICS (HTTTKG)
### LỚP: D18CNPM1

> **Chủ đề:** Xây dựng Plugin đọc và liên kết bảng dữ liệu thuộc tính với 1 lớp dữ liệu không gian (vector) có sẵn và export ra bảng dữ liệu mới với các thuộc tính liên kết để thống kê báo cáo.

---

### THÀNH VIÊN NHÓM VÀ PHÂN CÔNG CÔNG VIỆC:
1. **Triệu Bảo Khanh** (Nhóm trưởng) - Thiết kế kiến trúc phần mềm, Lập trình giao diện UI 4 Tabs (PyQt5), Tích hợp đồ thị trực quan Matplotlib & Soạn thảo Slide thuyết trình.
2. **Nguyễn Đức Quân** - Lập trình Core Engine, Thuật toán Hash Join $O(N+M)$, Bộ chuẩn hóa trường khóa, Lõi tính toán 12 hàm thống kê & Module kiểm tra chéo (Verification Engine).
3. **Vũ Đức Quang Huy** - Thiết kế 2 bộ dữ liệu mẫu thực nghiệm, Chức năng xuất dữ liệu đa định dạng (GPKG, SHP, XLSX, CSV), Bộ kiểm thử tự động 12 Unit Tests, Báo cáo kỹ thuật Word & Hướng dẫn sử dụng.

---

### CẤU TRÚC THƯ MỤC DỰ ÁN:
```
HTTTKG_JoinStats/
├── join_stats/                       # Thư mục mã nguồn Plugin QGIS
│   ├── __init__.py                   # classFactory nạp plugin vào QGIS
│   ├── plugin.py                     # Đăng ký toolbar icon và Vector menu
│   ├── metadata.txt                  # Thông tin mô tả plugin theo chuẩn QGIS 3
│   ├── icon.png                      # Biểu tượng Plugin 64x64
│   ├── qgis_utils.py                 # Tầng kết nối QGIS (OGR I/O, Processing benchmark, Choropleth map)
│   ├── core/                         # Lõi thuật toán độc lập (Python thuần)
│   │   ├── __init__.py
│   │   ├── join_engine.py            # Thuật toán Hash Join O(N+M), Gợi ý khóa, Chuẩn hóa
│   │   └── stats_engine.py           # Gom nhóm thống kê 1 lượt O(N), 12 hàm, Kiểm tra chéo
│   ├── ui/                           # Giao diện người dùng (PyQt5)
│   │   ├── __init__.py
│   │   ├── main_dialog.py            # Hộp thoại chính với 4 Tabs tuần tự
│   │   ├── widgets.py                # CheckableList, DataTable chỉ đọc
│   │   └── chart_widget.py           # Biểu đồ Matplotlib tương tác (Cột, Ngang, Tròn, Đường)
│   └── help/
│       └── huong_dan.html            # Tài liệu trợ giúp HTML tích hợp sẵn trong plugin
│
├── sample_data/                      # Dữ liệu thử nghiệm mẫu (Kèm 2 kịch bản thực tế)
│   ├── phuong_xa_mau.geojson         # Lớp vector ranh giới phường xã
│   ├── dan_so_2025.csv               # Bảng dân số, số hộ, diện tích (Quan hệ 1-1)
│   ├── vung_dien_luc.geojson         # Lớp vector phân vùng quản lý điện lực
│   ├── tai_san_luoi_dien.csv         # Bảng tài sản lưới điện TBA, cáp, đường dây (Quan hệ 1-N)
│   └── tai_san_luoi_dien.xlsx        # Bản Excel nhiều bản ghi có chữ hoa/thường, khoảng trắng
│
├── tests/                            # Bộ kiểm thử tự động
│   └── test_core.py                  # 12 Unit Test cases kiểm tra toàn diện giải thuật
│
├── tools/                            # Công cụ hỗ trợ và sinh tài liệu
│   ├── make_icon.py                  # Tạo icon.png chuẩn
│   ├── make_sample_data.py           # Sinh dữ liệu mẫu thử nghiệm
│   ├── make_report_docx.py           # Sinh Báo cáo kỹ thuật Word .docx
│   └── make_presentation_pptx.py     # Sinh Slide thuyết trình PowerPoint .pptx
│
├── install_plugin.bat                # File cài đặt tự động 1-click vào QGIS (Windows)
├── package_zip.py                    # Script đóng gói tệp cài đặt zip
├── join_stats.zip                    # Tệp cài đặt chuẩn qua "Install from ZIP" trong QGIS
├── BaoCao_BaiTapNhom_HTTTKG.docx     # BÁO CÁO BÀI TẬP NHÓM ĐỊNH DẠNG WORD CHUẨN
├── Slide_ThuyetTrinh_HTTTKG.pptx     # SLIDE BÁO CÁO BẢO VỆ CUỐI KỲ (60% ĐIỂM)
├── BAO_CAO_BAI_TAP_NHOM.md           # Báo cáo dạng Markdown
└── HUONG_DAN_SU_DUNG.md              # Sổ tay hướng dẫn cài đặt & sử dụng chi tiết
```

---

### HƯỚNG DẪN CHẠY KIỂM THỬ:
Để chạy 12 Unit Tests kiểm tra tính toàn vẹn của thuật toán (không cần mở QGIS):
```bash
python -m unittest discover -s tests -v
```

### CÀI ĐẶT NHANH:
- **Windows:** Chạy file `install_plugin.bat`.
- **Trong QGIS:** Mở QGIS $\rightarrow$ Plugins $\rightarrow$ Manage and Install Plugins $\rightarrow$ Install from ZIP $\rightarrow$ Chọn `join_stats.zip`.
