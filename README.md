# Hub of Edits: Offline PDF Editor & Document Tools

[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Available-blue?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/hub-of-edits-offline-pdf/djlbcalgapcjflgdiaomenjplphejhbp)
[![Website](https://img.shields.io/badge/Website-hubofedits.com-green)](https://hubofedits.com/)
[![Version](https://img.shields.io/badge/Version-1.0.2-orange.svg)](manifest.json)
[![Manifest](https://img.shields.io/badge/Manifest-V3-brightgreen.svg)](manifest.json)
[![Offline](https://img.shields.io/badge/Offline-100%25_Client--Side-success.svg)](#100-offline--privacy-first)

**Hub of Edits** is a lightweight, privacy-oriented Chrome extension that lets you edit, convert, organize, and secure PDF documents directly inside your browser.

---

## 🔗 Official Links

- 🌐 **Chrome Web Store Extension**: [Install Hub of Edits on Chrome Web Store](https://chromewebstore.google.com/detail/hub-of-edits-offline-pdf/djlbcalgapcjflgdiaomenjplphejhbp)
- 🚀 **Main Website**: [hubofedits.com](https://hubofedits.com/)  
  *Looking for even more advanced features? Visit our website for extended conversion options, media tools, batch processing, and continuous updates.*

---

## 🔒 100% Offline & Privacy-First

Unlike traditional online converters, **Hub of Edits processes everything locally on your machine**:

- **Zero Cloud Uploads**: Your files never leave your computer. All processing is executed client-side using JavaScript and WebAssembly.
- **No Internet Required**: Works completely offline without an active network connection.
- **Zero Data Collection**: No analytics, no tracking, and no external requests for document operations.
- **Strict Privacy**: Ideal for sensitive documents such as contracts, invoices, personal IDs, and confidential reports.

---

## ⚡ Core Features

### 🔄 Convert & Extract
- **JPG to PDF**: Turn photos, screenshots, and images into formatted PDF files.
- **PDF to JPG**: Extract high-resolution images from individual pages or whole documents.
- **PDF to Word**: Convert PDF pages into editable `.docx` documents.
- **Video to PDF**: Capture frames and sequences from video files into PDF format.

### 🛠️ Organize & Secure
- **Compress PDF**: Reduce file size directly on your device while preserving quality.
- **Split PDF**: Extract specific pages or split multi-page documents into parts.
- **Merge PDF**: Combine multiple PDFs into a single file with custom ordering.
- **Edit PDF**: Add text annotations, freehand drawings, and custom signatures.
- **Protect PDF**: Secure files with password protection and AES encryption.
- **Unlock PDF**: Remove password security from your encrypted PDF documents.
- **Watermark PDF**: Apply custom text or graphic stamps across document pages.

---

## 📥 Installation Instructions

### Method 1: Chrome Web Store (Recommended)
1. Go to the [Hub of Edits Extension Page](https://chromewebstore.google.com/detail/hub-of-edits-offline-pdf/djlbcalgapcjflgdiaomenjplphejhbp).
2. Click **Add to Chrome**.
3. Pin the extension to your toolbar and click the icon anytime you want to open the workspace.

---

### Method 2: Load Unpacked (Developer Mode)
If you want to run or test the extension directly from the source code:

1. Clone or download this repository:
   ```bash
   git clone git@github.com:hubofedits/Hub-of-Edits-Offline-PDF-Editor-Tools-Chrome-Extension.git
   ```
2. Open Google Chrome and go to:
   ```text
   chrome://extensions/
   ```
3. Enable **Developer mode** using the toggle switch in the top-right corner.
4. Click the **Load unpacked** button in the top-left corner.
5. Select the repository root folder (the folder containing `manifest.json`).
6. The extension is now installed. Click its icon in the browser toolbar to launch.

---

## 📂 Project Structure

```text
├── manifest.json       # Manifest V3 extension configuration
├── background.js       # Service worker launching the app
├── app.html            # Main application interface
├── app.js              # Application logic and local file processors
├── styles.css          # Design system and layout styles
├── icon.png            # Extension icon
├── lib/                # Embedded client-side vendor libraries
│   ├── pdf-lib.min.js
│   ├── pdf.min.mjs
│   ├── pdf.worker.min.mjs
│   ├── docx.iife.js
│   ├── html2pdf.bundle.min.js
│   ├── jszip.min.js
│   ├── mammoth.browser.min.js
│   ├── qrcode.min.js
│   ├── xlsx.full.min.js
│   ├── pdf-decrypt/
│   └── pdf-encrypt/
└── README.md           # Project documentation
```

---

## 🌟 Discover More at Hub of Edits

While this extension delivers fast, offline daily PDF tools directly in your browser, our full web platform provides a wider selection of creative, document, and media manipulation utilities:

👉 **Visit [hubofedits.com](https://hubofedits.com/) for the complete suite of tools.**
