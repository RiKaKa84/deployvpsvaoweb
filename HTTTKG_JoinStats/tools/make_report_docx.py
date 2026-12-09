# -*- coding: utf-8 -*-
"""Tạo báo cáo bài tập nhóm định dạng Word (.docx) chuẩn chỉnh."""
import os
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>'))

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def create_report(output_path):
    doc = Document()
    
    # Thiết lập lề trang tiêu chuẩn A4
    for section in doc.sections:
        section.page_width = Inches(8.27)
        section.page_height = Inches(11.69)
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.2)
        section.right_margin = Inches(1.0)
        
    # Styles
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Times New Roman'
    normal_style.font.size = Pt(12)
    normal_style.font.color.rgb = RGBColor(0x20, 0x20, 0x20)
    normal_style.paragraph_format.line_spacing = 1.25
    normal_style.paragraph_format.space_after = Pt(4)

    # ================= TRANG BÌA =================
    p_univ = doc.add_paragraph()
    p_univ.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p_univ.add_run("BỘ GIÁO DỤC VÀ ĐÀO TẠO\nHỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG\n")
    r1.font.size = Pt(13)
    r1.font.bold = True
    r2 = p_univ.add_run("KHOA CÔNG NGHỆ THÔNG TIN\n-----------------------***-----------------------\n\n\n")
    r2.font.size = Pt(12)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_sub = p_title.add_run("BÁO CÁO BÀI TẬP NHÓM\nMÔN: HỆ THỐNG THÔNG TIN KHÔNG GIAN (GIS)\n\n")
    r_sub.font.size = Pt(15)
    r_sub.font.bold = True
    r_sub.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    r_topic = p_title.add_run("ĐỀ TÀI:\nXÂY DỰNG PLUGIN ĐỌC VÀ LIÊN KẾT BẢNG DỮ LIỆU THUỘC TÍNH VỚI LỚP VECTOR VÀ XUẤT BẢNG DỮ LIỆU THỐNG KÊ BÁO CÁO\n\n\n")
    r_topic.font.size = Pt(16)
    r_topic.font.bold = True
    r_topic.font.color.rgb = RGBColor(0xb3, 0x1b, 0x1b)

    p_info = doc.add_paragraph()
    p_info.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_info.paragraph_format.left_indent = Inches(1.5)
    
    r_m = p_info.add_run("Lớp học phần: ")
    r_m.bold = True
    p_info.add_run("D18CNPM1\n")
    
    r_m2 = p_info.add_run("Giảng viên hướng dẫn: ")
    r_m2.bold = True
    p_info.add_run("Bộ môn Hệ thống thông tin\n\n")
    
    r_m3 = p_info.add_run("Sinh viên thực hiện:\n")
    r_m3.bold = True
    
    members_data = [
        ("1. Triệu Bảo Khanh", "Trưởng nhóm - Thiết kế kiến trúc & Xây dựng giao diện UI (PyQt5)"),
        ("2. Nguyễn Đức Quân", "Thành viên - Phát triển lõi thuật toán Join & Thống kê (Core Engine)"),
        ("3. Vũ Đức Quang Huy", "Thành viên - Thiết kế bộ dữ liệu mẫu, Kiểm thử & Viết tài liệu")
    ]
    for name, role in members_data:
        p_mem = p_info.add_run(f"   • {name}\n     Vai trò: {role}\n")
        p_mem.font.size = Pt(11.5)

    p_foot = doc.add_paragraph()
    p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_foot.paragraph_format.space_before = Pt(80)
    r_date = p_foot.add_run("Hà Nội, Năm học 2025 - 2026")
    r_date.font.size = Pt(12)
    r_date.font.italic = True

    doc.add_page_break()

    # ================= MỤC LỤC & BẢNG PHÂN CÔNG =================
    h1 = doc.add_heading("BẢNG PHÂN CÔNG CÔNG VIỆC VÀ TỶ LỆ ĐÓNG GÓP", level=1)
    h1.style.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    table_assign = doc.add_table(rows=1, cols=4)
    table_assign.alignment = WD_TABLE_ALIGNMENT.CENTER
    table_assign.autofit = False

    headers = ["STT / Thành viên", "Nhiệm vụ đảm nhiệm cụ thể", "Sản phẩm bàn giao", "Mức độ hoàn thành"]
    col_widths = [Inches(1.5), Inches(2.5), Inches(1.8), Inches(1.0)]
    
    hdr_cells = table_assign.rows[0].cells
    for i, title in enumerate(headers):
        hdr_cells[i].text = title
        hdr_cells[i].width = col_widths[i]
        set_cell_background(hdr_cells[i], "0F4C81")
        for p in hdr_cells[i].paragraphs:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for run in p.runs:
                run.font.bold = True
                run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
                run.font.size = Pt(10.5)

    tasks = [
        ("1. Triệu Bảo Khanh\n(Nhóm trưởng)", 
         "- Phân tích đặc tả yêu cầu người dùng\n- Thiết kế kiến trúc tổng thể Plugin QGIS\n- Xây dựng giao diện 4 thẻ Tab (PyQt5)\n- Tích hợp biểu đồ trực quan (Matplotlib/Canvas)\n- Slide thuyết trình báo cáo",
         "Mã nguồn giao diện UI (main_dialog.py, widgets.py, chart_widget.py), Slide PowerPoint", "100%"),
        ("2. Nguyễn Đức Quân",
         "- Thiết kế và hiện thực giải thuật Hash Join O(N+M)\n- Chuẩn hóa trường khóa (Numeric, Trim, Case, Accent)\n- Phát triển lõi tính toán thống kê (12 hàm số học/thống kê)\n- Xây dựng cơ chế kiểm tra chéo (Cross-verification) & Đối chiếu QGIS Processing",
         "Mã nguồn lõi thuật toán (join_engine.py, stats_engine.py, qgis_utils.py), 12 test cases", "100%"),
        ("3. Vũ Đức Quang Huy",
         "- Thiết kế kịch bản thử nghiệm và tạo bộ dữ liệu mẫu (Dân số phường xã, Tài sản lưới điện)\n- Xuất dữ liệu đa định dạng (CSV, XLSX, GPKG, SHP, GeoJSON)\n- Thực hiện kiểm thử đơn vị & kiểm thử tích hợp\n- Soạn thảo Báo cáo kỹ thuật và Hướng dẫn sử dụng",
         "Bộ dữ liệu mẫu (GeoJSON, CSV, XLSX), Bộ kiểm thử tự động, Tài liệu báo cáo (.docx, .md, .html)", "100%")
    ]

    for row_idx, item in enumerate(tasks):
        row = table_assign.add_row()
        for c_idx, val in enumerate(item):
            cell = row.cells[c_idx]
            cell.text = val
            cell.width = col_widths[c_idx]
            set_cell_margins(cell, top=80, bottom=80, left=100, right=100)
            if row_idx % 2 == 1:
                set_cell_background(cell, "F2F5F9")
            for p in cell.paragraphs:
                p.paragraph_format.line_spacing = 1.15
                for run in p.runs:
                    run.font.size = Pt(10)
                if c_idx == 3:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_paragraph("\n")

    # ================= CHƯƠNG 1 =================
    c1 = doc.add_heading("CHƯƠNG 1. PHÂN TÍCH YÊU CẦU BÀI TOÁN VÀ ĐẶC TẢ CHỨC NĂNG", level=1)
    c1.style.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    doc.add_heading("1.1. Đặt vấn đề và bối cảnh thực tiễn", level=2)
    p = doc.add_paragraph(
        "Trong các hệ thống thông tin không gian (GIS), dữ liệu thường được tách biệt thành hai cấu phần cơ bản: "
        "(1) Lớp dữ liệu không gian (spatial data) lưu trữ vị trí tọa độ, hình học (điểm, đường, vùng) như ranh giới hành chính phường/xã, bản đồ quy hoạch, phân vùng điện lực; "
        "và (2) Bảng dữ liệu thuộc tính (attribute tables) được tạo ra từ các hệ thống điều hành chuyên ngành, phần mềm ERP, bảng kê khai thống kê (CSV, Excel) như dữ liệu biến động dân số hàng năm, giá trị tài sản lưới điện, doanh thu kinh doanh. "
        "Để hỗ trợ ra quyết định, bài toán thực tiễn luôn đòi hỏi phải ghép nối (join) bảng thuộc tính này vào lớp đối tượng hình học, từ đó phân tích thống kê theo các cấp quản lý và biểu diễn trực quan trên bản đồ."
    )

    doc.add_heading("1.2. Phân tích yêu cầu chức năng bài tập nhóm", level=2)
    p = doc.add_paragraph("Theo đề bài phân công, Plugin cần đáp ứng đầy đủ các nhóm yêu cầu sau:")
    reqs = [
        ("Giao diện chọn nguồn dữ liệu:", "Cho phép chọn 1 lớp dữ liệu không gian vector có sẵn trong QGIS hoặc nạp từ file, đồng thời cho phép chọn bảng dữ liệu thuộc tính từ dự án hoặc đọc trực tiếp từ tệp (CSV, Excel XLSX/XLS, ODS, DBF) có cơ chế xem trước (preview) dữ liệu."),
        ("Giao diện chọn trường liên kết (Join Key):", "Hỗ trợ chọn trường khóa tương ứng của lớp vector và bảng dữ liệu. Cung cấp tính năng thông minh tự động gợi ý trường liên kết dựa trên độ trùng khớp dữ liệu. Xử lý chuẩn hóa dữ liệu linh hoạt (bỏ khoảng trắng, không phân biệt hoa thường, chuẩn hóa mã số 007 = 7, tùy chọn loại bỏ dấu tiếng Việt)."),
        ("Tùy chọn kiểu liên kết và quan hệ dữ liệu:", "Hỗ trợ Left Join (giữ mọi đối tượng hình học) và Inner Join (chỉ giữ đối tượng khớp). Hỗ trợ quan hệ 1-1 (lấy dòng đầu tiên) và quan hệ 1-N (một đối tượng nhân bản theo nhiều dòng khớp trong bảng). Cung cấp báo cáo chẩn đoán khớp khóa chi tiết trước khi xuất dữ liệu."),
        ("Chọn trường và Xuất bảng dữ liệu kết quả:", "Giao diện tích chọn linh hoạt các trường thuộc tính cần giữ lại và các trường liên kết mới. Cho phép đặt tiền tố trường (prefix) tránh xung đột tên. Xuất kết quả ra nhiều định dạng: Bảng thuộc tính (Excel, CSV, ODS) hoặc Lớp không gian hoàn chỉnh (GeoPackage, ESRI Shapefile, GeoJSON)."),
        ("Thống kê số liệu và Tổng hợp báo cáo:", "Cho phép chọn trường số liệu cần thống kê (giá trị tài sản, dân số...), trường phân nhóm danh mục (đơn vị quản lý, tên phường xã) và các hàm thống kê đa dạng: count, sum, mean, median, min, max, range, stdev, variance, percent (%)."),
        ("Hiển thị đa phương tiện và Kiểm tra kết quả:", "Hiển thị bảng tổng hợp kết quả (kèm dòng tổng cộng), trực quan hóa biểu đồ (cột, ngang, tròn, đường) bằng Matplotlib. Đặc biệt, có module kiểm tra chéo kết quả (tổng các nhóm so với tổng thể) và đối chiếu trực tiếp với thuật toán chuẩn của QGIS Processing.")
    ]
    for title, desc in reqs:
        p_r = doc.add_paragraph()
        p_r.paragraph_format.left_indent = Inches(0.2)
        r_t = p_r.add_run(f"• {title} ")
        r_t.bold = True
        p_r.add_run(desc)

    # ================= CHƯƠNG 2 =================
    c2 = doc.add_heading("CHƯƠNG 2. THIẾT KẾ KIẾN TRÚC VÀ GIẢI THUẬT CHƯƠNG TRÌNH", level=1)
    c2.style.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    doc.add_heading("2.1. Kiến trúc phân tầng của Plugin", level=2)
    doc.add_paragraph(
        "Plugin được thiết kế theo nguyên lý tách biệt mối quan tâm (Separation of Concerns - SoC) thành 3 tầng độc lập:\n"
        "1. Tầng Lõi thuật toán (Core Engine): Hoàn toàn bằng Python thuần, độc lập với QGIS, giúp thực hiện Unit Testing tự động một cách dễ dàng và nhanh chóng.\n"
        "2. Tầng Giao tiếp QGIS (QGIS Adapter Layer): Đảm nhiệm việc đọc/ghi lớp dữ liệu không gian, chuyển đổi kiểu dữ liệu PyQGIS, xử lý định dạng tệp OGR và gọi các thuật toán Processing.\n"
        "3. Tầng Giao diện người dùng (Presentation UI Layer): Xây dựng trên nền tảng PyQt5 với 4 thẻ Tab theo quy trình luồng công việc tự nhiên của người dùng."
    )

    doc.add_heading("2.2. Giải thuật Liên kết dữ liệu (Hash Join)", level=2)
    doc.add_paragraph(
        "Thay vì duyệt lồng nhau với độ phức tạp O(N × M), chương trình sử dụng giải thuật Hash Join để đạt hiệu năng tối ưu O(N + M):\n"
        "• Bước 1 - Tiền xử lý & Chuẩn hóa: Chuỗi khóa được chuẩn hóa Unicode (NFC), cắt bỏ khoảng trắng đầu cuối (trim), chuyển về chữ thường (casefold). Nếu trường là mã số, hàm normalize_key sẽ chuẩn hóa dạng số học (ví dụ: '00004' -> 4, '7.0' -> 7).\n"
        "• Bước 2 - Xây dựng Bảng băm (Build Phase): Duyệt bảng dữ liệu thuộc tính (M dòng), đưa vào cấu trúc dữ liệu Dictionary: Key -> Danh sách các chỉ số dòng [row_index_1, row_index_2,...]. Ghi nhận các khóa bị trùng và khóa rỗng (NULL).\n"
        "• Bước 3 - Tra cứu & Ghép cặp (Probe Phase): Duyệt tuần tự từng đối tượng của lớp không gian (N đối tượng). Lấy giá trị khóa đã chuẩn hóa và tra cứu trong Dictionary với độ phức tạp O(1).\n"
        "• Bước 4 - Tổng hợp kết quả: Tùy thuộc vào thiết lập (Left/Inner Join và 1-1 / 1-N), thuật toán sinh danh sách ánh xạ cặp (target_idx, table_row_idx) và xuất báo cáo chẩn đoán JoinReport."
    )

    doc.add_heading("2.3. Giải thuật Gom nhóm Thống kê và Kiểm tra kết quả", level=2)
    doc.add_paragraph(
        "Module thống kê hoạt động với một lượt duyệt duy nhất O(N) để phân loại các phần tử số vào từng thùng danh mục (category buckets). Sau đó áp dụng các công thức toán học chuẩn:\n"
        "• Tổng (Sum): Tính bằng math.fsum(values) để giảm thiểu sai số tích lũy dấu phẩy động.\n"
        "• Trung bình (Mean): Mean = Sum / N.\n"
        "• Trung vị (Median): Sắp xếp dãy số và lấy giá trị phần tử giữa (hoặc trung bình 2 phần tử giữa).\n"
        "• Phương sai & Độ lệch chuẩn mẫu: Tính toán theo công thức mẫu không chệch (chia cho N - 1).\n"
        "• Tỷ lệ phần trăm (Percent): Tỷ trọng tổng nhóm so với đại lượng tổng toàn thể (Grand Sum).\n\n"
        "Cơ chế Kiểm tra kết quả (Verification Engine) tự động thực thi các phép kiểm tra logic:\n"
        "1. Tổng số bản ghi các nhóm phải đúng bằng tổng số bản ghi đầu vào.\n"
        "2. Tổng các tổng nhóm (Sum of sums) phải bằng tổng tính trực tiếp trên toàn tập dữ liệu.\n"
        "3. Min/Max của các nhóm phải đồng nhất với Min/Max toàn thể.\n"
        "4. Tổng tỷ lệ phần trăm các nhóm phải bằng chính xác 100%.\n"
        "5. Đối chiếu kết quả (Benchmark) trực tiếp với thuật toán có sẵn của QGIS Processing (Statistics by categories)."
    )

    # ================= CHƯƠNG 3 =================
    c3 = doc.add_heading("CHƯƠNG 3. MÔ TẢ GIAO DIỆN VÀ TÍNH NĂNG CHI TIẾT", level=1)
    c3.style.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    tabs_info = [
        ("Thẻ ①: Dữ liệu (Data Selection)",
         "Cung cấp 2 khu vực trực quan:\n"
         "- Chọn lớp dữ liệu không gian vector: Có nút 'Mở tệp vector...' hỗ trợ Shapefile, GeoPackage, GeoJSON... và nút xem nhanh bảng thuộc tính.\n"
         "- Chọn bảng dữ liệu thuộc tính: Hỗ trợ nạp từ tệp CSV/Excel/ODS/DBF. Hỗ trợ tự động nhận diện danh sách Sheet trong file Excel và bảng mã ký tự (UTF-8, Windows-1258 tiếng Việt).\n"
         "- Khung xem trước bảng dữ liệu (Preview Table): Hiển thị tức thời 200 dòng đầu tiên kèm thông tin số cột, kiểu dữ liệu."),
        ("Thẻ ②: Liên kết (Join Configuration)",
         "- Hộp chọn trường liên kết cho cả lớp không gian và bảng dữ liệu.\n"
         "- Nút 'Gợi ý trường liên kết tự động': Thuật toán tự quét giá trị giữa các cột để xếp hạng và tự động chọn cặp khóa có tỷ lệ khớp cao nhất.\n"
         "- Tùy chọn kiểu liên kết (Left Join / Inner Join) và quan hệ dữ liệu (1-1 hoặc 1-N).\n"
         "- Tùy chọn chuẩn hóa khóa (Bỏ hoa thường, Bỏ khoảng trắng, Chuẩn hóa mã số 001=1, Bỏ dấu tiếng Việt).\n"
         "- Khung kiểm tra khớp khóa: Báo cáo tỷ lệ % khớp, số lượng khóa không khớp, khóa trùng lặp."),
        ("Thẻ ③: Trường & Xuất kết quả (Export Settings)",
         "- Danh sách chọn trường phân chia 2 cột: Cột trái (trường lớp vector) và Cột phải (trường bảng thuộc tính) kèm nút Chọn tất cả/Bỏ chọn tiện lợi.\n"
         "- Đặt tiền tố tên trường (prefix) và tùy chọn bổ sung trường cờ trạng thái khớp 'khop_lk'.\n"
         "- Xuất tệp đa định dạng: CSV, Excel (.xlsx), OpenDocument (.ods), GeoPackage (.gpkg), Shapefile (.shp), GeoJSON (.geojson).\n"
         "- Bảng kết quả hiển thị dữ liệu sau liên kết, tự động tô màu hồng cảnh báo các dòng không tìm thấy dữ liệu khớp."),
        ("Thẻ ④: Thống kê & Biểu đồ (Statistics & Visualization)",
         "- Cho phép chọn trường danh mục phân nhóm (và danh mục phụ lồng nhau).\n"
         "- Chọn trường số liệu và tích chọn linh hoạt các hàm thống kê cần tính (Count, Sum, Mean, Min, Max, Range, Stdev, Percent...).\n"
         "- Bảng tổng hợp hiển thị rõ ràng từng nhóm và dòng TỔNG CỘNG tô màu nổi bật.\n"
         "- Module vẽ biểu đồ trực quan (Biểu đồ cột, biểu đồ ngang, biểu đồ tròn cơ cấu %, biểu đồ đường) tích hợp nhãn số liệu và xuất ảnh PNG/JPG/PDF.\n"
         "- Nút 'Kiểm tra kết quả': Tự động thực thi kiểm tra chéo và đối chiếu với Processing của QGIS.\n"
         "- Nút 'Tạo bản đồ thống kê': Tự động gộp hình học theo nhóm danh mục và phân màu chuyên đề (Graduated Color) theo kết quả thống kê lên bản đồ QGIS.")
    ]

    for title, desc in tabs_info:
        doc.add_heading(title, level=2)
        doc.add_paragraph(desc)

    # ================= CHƯƠNG 4 =================
    c4 = doc.add_heading("CHƯƠNG 4. HƯỚNG DẪN CÀI ĐẶT VÀ KỊCH BẢN THỰC NGHIỆM", level=1)
    c4.style.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    doc.add_heading("4.1. Hướng dẫn cài đặt Plugin", level=2)
    doc.add_paragraph(
        "Người sử dụng có thể cài đặt plugin vào QGIS 3 (từ phiên bản 3.16 đến 3.40+) theo 1 trong 3 cách sau:\n"
        "• Cách 1 (Khuyên dùng - Cài đặt tự động): Chạy tệp install_plugin.bat đính kèm trong thư mục mã nguồn. Tệp lệnh sẽ tự động nhận diện thư mục QGIS profile của người dùng và sao chép mã nguồn vào đúng vị trí.\n"
        "• Cách 2 (Cài đặt qua giao diện QGIS): Sử dụng tệp nén join_stats.zip đã được đóng gói sẵn. Mở QGIS -> Vào Plugins -> Manage and Install Plugins -> Chọn thẻ 'Install from ZIP' -> Chọn tệp join_stats.zip và bấm Install Plugin.\n"
        "• Cách 3 (Cài đặt thủ công): Sao chép thư mục join_stats vào đường dẫn:\n"
        "  Windows: %APPDATA%\\QGIS\\QGIS3\\profiles\\default\\python\\plugins\\join_stats\n"
        "  Sau đó khởi động lại QGIS và kích hoạt plugin trong danh mục Installed."
    )

    doc.add_heading("4.2. Kịch bản thực nghiệm 1: Phường xã & Thống kê Dân số 2025 (Quan hệ 1-1)", level=2)
    doc.add_paragraph(
        "• Dữ liệu vào:\n"
        "  - Lớp không gian: phuong_xa_mau.geojson (chứa 13 phường thuộc khu vực trung tâm Hà Nội; trường khóa: ma_px dạng chuỗi '00004').\n"
        "  - Bảng thuộc tính: dan_so_2025.csv (chứa số liệu dân số, số hộ, diện tích; trường khóa: ma_px dạng số nguyên 4).\n"
        "• Thực nghiệm liên kết:\n"
        "  - Plugin tự động nhận diện và ghép mã chuỗi '00004' với số 4 nhờ cơ chế chuẩn hóa mã số (Numeric code normalization).\n"
        "  - Phát hiện chính xác 12/13 phường khớp (tỷ lệ 92.3%); 1 phường thiếu dữ liệu được đánh dấu cảnh báo rõ ràng.\n"
        "• Thực nghiệm thống kê:\n"
        "  - Phân nhóm theo 'khu_vuc' (quận), số liệu thống kê: 'dan_so_2025'. Các hàm: count, sum, mean, percent.\n"
        "  - Bảng tổng hợp thể hiện tổng dân số khu vực, vẽ biểu đồ cơ cấu dân số hình tròn.\n"
        "  - Kết quả kiểm tra chéo: Đạt 100% các tiêu chí logic và trùng khớp tuyệt đối với QGIS Processing."
    )

    doc.add_heading("4.3. Kịch bản thực nghiệm 2: Phân vùng Điện lực & Tài sản lưới điện (Quan hệ 1-N)", level=2)
    doc.add_paragraph(
        "• Dữ liệu vào:\n"
        "  - Lớp không gian: vung_dien_luc.geojson (6 đơn vị điện lực; trường khóa: ma_dv 'DL01'...'DL06').\n"
        "  - Bảng thuộc tính: tai_san_luoi_dien.xlsx hoặc .csv (hơn 40 bản ghi thiết bị TBA, cáp ngầm, đường dây, tủ RMU; trường khóa ma_dv có chữ hoa, chữ thường và khoảng trắng thừa).\n"
        "• Thực nghiệm liên kết:\n"
        "  - Áp dụng kiểu liên kết Quan hệ 1 - N và kích hoạt Trim + Case-insensitive.\n"
        "  - Mỗi phân vùng điện lực tự động liên kết đầy đủ với danh mục tài sản thuộc phạm vi quản lý.\n"
        "• Thực nghiệm thống kê & Bản đồ:\n"
        "  - Phân nhóm theo 'ten_don_vi', tính tổng 'nguyen_gia_trieu_dong'.\n"
        "  - Xuất biểu đồ thanh ngang so sánh giá trị tài sản giữa các điện lực.\n"
        "  - Tạo bản đồ chuyên đề phân cấp màu (Choropleth Map) thể hiện trực quan đơn vị có giá trị tài sản cao nhất."
    )

    # ================= CHƯƠNG 5 =================
    c5 = doc.add_heading("CHƯƠNG 5. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN", level=1)
    c5.style.font.color.rgb = RGBColor(0x0f, 0x4c, 0x81)

    doc.add_paragraph(
        "5.1. Kết quả đạt được của bài tập nhóm:\n"
        "• Nhóm đã hoàn thành 100% các yêu cầu cơ bản và mở rộng nhiều tính năng hữu ích phục vụ ứng dụng thực tế.\n"
        "• Xây dựng thành công plugin QGIS hoàn chỉnh với giao diện thân thiện, giải thuật băm nhanh chóng, hỗ trợ đọc đa định dạng bảng biểu và xuất đa định dạng GIS.\n"
        "• Tích hợp module kiểm tra chéo dữ liệu và đối chiếu chuẩn hóa, đảm bảo tính chính xác và tin cậy tuyệt đối của số liệu thống kê báo cáo.\n"
        "• Tinh thần làm việc nhóm cao, có sự phân công trách nhiệm rõ ràng, kiểm thử bài bản với 12 bài test đơn vị độc lập.\n\n"
        "5.2. Hướng phát triển tiếp theo:\n"
        "• Mở rộng hỗ trợ kết nối trực tiếp đến các hệ quản trị cơ sở dữ liệu không gian như PostGIS, Oracle Spatial, SpatiaLite.\n"
        "• Hỗ trợ tạo mẫu xuất báo cáo chuyên nghiệp theo định dạng PDF hoặc mẫu văn bản hành chính theo quy định nhà nước.\n"
        "• Tích hợp thêm các hàm phân tích thống kê không gian nâng cao (Spatial Autocorrelation, Moran's I, Hotspot Analysis)."
    )

    doc.save(output_path)
    print("Đã tạo báo cáo Word thành công tại:", output_path)

if __name__ == '__main__':
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(base_dir, "BaoCao_BaiTapNhom_HTTTKG.docx")
    create_report(out)
