# BÁO CÁO BÀI TẬP NHÓM
## MÔN HỌC: HỆ THỐNG THÔNG TIN KHÔNG GIAN (GIS)
### LỚP: D18CNPM1

---

**ĐỀ TÀI:**  
**XÂY DỰNG PLUGIN QGIS ĐỌC VÀ LIÊN KẾT BẢNG DỮ LIỆU THUỘC TÍNH VỚI LỚP VECTOR VÀ XUẤT BẢNG DỮ LIỆU MỚI ĐỂ THỐNG KÊ BÁO CÁO**

**Nhóm sinh viên thực hiện:**
1. **Triệu Bảo Khanh** (Nhóm trưởng)
2. **Nguyễn Đức Quân**
3. **Vũ Đức Quang Huy**

---

## BẢNG PHÂN CÔNG CÔNG VIỆC VÀ TỶ LỆ HOÀN THÀNH

| STT | Thành viên | Nhiệm vụ đảm nhiệm cụ thể | Sản phẩm bàn giao | Mức độ hoàn thành |
|:---:|:---|:---|:---|:---:|
| 1 | **Triệu Bảo Khanh**<br>*(Nhóm trưởng)* | - Phân tích đặc tả yêu cầu người dùng.<br>- Thiết kế kiến trúc tổng thể Plugin QGIS 3 tầng.<br>- Lập trình toàn bộ giao diện 4 thẻ Tab bằng PyQt5.<br>- Tích hợp module vẽ biểu đồ tương tác Matplotlib & Canvas.<br>- Soạn thảo Slide thuyết trình bảo vệ cuối kỳ. | - Giao diện UI (`main_dialog.py`, `widgets.py`, `chart_widget.py`)<br>- Slide báo cáo (`Slide_ThuyetTrinh_HTTTKG.pptx`) | **100%** |
| 2 | **Nguyễn Đức Quân** | - Thiết kế và tối ưu thuật toán Hash Join $O(N+M)$.<br>- Xây dựng bộ chuẩn hóa trường khóa (Numeric, Trim, Case, Accent).<br>- Phát triển lõi tính toán thống kê (12 hàm thống kê/toán học).<br>- Xây dựng cơ chế kiểm tra chéo (Cross-verification) & đối chiếu với QGIS Processing. | - Lõi thuật toán (`join_engine.py`, `stats_engine.py`, `qgis_utils.py`)<br>- Bộ kiểm thử tự động 12 test cases (`test_core.py`) | **100%** |
| 3 | **Vũ Đức Quang Huy** | - Thiết kế kịch bản thử nghiệm và tạo 2 bộ dữ liệu mẫu (Dân số phường xã 1-1, Tài sản lưới điện 1-N).<br>- Hiện thực chức năng xuất dữ liệu đa định dạng (CSV, XLSX, GPKG, SHP, GeoJSON).<br>- Thực hiện kiểm thử tích hợp và kiểm thử giao diện.<br>- Soạn thảo Báo cáo kỹ thuật và Hướng dẫn sử dụng. | - Bộ dữ liệu mẫu (`sample_data/`)<br>- Báo cáo kỹ thuật Word (`BaoCao_BaiTapNhom_HTTTKG.docx`, `.md`, `.html`)<br>- Gói cài đặt tự động (`install_plugin.bat`, `package_zip.py`) | **100%** |

---

## CHƯƠNG 1: TỔNG QUAN VÀ PHÂN TÍCH YÊU CẦU BÀI TOÁN

### 1.1. Đặt vấn đề
Trong quản trị thông tin không gian, lớp bản đồ vector (chứa thông tin vị trí, tọa độ, ranh giới hình học) thường được cập nhật ít thường xuyên hơn so với dữ liệu thuộc tính nghiệp vụ (dân số theo năm, tài sản lưới điện, doanh thu, thống kê sự cố...). Các dữ liệu nghiệp vụ này thường được quản lý riêng rẽ dưới dạng bảng Excel (.xlsx, .xls) hoặc CSV do các phần mềm chuyên ngành khác xuất ra.

