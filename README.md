# Local LLM Web Translator

A Chrome extension for translating English web pages to Chinese using local LLM models.

## 🚀 Quick Start

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/firstddf/local-llm-translator.git
   cd local-llm-translator
   ```

2. **Install Chrome Extension**
   - Open Chrome browser
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `release` folder

3. **Start Local Model Service**
   - Download [llama.cpp](https://github.com/ggerganov/llama.cpp)
   - Download a translation model (e.g., Qwen3.5-4B)
   - Modify model path in `start-server.bat`
   - Run `start-server.bat`

4. **Configure**
   - Click extension icon
   - Go to Settings
   - Set API endpoint to `http://localhost:8080`

## 📁 Files

```
local-llm-translator/
├── release/                 # Chrome extension files (install this folder)
│   ├── manifest.json       # Extension configuration
│   ├── background.js       # Service Worker
│   ├── content.js          # Content script
│   ├── popup.html          # Popup UI
│   ├── popup.js            # Popup logic
│   ├── options.html        # Settings page
│   ├── options.js          # Settings logic
│   ├── styles.css          # Styles
│   ├── start-server.bat    # Server startup script
│   ├── icons/              # Extension icons
│   └── README.md           # User documentation
├── .gitignore              # Git ignore file
└── README.md               # This file
```

## ✨ Features

- **Three Translation Modes**: Contrast, Replace, Original
- **Batch Translation**: Translate 50 texts at once
- **Scroll Translation**: Auto-translate new content when scrolling
- **Shadow DOM Support**: Translate dynamically loaded content
- **Privacy First**: All translations happen locally
- **Complete Logging**: Debug logs with save functionality

## 📖 Documentation

See [release/README.md](release/README.md) for detailed user documentation.

## 🛠️ Development

### Build Release Package

```bash
# Create release folder
mkdir release

# Copy necessary files
xcopy *.js release\ /Y
xcopy *.html release\ /Y
xcopy *.css release\ /Y
xcopy *.png release\ /Y
xcopy *.bat release\ /Y
```

### Test

1. Load the `release` folder in Chrome extensions
2. Open any English web page
3. Click extension icon and translate

## 📋 Requirements

- Chrome 88+
- Windows 10/11
- Local LLM model (Qwen3.5-4B recommended)
- 8GB+ RAM (16GB recommended)
- GPU acceleration (optional)

## 📝 License

GPL-3.0 License

## 🔗 Links

- GitHub: https://github.com/firstddf
- Gitee: https://gitee.com/firstddf

## 🙏 Acknowledgments

- [llama.cpp](https://github.com/ggerganov/llama.cpp) team
- [Qwen](https://github.com/QwenLM/Qwen) model team
- Chrome extension documentation

---

**Author**: firstddf  
**Version**: v1.0  
**Release Date**: 2026-03-14
