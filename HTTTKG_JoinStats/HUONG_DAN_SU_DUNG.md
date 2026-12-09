# HƯỚNG DẪN CÀI ĐẶT VÀ SỬ DỤNG PLUGIN QGIS
## JOIN & STATISTICS (HTTTKG)
**Môn học:** Hệ thống thông tin không gian  
**Nhóm tác giả:** Triệu Bảo Khanh, Nguyễn Đức Quân, Vũ Đức Quang Huy  
**Lớp:** D18CNPM1

---

## 1. CÀI ĐẶT PLUGIN VÀO QGIS

### Cách 1: Chạy file cài đặt tự động (Dành cho Windows)
Trong thư mục `HTTTKG_JoinStats`, nhấp đúp vào tệp:
`install_plugin.bat`
Tệp lệnh sẽ tự động nhận diện thư mục QGIS và cài đặt plugin trong 1 giây.

### Cách 2: Cài đặt từ tệp nén ZIP trực tiếp trong QGIS
1. Mở phần mềm **QGIS** (phiên bản 3.16 trở lên).
2. Vào menu: **Plugins** $\rightarrow$ **Manage and Install Plugins...**
3. Chọn thẻ bên trái: **Install from ZIP**.
4. Bấm vào nút `...` và chọn tệp `join_stats.zip` trong thư mục dự án.
5. Bấm nút **Install Plugin**.

