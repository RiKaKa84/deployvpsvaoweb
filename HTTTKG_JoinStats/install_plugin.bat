@echo off
chcp 65001 > nul
echo =======================================================
echo   CÀI ĐẶT PLUGIN JOIN ^& STATISTICS VÀO QGIS 3
echo   Nhóm: Triệu Bảo Khanh, Nguyễn Đức Quân, Vũ Đức Quang Huy
echo =======================================================
echo.

set TARGET_DIR=%APPDATA%\QGIS\QGIS3\profiles\default\python\plugins\join_stats
set SOURCE_DIR=%~dp0join_stats

echo Đang sao chép mã nguồn plugin:
echo Nguồn: %SOURCE_DIR%
echo Đích:  %TARGET_DIR%
echo.

if not exist "%TARGET_DIR%" (
    mkdir "%TARGET_DIR%"
)

xcopy "%SOURCE_DIR%" "%TARGET_DIR%" /E /I /Y /Q /EXCLUDE:%~dp0tools\xcopy_exclude.txt 2>nul
if errorlevel 1 (
    xcopy "%SOURCE_DIR%" "%TARGET_DIR%" /E /I /Y /Q
)

echo.
echo =======================================================
echo   CÀI ĐẶT THÀNH CÔNG!
echo   Vui lòng khởi động lại QGIS hoặc vào:
echo   Plugins -^> Manage and Install Plugins -^> Installed
echo   và tích chọn "Join & Statistics (HTTTKG)"
echo =======================================================
pause
