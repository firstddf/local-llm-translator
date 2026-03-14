@echo off
echo Starting Llama Server...
echo Model: Qwen3.5-4B
echo Port: 8080
echo.

"d:\fy\llama\llama-server.exe" -m "E:\ComfyUI\models\LLM\qwen3.5llm\Qwen3.5-4B-Q4_K_M.gguf" --mmproj "E:\ComfyUI\models\LLM\qwen3.5llm\3.5mmproj-BF16.gguf" --port 8080 --host localhost -c 4096 -ngl 99 -b 512 --no-warmup

echo.
echo Server stopped
pause
