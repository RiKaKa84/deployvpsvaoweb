@echo off
chcp 65001 > nul
echo ========================================================
echo   ĐANG KHỞI ĐỘNG QGIS DESKTOP 3.44 LTR...
echo ========================================================
echo.

if exist "C:\Program Files\QGIS 3.44.15\bin\qgis-ltr.bat" (
    start "" "C:\Program Files\QGIS 3.44.15\bin\qgis-ltr.bat"
    goto end
)

if exist "C:\Program Files\QGIS 3.44.15\bin\qgis-ltr-bin.exe" (
    start "" "C:\Program Files\QGIS 3.44.15\bin\qgis-ltr-bin.exe"
    goto end
)

if exist "C:\Program Files\QGIS 4.2.3\bin\qgis-bin.exe" (
    start "" "C:\Program Files\QGIS 4.2.3\bin\qgis-bin.exe"
    goto end
)

start "" "C:\ProgramData\Microsoft\Windows\Start Menu\Programs\QGIS 4.2.3\QGIS Desktop 4.2.3.lnk"

:end
echo QGIS Desktop đang được mở lên.
exit
