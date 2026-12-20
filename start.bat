@echo off
chcp 65001 >nul
title Kuch - Uy Mashg'ulotlari Platformasi (Tezkor Keshli Rejim)
cd /d "%~dp0"

:: 1. Node.js mavjudligini tekshirish
where node >nul 2>nul
if errorlevel 1 goto node_missing
goto node_ok

:node_missing
echo.
echo ========================================================
echo  [XATO] Tizimda Node.js topilmadi!
echo ========================================================
echo  Ushbu ilovani ishga tushirish uchun Node.js talab qilinadi.
echo  Iltimos, Node.js ni rasmiy saytdan yuklab oling va o'rnating:
echo  https://nodejs.org/
echo.
pause
exit /b 1

:node_ok

:: 2. Kerakli kutubxonalar (node_modules) mavjudligini tekshirish
if exist "node_modules\" goto deps_ok
echo.
echo ========================================================
echo  [MA'LUMOT] Kerakli kutubxonalar topilmadi.
echo  Kutubxonalar avtomatik o'rnatilmoqda [npm install]...
echo ========================================================
echo.
call npm install
if errorlevel 1 (
    echo.
    echo [XATO] Kutubxonalarni o'rnatishda xatolik yuz berdi!
    pause
    exit /b 1
)
echo.
echo [OK] Kutubxonalar muvaffaqiyatli o'rnatildi!

:deps_ok

:menu
cls
echo ========================================================
echo        KUCH — Uy Mashg'ulotlari Platformasi
echo ========================================================
echo.
echo   [1] TEZKOR ISHGA TUSHIRISH (Keshli / Qotmaydi - Tavsiya)
echo   [2] Qayta yig'ish va ishga tushirish (Build ^& Start)
echo   [3] Dasturchilar uchun Dev server (Keshsiz, sekinroq)
echo   [4] Testlarni tekshirish (npm test)
echo   [5] Chiqish
echo.
echo ========================================================
echo   Eslatma: Agar 5 soniyada hech narsa tanlamasangiz,
echo   avtomatik ravishda [1] Tezkor rejim ishga tushadi.
echo ========================================================
echo.

choice /C 12345 /T 5 /D 1 /M "Tanlovingizni kiriting [5 soniyada avtomatik 1]"
set "CHOICE_VAL=%ERRORLEVEL%"

if "%CHOICE_VAL%"=="1" goto run_fast
if "%CHOICE_VAL%"=="2" goto run_rebuild
if "%CHOICE_VAL%"=="3" goto run_dev
if "%CHOICE_VAL%"=="4" goto run_tests
if "%CHOICE_VAL%"=="5" goto quit
goto menu

:run_fast
:: 3000-portda avvalgi ochiq qolgan jarayon bo'lsa, tozalaymiz
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /f /pid %%a >nul 2>nul

echo.
if exist "out\index.html" goto fast_serve
echo [MA'LUMOT] Keshli fayllar topilmadi. Birinchi marta build qilinmoqda...
call npm run build
if errorlevel 1 (
    echo [XATO] Build jarayonida xatolik yuz berdi.
    pause
    goto menu
)

:fast_serve
echo.
echo ========================================================
echo  [OK] Tezkor keshli server ishga tushirilmoqda...
echo  (Barcha sahifalar, rasmlar va PWA RAM keshidan lahzada ochiladi)
echo  Brauzer avtomatik ravishda ochiladi: http://localhost:3000
echo  Serverni to'xtatish uchun: Ctrl + C tugmalarini bosing.
echo ========================================================
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
call npm start
goto end

:run_rebuild
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /f /pid %%a >nul 2>nul
echo.
echo [MA'LUMOT] Loyiha to'liq qayta yig'ilmoqda (build ^& cache)...
call npm run build
if errorlevel 1 (
    echo [XATO] Build qilishda xatolik yuz berdi.
    pause
    goto menu
)
goto fast_serve

:run_dev
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000 " ^| findstr "LISTENING"') do taskkill /f /pid %%a >nul 2>nul
echo.
echo ========================================================
echo  [OGOHLANTIRISH] Dev server har bir bosishda qayta kompilyatsiya
echo  qilgani sababli biroz sekinroq va keshsiz ishlaydi.
echo  Brauzer ochilmoqda: http://localhost:3000
echo ========================================================
echo.
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000"
call npm run dev
goto end

:run_tests
echo.
echo [MA'LUMOT] Barcha testlar tekshirilmoqda...
call npm test
echo.
pause
goto menu

:quit
echo Chiqildi.
exit /b 0

:end