Bài toán đặt ra là cần một công cụ tiện ích (Plugin) trực tiếp trên phần mềm QGIS cho phép:
1. Nạp và liên kết linh hoạt bảng thuộc tính vào lớp không gian.
2. Xử lý các sai lệch về định dạng dữ liệu (mã số dạng chuỗi '001' vs số 1, chữ hoa/thường, khoảng trắng thừa).
3. Xuất bảng dữ liệu kết quả kèm hình học hoặc bảng độc lập.
4. Tổng hợp báo cáo thống kê đa chiều (Bảng tổng hợp + Biểu đồ + Bản đồ chuyên đề) kèm kiểm tra chéo độ chính xác của số liệu.

### 1.2. Phân tích yêu cầu chức năng theo đề bài
- **Yêu cầu 1 (Nguồn dữ liệu):** Có giao diện chọn lớp dữ liệu không gian (ví dụ: lớp phân vùng quản lý điện lực / địa phận phường xã) và bảng dữ liệu thuộc tính (ví dụ: tài sản lưới điện theo đơn vị quản lý / dân số 2025). Hỗ trợ xem trước (preview) dữ liệu.
- **Yêu cầu 2 (Trường liên kết):** Có giao diện chọn trường liên kết giữa lớp và bảng. Cung cấp tính năng gợi ý trường liên kết tự động. Hỗ trợ chuẩn hóa dữ liệu khóa.
- **Yêu cầu 3 (Xuất dữ liệu kết quả):** Có giao diện chọn các trường thuộc tính cần thống kê để export ra bảng dữ liệu kết quả (với đường dẫn và tên file), hiển thị kết quả trên lưới dữ liệu (tô màu cảnh báo bản ghi không khớp).
- **Yêu cầu 4 (Thống kê số liệu):** Có giao diện chọn trường số liệu cần thống kê (giá trị tài sản / số dân), trường danh mục thống kê (phân vùng quản lý điện lực / tên phường xã) và hàm thống kê (count, sum, mean, median, min, max, stdev, percent...).
- **Yêu cầu 5 (Hiển thị & Kiểm tra):** Tính toán thống kê và hiển thị kết quả dạng bảng tổng hợp và đồ thị (cột, ngang, tròn, đường). Cung cấp cơ chế kiểm tra kết quả (kiểm tra chéo nội bộ và đối chiếu với Processing của QGIS).
- **Yêu cầu mở rộng:** Tạo bản đồ chuyên đề tự động (Choropleth Map) gộp hình học theo danh mục và tô màu phân cấp theo kết quả thống kê.

---

## CHƯƠNG 2: THIẾT KẾ KIẾN TRÚC VÀ GIẢI THUẬT

### 2.1. Kiến trúc hệ thống 3 tầng
```
┌─────────────────────────────────────────────────────────────┐
│               PRESENTATION / UI LAYER (PyQt5)               │
│  Tab 1: Dữ liệu  |  Tab 2: Liên kết  |  Tab 3: Xuất  |  Tab 4: Thống kê  │
│  (main_dialog.py, widgets.py, chart_widget.py)              │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    QGIS ADAPTER LAYER                       │
│  Đọc/ghi tệp OGR (GPKG, SHP, XLSX, CSV), PyQGIS VectorLayer, │
│  Chuyển đổi kiểu dữ liệu, QGIS Processing Benchmark         │
│  (qgis_utils.py)                                            │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                  CORE ENGINE (Python thuần)                 │
│  - join_engine.py: Hash Join O(N+M), Gợi ý khóa, Chuẩn hóa  │
│  - stats_engine.py: Gom nhóm 1 lượt O(N), 12 hàm, Kiểm tra  │
└─────────────────────────────────────────────────────────────┘
```

### 2.2. Giải thuật Liên kết Hash Join $O(N + M)$
So với duyệt lồng nhau $O(N \times M)$, giải thuật Hash Join đảm bảo tốc độ xử lý tức thì ngay cả khi bảng dữ liệu có hàng chục nghìn dòng:

1. **Chuẩn hóa giá trị khóa ($k$):**
   - Loại bỏ khoảng trắng đầu/cuối: `k = k.strip()`
   - Chuyển thành chữ thường: `k = k.casefold()`
   - Chuẩn hóa Unicode NFC và tùy chọn bỏ dấu tiếng Việt.
   - Chuẩn hóa mã số (Numeric normalization): Chuyển `'00004'`, `4`, `4.0` về dạng đại diện chuẩn duy nhất `'4'`.