### Cách 3: Cài đặt thủ công
Sao chép thư mục `join_stats` vào thư mục plugins của QGIS:
- **Windows:** `%APPDATA%\QGIS\QGIS3\profiles\default\python\plugins\`
- **Linux:** `~/.local/share/QGIS/QGIS3/profiles/default/python/plugins/`
- **macOS:** `~/Library/Application Support/QGIS/QGIS3/profiles/default/python/plugins/`

Sau khi sao chép, mở QGIS, vào **Plugins** $\rightarrow$ **Manage and Install Plugins...** $\rightarrow$ **Installed** và tích chọn **Join & Statistics (HTTTKG)**.

---

## 2. KHỞI ĐỘNG PLUGIN

Bạn có thể mở giao diện Plugin bằng 2 cách:
1. Nhấp vào biểu tượng của Plugin trên thanh công cụ (Toolbar) của QGIS.
2. Vào thanh menu trên cùng: **Vector** $\rightarrow$ **Liên kết & Thống kê (HTTTKG)** $\rightarrow$ **Liên kết bảng thuộc tính & Thống kê...**

---

## 3. HƯỚNG DẪN SỬ DỤNG CHI TIẾT THEO 4 BƯỚC

### BƯỚC 1: CHỌN DỮ LIỆU (Thẻ ① Dữ liệu)
1. **Lớp dữ liệu không gian (vector):**
   - Chọn một lớp vector có sẵn trong danh sách thả xuống, hoặc bấm **"Mở tệp vector..."** để chọn tệp từ ổ đĩa (ví dụ: `sample_data/phuong_xa_mau.geojson`).
   - Có thể bấm *"Xem bảng thuộc tính"* để mở nhanh bảng dữ liệu trong QGIS.
2. **Bảng dữ liệu thuộc tính:**
   - Chọn **"Đọc từ tệp"**, bấm **"Chọn tệp..."** và trỏ đến tệp bảng số liệu (ví dụ: `sample_data/dan_so_2025.csv` hoặc `sample_data/tai_san_luoi_dien.xlsx`).
   - Chọn Sheet tương ứng (nếu là file Excel nhiều sheet).
   - Chọn bảng mã ký tự (khuyên dùng `UTF-8`).
   - Bấm nút **"Đọc bảng"**.
   - Dữ liệu 200 dòng đầu tiên sẽ hiển thị ngay tại khung **"Xem trước bảng dữ liệu thuộc tính"**.
3. Bấm nút **"Tiếp: Chọn trường liên kết ▶"** để sang Bước 2.

### BƯỚC 2: THIẾT LẬP LIÊN KẾT (Thẻ ② Liên kết)
1. **Chọn trường khóa:**
   - Chọn trường liên kết của lớp không gian (ví dụ: `ma_px`).
   - Chọn trường liên kết của bảng thuộc tính (ví dụ: `ma_px`).
   - Hoặc bấm nút **"Gợi ý trường liên kết tự động"** để plugin tự động quét và chọn cặp trường có tỷ lệ trùng nhau cao nhất.
2. **Tùy chọn liên kết:**
   - **Kiểu liên kết:** 
     - *Left join*: Giữ lại toàn bộ hình học của lớp không gian (kể cả đối tượng không có số liệu).
     - *Inner join*: Chỉ giữ lại các đối tượng có dữ liệu trong bảng.
   - **Quan hệ:**
     - *1 - 1*: Lấy dòng khớp đầu tiên (thường dùng cho dữ liệu dân số, diện tích phường xã).
     - *1 - n*: Mỗi đối tượng nhân bản theo nhiều dòng khớp trong bảng (thường dùng khi 1 phân vùng có nhiều thiết bị điện, nhiều tài sản).
   - **Chuẩn hóa khóa:** Tích chọn *Chuẩn hóa mã số* (để số `4` khớp với chuỗi `'00004'`), *Không phân biệt hoa/thường*, *Bỏ khoảng trắng đầu/cuối*.
3. **Kiểm tra khớp khóa:**
   - Bấm nút **"Kiểm tra khớp khóa"** để xem báo cáo tỷ lệ khớp %, danh sách khóa không khớp, khóa trùng lặp trước khi xuất dữ liệu.
4. Bấm nút **"Tiếp: Chọn trường & xuất kết quả ▶"** để sang Bước 3.

### BƯỚC 3: CHỌN TRƯỜNG & XUẤT KẾT QUẢ (Thẻ ③)
1. **Chọn các trường đưa vào kết quả:**
   - Cột trái: Tích chọn các trường cần giữ lại của lớp vector.
   - Cột phải: Tích chọn các trường muốn bổ sung từ bảng thuộc tính.
   - Dùng các nút tiện ích: *Chọn tất cả*, *Bỏ chọn*, *Đảo chọn*.
2. **Thiết lập xuất:**
   - Nhập tiền tố trường nếu muốn (ví dụ: `ds_` hoặc `ts_`).
   - Tích chọn *"Thêm trường trạng thái khớp 'khop_lk'"* (1 là khớp, 0 là không khớp).
   - Chọn **Định dạng xuất:**
     - Nếu chỉ cần bảng: Chọn **Excel (.xlsx)** hoặc **CSV (.csv)**.
     - Nếu muốn xuất lớp không gian đầy đủ (kèm hình học tọa độ): Chọn **GeoPackage (.gpkg)**, **ESRI Shapefile (.shp)** hoặc **GeoJSON (.geojson)**.
   - Bấm **"Chọn..."** để đặt đường dẫn và tên tệp lưu kết quả.
3. **Thực thi:**
   - Bấm **"Liên kết & Xuất tệp"** (hoặc bấm *"Liên kết (tạo lớp tạm)"* nếu chỉ muốn xem thử nghiệm trên bộ nhớ).
   - Bảng kết quả sẽ hiển thị ngay phía dưới. Những dòng không tìm thấy dữ liệu khớp sẽ được tự động tô nền màu hồng để người dùng dễ nhận biết.
4. Bấm nút **"Tiếp: Thống kê ▶"** để sang Bước 4.

### BƯỚC 4: THỐNG KÊ & BIỂU ĐỒ BÁO CÁO (Thẻ ④)
1. **Thiết lập thống kê:**
   - Nguồn dữ liệu: Tự động chọn kết quả liên kết vừa tạo ở Bước 3.
   - **Trường danh mục thống kê:** Chọn trường phân nhóm (ví dụ: `khu_vuc`, `ten_don_vi`, `loai_tai_san`...).
   - **Trường số liệu cần thống kê:** Chọn cột số liệu (ví dụ: `dan_so_2025`, `nguyen_gia_trieu_dong`, `so_luong`...).
   - **Hàm thống kê:** Tích chọn các hàm cần tính (ví dụ: `count`, `sum`, `mean`, `median`, `min`, `max`, `percent`...).
   - Chọn tiêu chí sắp xếp kết quả (theo Tên danh mục hoặc theo giá trị hàm thống kê).
2. **Tính toán & Trực quan:**
   - Bấm nút **"Tính thống kê"**:
     - Bảng tổng hợp số liệu hiển thị chi tiết theo từng nhóm và có dòng **TỔNG CỘNG** tô màu xanh nổi bật.
     - Biểu đồ tương tác tự động vẽ bên cạnh. Bạn có thể chọn loại biểu đồ: **Biểu đồ cột**, **Biểu đồ thanh ngang**, **Biểu đồ tròn (cơ cấu %)**, **Biểu đồ đường**.
     - Có thể bấm **"Lưu ảnh..."** để xuất đồ thị ra tệp ảnh PNG/JPG/PDF chèn vào bài báo cáo.
     - Bấm **"Xuất bảng thống kê..."** để lưu bảng tổng hợp ra file Excel (.xlsx) hoặc CSV.
3. **Kiểm tra kết quả (Verification Engine):**
   - Bấm nút **"Kiểm tra kết quả"**:
     - Khung kết quả phía dưới sẽ hiển thị chi tiết các phép kiểm tra chéo nội bộ (tổng nhóm = tổng cộng, min/max nhóm = min/max toàn thể, tổng phần trăm = 100%).
     - Tự động gọi thuật toán `native:statisticsbycategories` của QGIS Processing để đối chiếu từng ô số liệu và in ra kết luận xác nhận độ tin cậy.
4. **Tạo bản đồ thống kê chuyên đề:**
   - Bấm nút **"Tạo bản đồ thống kê"**:
   - Plugin sẽ tự động gom gộp hình học (unary union) theo danh mục và áp dụng phương pháp phân màu chuyên đề (Graduated Color Jenks) trực tiếp lên cửa sổ bản đồ QGIS!

---

## 4. HỖ TRỢ & LIÊN HỆ
Nhóm sinh viên thực hiện:
- **Triệu Bảo Khanh**
- **Nguyễn Đức Quân**
- **Vũ Đức Quang Huy**  
*Môn học: Hệ thống thông tin không gian - Lớp D18CNPM1*
