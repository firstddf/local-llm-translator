# Local LLM Web Translator Chrome Extension

A Chrome extension that translates English web pages to Chinese using local LLM models. Works completely offline, ensuring privacy and security.

## Features

### Three Translation Modes
1. **Contrast Mode** - Show original text (with gray wavy underline) and translation (green bold)
2. **Replace Mode** - Show only translation for a cleaner page
3. **Original Mode** - Refresh page to show original English

### Core Features
- ✅ Batch Translation - Translate 50 texts at once for better performance
- ✅ Scroll Translation - Automatically translate new content when scrolling
- ✅ Shadow DOM Support - Translate dynamically loaded content
- ✅ Smart Recognition - Automatically distinguish between tags and article content
- ✅ Logging System - Complete debug logs with save functionality

## Installation

### 1. Install Chrome Extension

1. Open Chrome browser
2. Go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked"
5. Select the `release` folder
6. Extension installed

### 2. Start Local Model Service

1. Download llama.cpp and translation model
2. Modify model path in `start-server.bat`
3. Double-click to run `start-server.bat`
4. Wait for service to start (default port: 8080)

### 3. Configure Extension

1. Click extension icon in browser toolbar
2. Click "⚙ Settings"
3. Confirm API endpoint is `http://localhost:8080`
4. Set target language to "Chinese"

## Usage

1. Open any English web page
2. Click extension icon to open popup
3. Click "Translate Current Page" button
4. Page will be translated to Chinese
5. Scroll down, new content will be automatically translated
6. Switch between three translation modes

## System Requirements

- Chrome browser 88 or higher
- Windows 10/11
- Local LLM model (Qwen3.5-4B or higher recommended)
- At least 8GB RAM (16GB recommended)
- GPU acceleration (optional, but highly recommended)

## File Structure

```
release/
├── manifest.json          # Extension configuration
├── background.js          # Service Worker, handles translation requests
├── content.js             # Content script, page text extraction and rendering
├── popup.html             # Popup UI HTML
├── popup.js               # Popup UI logic
├── options.html           # Settings page HTML
├── options.js             # Settings page logic
├── styles.css             # Stylesheet
├── start-server.bat       # Startup script
├── icon16.png             # Extension icon 16x16
├── icon48.png             # Extension icon 48x48
├── icon128.png            # Extension icon 128x128
└── README.md              # User documentation
```

## Technical Details

### API Configuration

- Default endpoint: `http://localhost:8080`
- Request method: `POST`
- Request path: `/completion`
- Context length: 4096
- Temperature: 0.3

### Translation Process

1. Extract page text (up to 50 items/batch)
2. Build batch translation prompt
3. Send to local LLM service
4. Parse translation results
5. Render to page according to mode

### Performance Optimization

- Batch translation reduces request count
- Scroll delay 500ms to avoid frequent triggers
- WeakSet marks translated nodes
- Log limit (max 1000 entries)

## FAQ

### Q: Translation result is original text
**A:** 
1. Check if llama.cpp server is running
2. Visit `http://localhost:8080` to confirm service is working
3. Confirm model supports Chinese translation
4. Check model path configuration

### Q: Slow translation speed
**A:**
1. Use GPU acceleration (add `-ngl 99` parameter)
2. Reduce context length (modify `-c` parameter)
3. Use smaller model (e.g., Qwen3.5-2B)
4. Reduce batch size (modify 50 in code)

### Q: Some content not translated
**A:**
1. Code blocks and form elements are automatically skipped
2. Translated content won't be translated again
3. Click "Translate Current Page" to rescan
4. Refresh page and translate again

### Q: Mode switch no response
**A:**
1. "Original Mode" refreshes page, this is normal behavior
2. Check browser console for errors
3. Reload extension and retry

## Debugging

### View Logs

1. **Content Script Logs**: 
   - Right-click page → Inspect → Console
   - Filter `content.js` related logs

2. **Service Worker Logs**:
   - Go to `chrome://extensions/`
   - Find extension → View: Service Worker
   - Open Developer Tools

3. **Save Logs**:
   - Click "💾 Save Logs" button in popup
   - Log file saved to Downloads folder

### Test Page

Open `test.html` file for functional testing

## Changelog

### v1.0 (2026-03-14)
- ✅ Initial release
- ✅ Three translation modes support
- ✅ Batch translation feature
- ✅ Scroll translation feature
- ✅ Shadow DOM support
- ✅ Complete logging system
- ✅ Local model integration

## Developer Information

### Repository
- GitHub: https://github.com/firstddf
- Gitee: https://gitee.com/firstddf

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

# Create release package
```

### Contributing

Issues and Pull Requests are welcome!

## License

GPL-3.0 License

## Acknowledgments

- llama.cpp team
- Qwen model team
- Chrome extension documentation

---

**Author**: firstddf  
**Release Date**: 2026-03-14  
**Version**: v1.0
