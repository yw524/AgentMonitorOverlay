@echo off
setlocal
set "AMO_STUDIO_LANGUAGE=en"
if exist "%LOCALAPPDATA%\Programs\AMO-Node24\npm.cmd" set "PATH=%LOCALAPPDATA%\Programs\AMO-Node24;%PATH%"
call "%~dp0start-studio.cmd" %*