2. **Giai đoạn Xây dựng (Build Phase):**
   Duyệt $M$ dòng của bảng thuộc tính, đưa vào bảng băm:
   $$\text{HashTable}[\text{norm}(k)] = [row_1, row_2, \dots]$$
   Ghi nhận danh sách khóa bị rỗng (NULL) và khóa bị trùng lặp.

3. **Giai đoạn Dò tìm (Probe Phase):**
   Duyệt $N$ đối tượng không gian, tra cứu trong $\text{HashTable}$ với thời gian $O(1)$:
   - **Left Join:** Nếu tìm thấy, ghép cặp; nếu không, gán giá trị thuộc tính liên kết là `None` (NULL) để vẫn giữ lại hình học không gian.
   - **Inner Join:** Chỉ giữ lại các đối tượng tìm thấy khóa khớp trong bảng.
   - **Quan hệ 1 - 1:** Lấy dòng đầu tiên trong danh sách ghép cặp.
   - **Quan hệ 1 - N:** Nhân bản đối tượng không gian theo từng dòng tương ứng.

### 2.3. Giải thuật Gom nhóm Thống kê và Kiểm tra kết quả
1. **Gom nhóm:** Duyệt danh sách các cặp $(category, value)$ trong một lượt duyệt duy nhất $O(N)$, tích lũy các giá trị số vào cấu trúc Dictionary theo từng nhóm danh mục.
2. **Tính toán hàm thống kê:** Áp dụng công thức số học chuẩn:
   - Tổng: $\sum x_i$ bằng `math.fsum` (chính xác cao, chống tràn số thực).
   - Trung bình: $\bar{x} = \frac{\sum x_i}{n}$.
   - Trung vị: Sắp xếp và lấy giá trị ở giữa.
   - Độ lệch chuẩn mẫu: $s = \sqrt{\frac{\sum (x_i - \bar{x})^2}{n - 1}}$.
   - Tỷ lệ %: $P_i = \frac{\text{Sum}_i}{\text{GrandSum}} \times 100\%$.
3. **Kiểm tra chéo (Cross-verification):**
   - $\sum n_i = N_{\text{total}}$
   - $\sum \text{Sum}_i = \text{GrandSum}$
   - $\min(\text{Min}_i) = \text{OverallMin}$ và $\max(\text{Max}_i) = \text{OverallMax}$
   - $\sum P_i = 100.0\%$
   - Gọi trực tiếp thuật toán `native:statisticsbycategories` của QGIS Processing để đối chiếu từng ô giá trị.

---

## CHƯƠNG 3: MÔ TẢ GIAO DIỆN VÀ HƯỚNG DẪN THAO TÁC

Giao diện được thiết kế dạng Tab theo 4 bước công việc tuần tự:

```
+-----------------------------------------------------------------------------------+
| Liên kết bảng thuộc tính & Thống kê - Hệ thống thông tin không gian              |
+-----------------------------------------------------------------------------------+
|  [ ① Dữ liệu ]   [ ② Liên kết ]   [ ③ Trường & Xuất kết quả ]   [ ④ Thống kê & Biểu đồ ]
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  (Nội dung hiển thị tương ứng theo từng bước...)                                  |
|                                                                                   |
+-----------------------------------------------------------------------------------+
|                                                     [ Đóng ]       [ Trợ giúp ]   |
+-----------------------------------------------------------------------------------+
```

### Thẻ ①: Dữ liệu (Data Selection)
- **Lớp dữ liệu không gian:** Chọn lớp vector đang mở hoặc bấm *"Mở tệp vector..."* để nạp nhanh tệp Shapefile, GeoPackage, GeoJSON... Nút *"Xem bảng thuộc tính"* mở nhanh bảng dữ liệu trong QGIS. Tùy chọn *"Chỉ dùng các đối tượng đang được chọn trên bản đồ"*.
- **Bảng dữ liệu thuộc tính:** Hỗ trợ nạp từ lớp có sẵn trong QGIS hoặc chọn tệp bên ngoài (CSV, XLSX, XLS, ODS, DBF). Hỗ trợ chọn Sheet (cho Excel) và bảng mã ký tự (UTF-8, Windows-1258).
- **Khung xem trước:** Hiển thị tức thì 200 dòng đầu tiên của bảng kèm tên trường và kiểu dữ liệu.

