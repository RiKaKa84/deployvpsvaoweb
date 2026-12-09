@echo off
chcp 65001 > nul
echo ========================================================
echo   KHỞI ĐỘNG ỨNG DỤNG BÀI TẬP NHÓM HTTTKG
echo   Plugin: Join & Statistics (Liên kết & Thống kê báo cáo)
echo   Nhóm: Triệu Bảo Khanh - Nguyễn Đức Quân - Vũ Đức Quang Huy
echo ========================================================
echo.
echo Đang mở giao diện trực quan trên trình duyệt Web (Chrome/Edge)...
echo Bạn có thể xem bản đồ trực quan, thực hiện liên kết, thống kê, vẽ biểu đồ và xuất file!
echo.
cd /d "%~dp0"
python web_app.py
pause
