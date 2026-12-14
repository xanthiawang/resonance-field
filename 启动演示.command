#!/bin/zsh
# 双击启动：在本机开一个本地服务并打开演示网站。关闭这个终端窗口即停止。
cd "$(dirname "$0")"
PORT=8765
lsof -ti tcp:$PORT >/dev/null 2>&1 || (python3 tools/serve.py $PORT >/dev/null 2>&1 &)
sleep 1
open "http://localhost:$PORT/index.html"
echo "演示已打开：http://localhost:$PORT/index.html"
echo "按 Ctrl+C 或关闭窗口结束。"
wait