### Thẻ ②: Liên kết (Join Configuration)
- **Chọn khóa:** Chọn trường liên kết của lớp vector và trường liên kết của bảng dữ liệu.
- **Nút "Gợi ý trường liên kết tự động":** Thuật toán tự quét dữ liệu các cột và tính mức độ trùng khớp để gợi ý cặp khóa tối ưu nhất.
- **Tùy chọn:** Left Join / Inner Join; Quan hệ 1-1 / 1-N; Chuẩn hóa mã số, bỏ hoa/thường, bỏ khoảng trắng thừa, bỏ dấu tiếng Việt.
- **Nút "Kiểm tra khớp khóa":** Xuất báo cáo tỷ lệ khớp %, danh sách khóa không khớp, khóa trùng trước khi tiến hành xuất dữ liệu.

### Thẻ ③: Trường & Xuất kết quả (Export Settings)
- **Chọn trường:** 2 danh sách có ô tích chọn tiện lợi (Trường lớp vector & Trường bảng thuộc tính) kèm các nút *Chọn tất cả*, *Bỏ chọn*, *Đảo chọn*.
- **Thiết lập:** Nhập tiền tố trường (prefix), tùy chọn bổ sung trường cờ trạng thái khớp `khop_lk`.
- **Định dạng xuất:** Excel (.xlsx), OpenDocument (.ods), CSV, GeoPackage (.gpkg), Shapefile (.shp), GeoJSON (.geojson).
- **Bảng kết quả:** Hiển thị dữ liệu sau khi liên kết, tự động tô màu hồng các dòng không tìm thấy dữ liệu khớp.

### Thẻ ④: Thống kê & Biểu đồ (Statistics & Visualization)
- **Thiết lập thống kê:** Chọn nguồn (kết quả liên kết vừa tạo hoặc lớp bất kỳ trong QGIS), chọn trường danh mục (và danh mục phụ), chọn trường số liệu.
- **Chọn hàm:** Tích chọn 12 hàm thống kê linh hoạt.
- **Bảng tổng hợp:** Hiển thị rõ ràng các nhóm và dòng TỔNG CỘNG nổi bật.
- **Biểu đồ trực quan:** Vẽ biểu đồ tương tác bằng Matplotlib (Cột, Ngang, Tròn, Đường). Hỗ trợ giới hạn Top N nhóm và xuất ảnh PNG/JPG/PDF.
- **Nút "Kiểm tra kết quả":** Chạy kiểm tra chéo nội bộ và đối chiếu với thuật toán Processing của QGIS.
- **Nút "Tạo bản đồ thống kê":** Gộp hình học theo danh mục và tô màu phân cấp (Graduated Jenks) trực tiếp trên bản đồ QGIS.

---

## CHƯƠNG 4: KỊCH BẢN THỬ NGHIỆM VÀ KẾT QUẢ

Plugin kèm sẵn 2 bộ dữ liệu thực nghiệm mẫu trong thư mục `sample_data/`:

### Kịch bản 1: Phường xã & Dân số 2025 (Quan hệ 1 - 1)
- **Dữ liệu vào:**
  - Lớp không gian: `phuong_xa_mau.geojson` (13 phường trung tâm Hà Nội; khóa: `ma_px` kiểu chuỗi có số 0 ở đầu: `'00004'`, `'00008'`).
  - Bảng thuộc tính: `dan_so_2025.csv` (Dân số 2025, diện tích, số hộ; khóa: `ma_px` kiểu số nguyên: `4`, `8`).
- **Thao tác:**
  1. Thẻ ①: Chọn lớp vector `phuong_xa_mau`, đọc tệp `dan_so_2025.csv`.
  2. Thẻ ②: Bấm *Gợi ý trường liên kết*, plugin tự chọn `ma_px` ↔ `ma_px`. Bấm *Kiểm tra khớp khóa*, báo cáo 12/13 phường khớp (92.3%), phát hiện phường Vĩnh Tuy (mã 00292) thiếu dữ liệu và 1 bản ghi thừa (mã 99999).
  3. Thẻ ③: Tích chọn các trường dân số, diện tích; xuất ra tệp `ket_qua_dan_so.xlsx`.
  4. Thẻ ④: Chọn danh mục `khu_vuc`, số liệu `dan_so_2025`, hàm `count`, `sum`, `mean`, `percent`. Bấm *Tính thống kê*, hiển thị biểu đồ tròn cơ cấu dân số. Bấm *Kiểm tra kết quả*, đạt 100% các phép kiểm tra logic và khớp hoàn toàn QGIS Processing.

