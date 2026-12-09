# -*- coding: utf-8 -*-
"""Tạo slide báo cáo PowerPoint (.pptx) chuẩn bị cho buổi bảo vệ cuối kỳ môn HTTTKG."""
import os
import pptx
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

def create_presentation(output_path):
    prs = Presentation()
    prs.slide_width = Inches(13.333)   # Tỷ lệ 16:9 widescreen
    prs.slide_height = Inches(7.5)

    COLOR_PRIMARY = RGBColor(15, 76, 129)     # Deep Blue
    COLOR_SECONDARY = RGBColor(179, 27, 27)   # Deep Red
    COLOR_ACCENT = RGBColor(16, 149, 193)     # Teal/Cyan
    COLOR_BG = RGBColor(248, 250, 252)        # Light background
    COLOR_TEXT = RGBColor(30, 41, 59)         # Dark slate
    COLOR_MUTED = RGBColor(100, 116, 139)     # Gray text
    COLOR_WHITE = RGBColor(255, 255, 255)

    def add_header(slide, title_text, category_text="BÁO CÁO BÀI TẬP NHÓM • HỆ THỐNG THÔNG TIN KHÔNG GIAN"):
        # Header banner
        header_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(1.1))
        tf = header_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        p_cat = tf.paragraphs[0]
        p_cat.text = category_text.upper()
        p_cat.font.size = Pt(11)
        p_cat.font.bold = True
        p_cat.font.color.rgb = COLOR_ACCENT

        p_title = tf.add_paragraph()
        p_title.text = title_text
        p_title.font.size = Pt(24)
        p_title.font.bold = True
        p_title.font.color.rgb = COLOR_PRIMARY
        p_title.space_before = Pt(3)

        # Underline accent
        line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.5), Inches(1.5), Inches(0.05))
        line.fill.solid()
        line.fill.fore_color.rgb = COLOR_SECONDARY
        line.line.fill.background()

    def add_card(slide, left, top, width, height, title, content_bullets, bg_color=RGBColor(241, 245, 249)):
        shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = bg_color
        shape.line.color.rgb = RGBColor(203, 213, 225)
        shape.line.width = Pt(1)

        tf = shape.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.TOP
        tf.margin_left = tf.margin_right = tf.margin_top = Inches(0.25)
        
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(16)
        p.font.bold = True
        p.font.color.rgb = COLOR_PRIMARY

        for b in content_bullets:
            p_b = tf.add_paragraph()
            p_b.text = "• " + b
            p_b.font.size = Pt(13)
            p_b.font.color.rgb = COLOR_TEXT
            p_b.space_before = Pt(6)

    # ================= SLIDE 1: TRANG BÌA =================
    slide_layout = prs.slide_layouts[6] # Blank
    s1 = prs.slides.add_slide(slide_layout)
    
    # Background decor
    bg = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = RGBColor(15, 30, 60)
    bg.line.fill.background()

    top_banner = s1.shapes.add_textbox(Inches(1.0), Inches(0.8), Inches(11.3), Inches(1.0))
    tf1 = top_banner.text_frame
    p1 = tf1.paragraphs[0]
    p1.text = "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG - KHOA CÔNG NGHỆ THÔNG TIN"
    p1.font.size = Pt(13)
    p1.font.bold = True
    p1.font.color.rgb = COLOR_ACCENT

    p1_sub = tf1.add_paragraph()
    p1_sub.text = "BÁO CÁO CHUYÊN ĐỀ BÀI TẬP NHÓM • MÔN HỆ THỐNG THÔNG TIN KHÔNG GIAN"
    p1_sub.font.size = Pt(15)
    p1_sub.font.bold = True
    p1_sub.font.color.rgb = COLOR_WHITE
    p1_sub.space_before = Pt(5)

    title_box = s1.shapes.add_textbox(Inches(1.0), Inches(2.2), Inches(11.3), Inches(2.5))
    tf_title = title_box.text_frame
    tf_title.word_wrap = True
    p_t = tf_title.paragraphs[0]
    p_t.text = "XÂY DỰNG PLUGIN QGIS LIÊN KẾT BẢNG DỮ LIỆU THUỘC TÍNH\nVỚI LỚP VECTOR VÀ THỐNG KÊ BÁO CÁO"
    p_t.font.size = Pt(28)
    p_t.font.bold = True
    p_t.font.color.rgb = RGBColor(255, 215, 0) # Gold

    p_t_sub = tf_title.add_paragraph()
    p_t_sub.text = "Plugin: Join & Statistics (HTTTKG) • Tích hợp PyQt5, Hash Join O(N+M), Biểu đồ & Kiểm tra kết quả"
    p_t_sub.font.size = Pt(15)
    p_t_sub.font.color.rgb = RGBColor(226, 232, 240)
    p_t_sub.space_before = Pt(10)

    info_card = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), Inches(5.0), Inches(11.3), Inches(1.8))
    info_card.fill.solid()
    info_card.fill.fore_color.rgb = RGBColor(24, 43, 73)
    info_card.line.color.rgb = COLOR_ACCENT
    tf_info = info_card.text_frame
    tf_info.word_wrap = True
    tf_info.margin_left = tf_info.margin_top = Inches(0.2)
    
    p_info = tf_info.paragraphs[0]
    p_info.text = "SINH VIÊN THỰC HIỆN (NHÓM 3 THÀNH VIÊN):"
    p_info.font.size = Pt(13)
    p_info.font.bold = True
    p_info.font.color.rgb = COLOR_ACCENT

    members = [
        "Triệu Bảo Khanh (Trưởng nhóm - Thiết kế kiến trúc & Giao diện PyQt5)",
        "Nguyễn Đức Quân (Phát triển lõi thuật toán Hash Join & Engine Thống kê)",
        "Vũ Đức Quang Huy (Bộ dữ liệu mẫu, Kiểm thử phần mềm & Tài liệu báo cáo)"
    ]
    for m in members:
        pm = tf_info.add_paragraph()
        pm.text = "• " + m
        pm.font.size = Pt(12.5)
        pm.font.color.rgb = COLOR_WHITE
        pm.space_before = Pt(2)

    # ================= SLIDE 2: MỤC TIÊU VÀ NỘI DUNG =================
    s2 = prs.slides.add_slide(slide_layout)
    add_header(s2, "NỘI DUNG VÀ MỤC TIÊU CỦA ĐỀ TÀI")
    add_card(s2, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Mục tiêu bài toán GIS thực tiễn",
             ["Tách biệt giữa dữ liệu hình học (lớp vector) và dữ liệu quản lý (CSV, Excel).",
              "Giải quyết nhu cầu ghép nối bảng số liệu vào lớp không gian nhanh chóng.",
              "Thống kê tổng hợp số liệu theo đơn vị hành chính / phân vùng kỹ thuật.",
              "Hiển thị kết quả đa chiều: Bảng số liệu, Biểu đồ thống kê và Bản đồ chuyên đề.",
              "Xác thực và kiểm tra chéo tính đúng đắn của dữ liệu để phục vụ báo cáo."])
    add_card(s2, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Sản phẩm nhóm bàn giao",
             ["Plugin QGIS hoàn chỉnh (Join & Statistics) sẵn sàng cài đặt qua 1-click.",
              "Mã nguồn mô-đun hóa cao: Core Engine độc lập, PyQt5 GUI, QGIS Adapter.",
              "Bộ kiểm thử tự động 12 Unit Tests kiểm tra tính toàn vẹn giải thuật.",
              "2 bộ dữ liệu thực nghiệm mẫu: Dân số phường xã (1-1) & Tài sản lưới điện (1-N).",
              "Bộ tài liệu đầy đủ: Báo cáo Word (.docx), Hướng dẫn sử dụng (.html, .md), Slide (.pptx)."])

    # ================= SLIDE 3: BẢNG PHÂN CÔNG CÔNG VIỆC =================
    s3 = prs.slides.add_slide(slide_layout)
    add_header(s3, "PHÂN CÔNG CÔNG VIỆC VÀ TỶ LỆ ĐÓNG GÓP")
    add_card(s3, Inches(0.8), Inches(1.8), Inches(3.7), Inches(5.0),
             "Triệu Bảo Khanh (33.3%)",
             ["Nhóm trưởng & Kiến trúc sư hệ thống.",
              "Phân tích yêu cầu và thiết kế kiến trúc phần mềm 3 tầng.",
              "Xây dựng trọn vẹn giao diện UI 4 Tab bằng PyQt5.",
              "Tích hợp biểu đồ trực quan Matplotlib & Canvas.",
              "Soạn thảo Slide thuyết trình bảo vệ cuối kỳ."])
    add_card(s3, Inches(4.8), Inches(1.8), Inches(3.7), Inches(5.0),
             "Nguyễn Đức Quân (33.3%)",
             ["Phát triển lõi thuật toán (Core Engine).",
              "Hiện thực thuật toán Hash Join O(N+M) hiệu năng cao.",
              "Xây dựng bộ chuẩn hóa trường khóa (Numeric, Trim, Accent).",
              "Hiện thực 12 hàm thống kê (Sum, Mean, Median, Stdev, %...).",
              "Thiết kế cơ chế kiểm tra chéo & đối chiếu QGIS Processing."])
    add_card(s3, Inches(8.8), Inches(1.8), Inches(3.7), Inches(5.0),
             "Vũ Đức Quang Huy (33.3%)",
             ["Kiểm thử và Xây dựng dữ liệu.",
              "Thiết kế 2 bộ dữ liệu mẫu (GeoJSON, CSV, Excel XLSX).",
              "Xây dựng kịch bản kiểm thử & thực thi 12 Unit Test cases.",
              "Tích hợp xuất dữ liệu đa định dạng (GPKG, SHP, XLSX, CSV).",
              "Soạn thảo Báo cáo kỹ thuật chi tiết (.docx) & Hướng dẫn sử dụng."])

    # ================= SLIDE 4: KIẾN TRÚC PHẦN MỀM =================
    s4 = prs.slides.add_slide(slide_layout)
    add_header(s4, "KIẾN TRÚC TỔNG THỂ PLUGIN (3 TẦNG ĐỘC LẬP)")
    add_card(s4, Inches(0.8), Inches(1.8), Inches(3.7), Inches(5.0),
             "1. Core Engine (Python thuần)",
             ["join_engine.py: Thuật toán Hash Join, tự động gợi ý trường khóa, hỗ trợ Left/Inner & 1-1/1-N.",
              "stats_engine.py: Bộ gom nhóm thống kê một lượt duyệt O(N), 12 hàm toán học/thống kê.",
              "verify_engine: Kiểm tra chéo tổng các nhóm và đối chiếu tham chiếu.",
              "Ưu điểm: Không phụ thuộc QGIS, kiểm thử đơn vị cực nhanh và ổn định."])
    add_card(s4, Inches(4.8), Inches(1.8), Inches(3.7), Inches(5.0),
             "2. QGIS Adapter Layer",
             ["qgis_utils.py: Cầu nối giữa Core Engine và hệ sinh thái PyQGIS.",
              "Đọc/ghi tệp đa định dạng qua OGR và DelimitedText.",
              "Chuyển đổi kiểu dữ liệu an toàn (QVariant -> Python types).",
              "Tạo lớp Memory Layer hiển thị kết quả tức thì không khóa tệp.",
              "Gọi thuật toán Processing 'Statistics by categories' để đối chiếu."])
    add_card(s4, Inches(8.8), Inches(1.8), Inches(3.7), Inches(5.0),
             "3. Presentation UI Layer",
             ["main_dialog.py: Hộp thoại chính với 4 Tabs theo quy trình chuẩn.",
              "widgets.py: CheckableList với nút chọn tất cả/đảo chọn, DataTable chỉ đọc tối ưu hiển thị.",
              "chart_widget.py: Tích hợp Matplotlib vẽ biểu đồ đa dạng (cột, thanh ngang, tròn, đường).",
              "Tự động tô màu cảnh báo dòng dữ liệu không khớp."])

    # ================= SLIDE 5: THUẬT TOÁN HASH JOIN =================
    s5 = prs.slides.add_slide(slide_layout)
    add_header(s5, "GIẢI THUẬT LIÊN KẾT DỮ LIỆU (HASH JOIN O(N+M))")
    add_card(s5, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Các bước thực hiện Hash Join",
             ["Bước 1 - Chuẩn hóa trường khóa (Normalize):",
              "  • Cắt khoảng trắng (Trim), chuyển chữ thường (Case-insensitive).",
              "  • Chuẩn hóa mã số (Numeric): '00004' = 4 = '4.0'.",
              "  • Tùy chọn loại bỏ dấu tiếng Việt ('Đống Đa' = 'Dong Da').",
              "Bước 2 - Xây dựng Bảng băm (Build Phase):",
              "  • Duyệt M dòng bảng thuộc tính, băm vào Dictionary: Key -> [Row IDs].",
              "Bước 3 - Dò tìm & Khớp cặp (Probe Phase):",
              "  • Duyệt N đối tượng không gian, tra cứu Dict với thời gian O(1).",
              "Bước 4 - Xuất dữ liệu & Báo cáo chất lượng Join."])
    add_card(s5, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Tính năng mở rộng nổi bật",
             ["Hỗ trợ đầy đủ Left Join (giữ không gian) & Inner Join (chỉ lấy đối tượng khớp).",
              "Hỗ trợ cả quan hệ 1 - 1 và quan hệ 1 - N (một phân vùng nhân bản nhiều thiết bị).",
              "Tính năng 'Gợi ý trường liên kết tự động':",
              "  • Quét các cặp cột và tính tỷ lệ giao tập giá trị (Intersection Rate).",
              "  • Tự động chọn cặp khóa tối ưu nhất mà không cần người dùng tìm kiếm thủ công.",
              "Khung kiểm tra khớp khóa trước khi chạy (Join Pre-check Report):",
              "  • Thống kê tỷ lệ %, phát hiện khóa trùng và các khóa bị rỗng (NULL)."])

    # ================= SLIDE 6: GIAO DIỆN THẺ 1 & 2 =================
    s6 = prs.slides.add_slide(slide_layout)
    add_header(s6, "GIAO DIỆN: THẺ ① CHỌN DỮ LIỆU & THẺ ② LIÊN KẾT")
    add_card(s6, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Thẻ ①: Dữ liệu (Data Selection)",
             ["Chọn lớp không gian vector từ QGIS Canvas hoặc mở tệp trực tiếp.",
              "Hỗ trợ đọc bảng thuộc tính từ tệp đa dạng: CSV, Excel (.xlsx, .xls), ODS, DBF.",
              "Tự động quét danh sách Sheet trong tệp Excel nhiều trang tính.",
              "Hỗ trợ lựa chọn bảng mã ký tự (UTF-8, Windows-1258 tiếng Việt...).",
              "Khung xem trước bảng dữ liệu (Preview Table) hiển thị trực tiếp 200 dòng kèm kiểu dữ liệu trường."])
    add_card(s6, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Thẻ ②: Liên kết (Join Configuration)",
             ["Chọn trường khóa tương ứng của lớp vector và bảng dữ liệu.",
              "Nút 'Gợi ý trường liên kết tự động' tiện lợi.",
              "Lựa chọn kiểu liên kết (Left Join / Inner Join) và quan hệ (1-1 / 1-N).",
              "Tùy chọn chuẩn hóa: Bỏ hoa/thường, Bỏ khoảng trắng, Mã số, Dấu tiếng Việt.",
              "Khung báo cáo kiểm tra khớp khóa: Cảnh báo số đối tượng không khớp, tỷ lệ % khớp."])

    # ================= SLIDE 7: GIAO DIỆN THẺ 3 & 4 =================
    s7 = prs.slides.add_slide(slide_layout)
    add_header(s7, "GIAO DIỆN: THẺ ③ XUẤT KẾT QUẢ & THẺ ④ THỐNG KÊ")
    add_card(s7, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Thẻ ③: Trường & Xuất kết quả",
             ["Bộ chọn trường 2 cột thông minh với các nút Chọn tất cả / Bỏ chọn.",
              "Cho phép đặt tiền tố trường (prefix) tránh trùng lặp.",
              "Tùy chọn thêm cờ trạng thái khớp 'khop_lk' (1: khớp, 0: không khớp).",
              "Xuất kết quả đa định dạng: Excel (.xlsx), CSV, GeoPackage, Shapefile, GeoJSON.",
              "Bảng kết quả tích hợp cơ chế tô màu hồng cảnh báo dòng không khớp."])
    add_card(s7, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Thẻ ④: Thống kê & Biểu đồ trực quan",
             ["Chọn trường danh mục (và danh mục phụ lồng nhau).",
              "Chọn trường số liệu và tích chọn 12 hàm thống kê (Sum, Mean, Min, Max...).",
              "Bảng tổng hợp rõ ràng kèm dòng TỔNG CỘNG tô màu nổi bật.",
              "Biểu đồ Matplotlib tương tác: Cột, Thanh ngang, Tròn, Đường.",
              "Nút 'Tạo bản đồ thống kê': Tự động gộp hình học và phân màu chuyên đề trên QGIS."])

    # ================= SLIDE 8: CƠ CHẾ KIỂM TRA KẾT QUẢ =================
    s8 = prs.slides.add_slide(slide_layout)
    add_header(s8, "MODULE KIỂM TRA CHÉO VÀ ĐỐI CHIẾU KẾT QUẢ")
    add_card(s8, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "1. Kiểm tra nội bộ (Internal Validation)",
             ["Tổng số bản ghi các nhóm = Tổng số bản ghi đầu vào.",
              "Σ tổng các nhóm = Tổng tính trực tiếp trên toàn bộ dữ liệu.",
              "Min/Max của các nhóm đồng nhất với Min/Max toàn thể.",
              "Trung bình có trọng số các nhóm = Trung bình toàn thể.",
              "Σ tỷ lệ phần trăm các nhóm = 100.0%.",
              "Đảm bảo không có hiện tượng mất mát dữ liệu hoặc sai số tích lũy."])
    add_card(s8, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "2. Đối chiếu chuẩn QGIS Processing",
             ["Gọi trực tiếp thuật toán lõi có sẵn của QGIS: 'native:statisticsbycategories'.",
              "Đối chiếu từng ô số liệu cho từng nhóm danh mục:",
              "  • Số lượng giá trị (Count)",
              "  • Tổng (Sum)",
              "  • Giá trị trung bình (Mean)",
              "  • Giá trị trung vị (Median)",
              "  • Giá trị nhỏ nhất & lớn nhất (Min / Max)",
              "Báo cáo chi tiết số ô khớp và kết luận: 'KẾT QUẢ TRÙNG KHỚP VỚI QGIS'."])

    # ================= SLIDE 9: KỊCH BẢN THỰC NGHIỆM 1 =================
    s9 = prs.slides.add_slide(slide_layout)
    add_header(s9, "THỰC NGHIỆM 1: PHƯỜNG XÃ & DÂN SỐ 2025 (QUAN HỆ 1 - 1)")
    add_card(s9, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Đặc điểm dữ liệu thử nghiệm",
             ["Lớp không gian: phuong_xa_mau.geojson (13 phường trung tâm Hà Nội).",
              "Bảng thuộc tính: dan_so_2025.csv (Dân số, số hộ, diện tích, mật độ).",
              "Thách thức kiểm thử thực tế:",
              "  • Khóa lớp vector là chuỗi có số 0 ở đầu (ví dụ: '00004', '00008').",
              "  • Khóa bảng Excel/CSV là số nguyên (ví dụ: 4, 8).",
              "  • Cố ý tạo 1 phường thiếu số liệu và 1 bản ghi trong bảng không có trên bản đồ."])
    add_card(s9, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Kết quả thực thi trên Plugin",
             ["Nhận diện và ghép khóa hoàn hảo nhờ Numeric Code Normalization.",
              "Báo cáo chẩn đoán chính xác: 12/13 phường khớp (92.3%), phát hiện 1 phường thiếu.",
              "Thống kê tổng dân số theo 'khu_vuc' (quận Ba Đình, Hoàn Kiếm, Đống Đa, Hai Bà Trưng).",
              "Biểu đồ hình tròn thể hiện rõ nét cơ cấu dân số giữa các quận.",
              "Kiểm tra chéo: 100% phép kiểm tra nội bộ đạt và trùng khớp hoàn toàn QGIS Processing."])

    # ================= SLIDE 10: KỊCH BẢN THỰC NGHIỆM 2 =================
    s10 = prs.slides.add_slide(slide_layout)
    add_header(s10, "THỰC NGHIỆM 2: VÙNG ĐIỆN LỰC & TÀI SẢN LƯỚI ĐIỆN (QUAN HỆ 1 - N)")
    add_card(s10, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Đặc điểm dữ liệu thử nghiệm",
             ["Lớp không gian: vung_dien_luc.geojson (6 đơn vị điện lực cấp quận).",
              "Bảng thuộc tính: tai_san_luoi_dien.xlsx (Hơn 40 bản ghi tài sản thiết bị TBA, cáp, đường dây, tủ RMU).",
              "Thách thức thực tế:",
              "  • Quan hệ 1 - N: Một vùng điện lực quản lý nhiều hạng mục tài sản.",
              "  • Dữ liệu bẩn: Mã đơn vị viết hoa/thường lẫn lộn ('dl01', ' DL02 ').",
              "  • Cố ý tạo 1 đơn vị chưa có danh mục tài sản."])
    add_card(s10, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Kết quả thực thi trên Plugin",
             ["Sử dụng chế độ 1 - N và kích hoạt Trim + Case-insensitive.",
              "Mỗi đối tượng vùng được nhân bản chính xác theo từng bản ghi tài sản.",
              "Thống kê tổng nguyên giá tài sản theo đơn vị quản lý và theo loại tài sản.",
              "Vẽ biểu đồ thanh ngang so sánh giá trị tài sản giữa các điện lực.",
              "Tạo bản đồ chuyên đề (Thematic Map): Phân màu theo tổng giá trị tài sản từng vùng."])

    # ================= SLIDE 11: KẾT LUẬN & ĐÁNH GIÁ =================
    s11 = prs.slides.add_slide(slide_layout)
    add_header(s11, "KẾT LUẬN VÀ ĐÁNH GIÁ KẾT QUẢ BÀI TẬP NHÓM")
    add_card(s11, Inches(0.8), Inches(1.8), Inches(5.6), Inches(5.0),
             "Các kết quả nổi bật đạt được",
             ["Đáp ứng 100% yêu cầu đề bài của giảng viên môn HTTTKG.",
              "Mở rộng nhiều tính năng nâng cao: Gợi ý khóa tự động, Chuẩn hóa mã số, Kiểm tra chéo, Tạo bản đồ chuyên đề.",
              "Kiến trúc phần mềm sạch, tách biệt Core Engine giúp bảo trì và mở rộng thuận lợi.",
              "Giao diện trực quan, thân thiện, xử lý trơn tru các lỗi dữ liệu người dùng.",
              "Đóng gói cài đặt tự động cực kỳ dễ dàng (1-click installer)."])
    add_card(s11, Inches(6.8), Inches(1.8), Inches(5.7), Inches(5.0),
             "Hướng phát triển trong tương lai",
             ["Kết nối trực tiếp Cơ sở dữ liệu không gian PostGIS, SpatiaLite, Oracle Spatial.",
              "Bổ sung xuất báo cáo theo mẫu quy định dạng PDF hoặc Word tự động.",
              "Tích hợp các công cụ phân tích tương quan không gian (Moran's I, Hotspot Analysis).",
              "Hỗ trợ phân tích chuỗi thời gian biến động tài sản / dân số nhiều năm liên tục."])

    # ================= SLIDE 12: LỜI CẢM ƠN =================
    s12 = prs.slides.add_slide(slide_layout)
    bg12 = s12.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg12.fill.solid()
    bg12.fill.fore_color.rgb = RGBColor(15, 30, 60)
    bg12.line.fill.background()

    thank_box = s12.shapes.add_textbox(Inches(1.5), Inches(2.0), Inches(10.3), Inches(3.5))
    tf12 = thank_box.text_frame
    tf12.word_wrap = True
    p12 = tf12.paragraphs[0]
    p12.alignment = PP_ALIGN.CENTER
    p12.text = "CẢM ƠN THẦY CÔ VÀ CÁC BẠN ĐÃ LẮNG NGHE!"
    p12.font.size = Pt(36)
    p12.font.bold = True
    p12.font.color.rgb = RGBColor(255, 215, 0)

    p12_sub = tf12.add_paragraph()
    p12_sub.alignment = PP_ALIGN.CENTER
    p12_sub.text = "NHÓM SINH VIÊN THỰC HIỆN:\nTriệu Bảo Khanh • Nguyễn Đức Quân • Vũ Đức Quang Huy\nLớp D18CNPM1 - Học viện Công nghệ Bưu chính Viễn thông\n\nNhóm xin sẵn sàng tiếp thu các câu hỏi và đóng góp ý kiến!"
    p12_sub.font.size = Pt(18)
    p12_sub.font.color.rgb = COLOR_WHITE
    p12_sub.space_before = Pt(20)

    prs.save(output_path)
    print("Đã tạo Slide PowerPoint thành công tại:", output_path)

if __name__ == '__main__':
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(base_dir, "Slide_ThuyetTrinh_HTTTKG.pptx")
    create_presentation(out)
