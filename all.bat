@echo off
cd /d "%~dp0"

echo Running svg.js...
node svg.js

echo Running png.js...
node png.js

echo Running table.js...
node table.js

echo All scripts finished.