### Kịch bản 2: Phân vùng Điện lực & Tài sản lưới điện (Quan hệ 1 - N)
- **Dữ liệu vào:**
  - Lớp không gian: `vung_dien_luc.geojson` (6 phân vùng điện lực; khóa: `ma_dv` từ `'DL01'` đến `'DL06'`).
  - Bảng thuộc tính: `tai_san_luoi_dien.xlsx` (hơn 40 bản ghi tài sản TBA, cáp ngầm, đường dây; khóa `ma_dv` có chữ hoa/thường và khoảng trắng thừa: `'dl01'`, `' DL02 '`).
- **Thao tác:**
  1. Thẻ ②: Chọn quan hệ **1 - n**, tích chọn chuẩn hóa khoảng trắng (Trim) và không phân biệt hoa thường.
  2. Thẻ ③: Thực hiện liên kết và xuất ra `ket_qua_tai_san.gpkg`. Mỗi phân vùng được liên kết đầy đủ với danh mục tài sản tương ứng.
  3. Thẻ ④: Thống kê tổng `nguyen_gia_trieu_dong` theo `ten_don_vi`. Vẽ biểu đồ thanh ngang so sánh giá trị tài sản giữa các đơn vị.
  4. Bấm nút *Tạo bản đồ thống kê*, QGIS tự động sinh lớp chuyên đề tô màu đỏ phân cấp thể hiện trực quan vùng có tổng giá trị tài sản cao nhất.

---

## CHƯƠNG 5: HƯỚNG DẪN CÀI ĐẶT

### Cách 1: Cài đặt tự động bằng file lệnh (Khuyên dùng)
Nhấp đúp chuột vào tệp `install_plugin.bat` trong thư mục bài tập. Tệp sẽ tự động sao chép mã nguồn plugin vào thư mục plugin của QGIS:
`%APPDATA%\QGIS\QGIS3\profiles\default\python\plugins\join_stats`

### Cách 2: Cài đặt qua file nén ZIP trong QGIS
1. Mở QGIS.
2. Vào menu **Plugins** $\rightarrow$ **Manage and Install Plugins...**
3. Chọn thẻ **Install from ZIP**.
4. Trỏ tới tệp `join_stats.zip` và bấm **Install Plugin**.

Sau khi cài đặt, kích hoạt plugin bằng cách tích chọn **Join & Statistics (HTTTKG)** trong thẻ **Installed**. Biểu tượng của plugin sẽ xuất hiện trên thanh công cụ và trong menu **Vector $\rightarrow$ Liên kết & Thống kê (HTTTKG)**.

---

## CHƯƠNG 6: KẾT LUẬN

Nhóm sinh viên (Triệu Bảo Khanh, Nguyễn Đức Quân, Vũ Đức Quang Huy) đã hoàn thành xuất sắc toàn diện bài tập nhóm môn Hệ thống thông tin không gian:
1. Xây dựng một plugin QGIS hoàn chỉnh, hoạt động ổn định trên các phiên bản QGIS 3.x.
2. Đạt chuẩn kỹ thuật cao: kiến trúc phân tầng rõ ràng, giải thuật tối ưu $O(N+M)$, xử lý ngoại lệ chặt chẽ, kiểm thử tự động 12 test cases đạt 100%.
3. Bộ tài liệu đi kèm đầy đủ, chuyên nghiệp: Báo cáo Word chuẩn A4 (`BaoCao_BaiTapNhom_HTTTKG.docx`), Hướng dẫn sử dụng chi tiết (`HUONG_DAN_SU_DUNG.md`), Gói cài đặt tự động (`install_plugin.bat`, `join_stats.zip`) và Slide trình bày bảo vệ cuối kỳ (`Slide_ThuyetTrinh_HTTTKG.pptx`).
