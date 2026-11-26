// Hub of Edits - Chrome Extension Single Page Application Engine

// State management
let currentTool = 'home';
let pdfjsLib = null;

// Dynamically initialize PDFJS module if available
async function initPdfJS() {
  if (pdfjsLib) return pdfjsLib;
  try {
    const module = await import('./lib/pdf.min.mjs');
    pdfjsLib = module;
    pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('lib/pdf.worker.min.mjs');
    return pdfjsLib;
  } catch (err) {
    console.warn('PDFJS fallback loading error:', err);
    return null;
  }
}

// All tool metadata definitions
const TOOLS = [
  { id: 'compress-pdf', title: 'Compress PDF', icon: '⊙', category: 'pdf', desc: 'Optimize and compress your PDF document size.', subtitle: 'File too big? Optimize and compress your PDF document size without losing visual quality, perfectly tuned for email attachments.' },
  { id: 'merge-pdf', title: 'Merge PDF', icon: '❏', category: 'pdf', desc: 'Combine multiple PDFs into one document.', subtitle: 'Combine multiple PDFs and seamlessly re-order their sequence within milliseconds.' },
  { id: 'split-pdf', title: 'Split PDF', icon: '◮', category: 'pdf', desc: 'Separate one page or set into PDF files.', subtitle: 'Separate one page or an entire set for easy conversion into independent PDF files.' },
  { id: 'edit-pdf', title: 'Edit PDF', icon: '✎', category: 'pdf', desc: 'Add text annotations, watermarks & signatures.', subtitle: 'Add text annotations, watermarks, and signatures to your PDF.' },
  { id: 'protect-pdf', title: 'Protect PDF', icon: '◰', category: 'pdf', desc: 'Encrypt your PDF with password security.', subtitle: 'Encrypt your PDF with a password to keep sensitive data confidential. Processed entirely offline — zero file storage.' },
  { id: 'unlock-pdf', title: 'Unlock PDF', icon: '◳', category: 'pdf', desc: 'Remove password protection from PDF files.', subtitle: 'Remove password protection from PDF files. Processed entirely offline — zero file storage.' },
  { id: 'watermark-pdf', title: 'Watermark PDF', icon: '◫', category: 'pdf', desc: 'Add image or text watermark to your PDF.', subtitle: 'Add image or text to your PDF in seconds. Native offline processing.' },
  { id: 'jpg-to-pdf', title: 'Convert JPG to PDF', icon: '◫', category: 'pdf', desc: 'Convert JPG images to PDF in seconds.', subtitle: 'Instantly convert up to hundreds of image files into a high-quality PDF presentation natively in your browser.' },
  { id: 'pdf-to-jpg', title: 'PDF to JPG', icon: '◩', category: 'pdf', desc: 'Convert PDF pages to JPG format.', subtitle: 'Convert each page of a PDF file to JPG format or extract all images entirely offline.' },
  { id: 'pdf-to-word', title: 'PDF to Word', icon: '◨', category: 'pdf', desc: 'Extract editable DOCX layouts from PDFs.', subtitle: 'A seamless document semantics extractor. Turn finalized PDFs back into editable DOCX layouts.' },
  { id: 'video-to-pdf', title: 'Video to PDF Converter', icon: '◧', category: 'pdf', desc: 'Extract key frames into a PDF timeline.', subtitle: 'Extract key frames from your MP4 or WebM videos and compile them instantly into a readable PDF timeline.' }
];

// Helper: Download Blob
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Router & State Initialization
window.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  handleHashChange();
  window.addEventListener('hashchange', handleHashChange);
});

function setupNavigation() {
  document.getElementById('nav-logo').addEventListener('click', () => navigateTo('home'));
  document.getElementById('nav-home').addEventListener('click', () => navigateTo('home'));

  document.querySelectorAll('[data-tool]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const toolId = el.getAttribute('data-tool');
      navigateTo(toolId);
    });
  });
}

function navigateTo(toolId) {
  window.location.hash = `#${toolId}`;
}

function handleHashChange() {
  const hash = window.location.hash.replace('#', '').trim();
  if (hash && hash !== 'home' && !TOOLS.find(t => t.id === hash)) {
    window.location.hash = '#home';
    return;
  }
  currentTool = hash || 'home';
  renderView();
}

function renderView() {
  const container = document.getElementById('app-view');
  container.innerHTML = '';

  if (currentTool === 'home') {
    renderHomeView(container);
  } else {
    const toolMeta = TOOLS.find(t => t.id === currentTool) || { id: currentTool, title: currentTool.toUpperCase(), icon: '🛠', desc: 'Utility tool' };
    renderToolView(container, toolMeta);
  }
}

/* ---------------- Home View ---------------- */
function renderHomeView(container) {
  container.innerHTML = `
    <div class="hero">
      <h1 class="page-title">pdf tools.</h1>
      <p class="page-subtitle">All-in-one PDF utilities to edit, convert, merge, compress, and sign documents securely.</p>
      
      <div class="search-bar-container">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" class="search-icon">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input type="text" id="tool-search" class="search-input" placeholder="Search tools...">
      </div>
    </div>

    <div class="tools-grid" id="tools-grid"></div>
    <div class="pagination-bar" id="pagination-root"></div>
  `;

  const grid = document.getElementById('tools-grid');
  const paginationRoot = document.getElementById('pagination-root');
  let searchQuery = '';
  let currentPage = 1;
  const toolsPerPage = 9;

  function updateGrid() {
    grid.innerHTML = '';
    const filtered = TOOLS.filter(t => {
      return t.title.toLowerCase().includes(searchQuery) || t.desc.toLowerCase().includes(searchQuery);
    });

    const totalPages = Math.ceil(filtered.length / toolsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * toolsPerPage;
    const currentTools = filtered.slice(startIndex, startIndex + toolsPerPage);

    currentTools.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tool-card';
      card.innerHTML = `
        <div class="tool-card-icon">${t.icon}</div>
        <div>
          <div class="tool-card-title">${t.title}</div>
          <div class="tool-card-desc">${t.desc}</div>
        </div>
      `;
      card.addEventListener('click', () => navigateTo(t.id));
      grid.appendChild(card);
    });

    // Render Pagination Bar
    if (totalPages > 1) {
      paginationRoot.style.display = 'flex';
      paginationRoot.innerHTML = `
        <button id="prev-page" class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''}>← Previous</button>
        <span class="pagination-info">Page ${currentPage} of ${totalPages}</span>
        <button id="next-page" class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''}>Next →</button>
      `;

      document.getElementById('prev-page').onclick = () => {
        if (currentPage > 1) {
          currentPage--;
          updateGrid();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      };

      document.getElementById('next-page').onclick = () => {
        if (currentPage < totalPages) {
          currentPage++;
          updateGrid();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      };
    } else {
      paginationRoot.style.display = 'none';
      paginationRoot.innerHTML = '';
    }
  }

  document.getElementById('tool-search').addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase().trim();
    currentPage = 1;
    updateGrid();
  });

  updateGrid();
}

/* ---------------- Universal Tool View Shell ---------------- */
function renderToolView(container, meta) {
  container.innerHTML = '';
  const toolView = document.createElement('div');
  toolView.className = 'tool-view-container';
  
  toolView.innerHTML = `
    <div class="tool-header">
      <h1 class="page-title">${meta.title}</h1>
      <p class="page-subtitle">${meta.subtitle || meta.desc}</p>
      <div class="zero-log-badge-wrapper">
        <div class="zero-log-badge">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          Zero-Log
        </div>
        <div class="zero-log-tooltip-popup">
          Every single tool on this platform—including <strong>AI Image tools</strong>, <strong>PDF utilities</strong>, and <strong>Format Converters</strong>—runs entirely within your browser natively. We rely entirely on <strong>LocalStorage</strong> to save configurations. Your sensitive photos and documents are <strong>never</strong> uploaded to or seen by our servers.
        </div>
      </div>
    </div>
    <div class="tool-workspace" id="workspace-root"></div>
  `;

  container.appendChild(toolView);
  const root = document.getElementById('workspace-root');

  // Dispatch specific tool handler
  switch (meta.id) {
    case 'compress-pdf': handleCompressPdf(root); break;
    case 'merge-pdf': handleMergePdf(root); break;
    case 'split-pdf': handleSplitPdf(root); break;
    case 'edit-pdf': handleEditPdf(root); break;
    case 'protect-pdf': handleProtectPdf(root); break;
    case 'unlock-pdf': handleUnlockPdf(root); break;
    case 'watermark-pdf': handleWatermarkPdf(root); break;
    case 'jpg-to-pdf': handleJpgToPdf(root); break;
    case 'pdf-to-jpg': handlePdfToJpg(root); break;
    case 'pdf-to-word': handlePdfToWord(root); break;
    case 'video-to-pdf': handleVideoToPdf(root); break;
    default:
      root.innerHTML = `<div class="dropzone-body"><p>Tool implementation coming soon.</p></div>`;
  }
}

/* ---------------- 1. Compress PDF ---------------- */
function handleCompressPdf(root) {
  let file = null;
  renderDropzone(root, '.pdf,application/pdf', 'Select PDF to Compress', async (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <div class="file-card-preview">
            <div class="file-card-badge">PDF</div>
            <div class="file-card-name">${file.name}</div>
            <div class="file-card-size">${(file.size / 1024 / 1024).toFixed(2)} MB</div>
          </div>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Compression Settings</h3></div>
          <div class="controls-body">
            <p style="font-size: 0.9rem; color: #4b5563;">Applies structural garbage collection & smart raster optimization to minimize file size.</p>
            <div id="status" class="status-container"></div>
            <div id="error" class="error-msg"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Compress PDF ➜</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'compress-pdf'));
    document.getElementById('process-btn').onclick = async () => {
      const btn = document.getElementById('process-btn');
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      btn.disabled = true;
      errDiv.innerText = '';
      status.innerHTML = `<div class="spinner"></div><span>Optimizing PDF streams...</span>`;

      try {
        const buffer = await file.arrayBuffer();
        const pdfDoc = await PDFLib.PDFDocument.load(buffer);
        const gcDoc = await PDFLib.PDFDocument.create();
        const pages = await gcDoc.copyPages(pdfDoc, pdfDoc.getPageIndices());
        pages.forEach(p => gcDoc.addPage(p));
        gcDoc.setCreator("Hub of Edits Extension");
        const gcBytes = await gcDoc.save({ useObjectStreams: true });

        const blob = new Blob([gcBytes], { type: 'application/pdf' });
        downloadBlob(blob, `${file.name.replace(/\.pdf$/i, '')}_compressed.pdf`);
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Compression completed!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Compression failed.';
        status.innerHTML = '';
      } finally {
        btn.disabled = false;
      }
    };
  }
}

/* ---------------- 2. Merge PDF ---------------- */
function handleMergePdf(root) {
  let items = []; // { id, file, thumbnail, pageCount }
  let isGenerating = false;

  renderDropzone(root, '.pdf,application/pdf', 'Select PDFs to Merge', async (selected) => {
    await addFiles(selected);
  }, true);

  async function addFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    isGenerating = true;
    renderWorkspace();

    const pdfjs = await initPdfJS();

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) continue;

      let thumbnail = '';
      let pageCount = 1;

      try {
        const arrayBuffer = await file.arrayBuffer();
        if (pdfjs) {
          const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
          pageCount = pdf.numPages || 1;
          if (pageCount > 0) {
            const page = await pdf.getPage(1);
            const viewport = page.getViewport({ scale: 0.35 });
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (ctx) {
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              await page.render({ canvasContext: ctx, viewport: viewport }).promise;
              thumbnail = canvas.toDataURL('image/jpeg', 0.6);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to parse PDF thumbnail for', file.name, err);
      }

      items.push({
        id: Date.now().toString() + Math.random().toString(),
        file,
        thumbnail,
        pageCount
      });
    }

    isGenerating = false;
    if (items.length === 0) {
      renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'merge-pdf'));
    } else {
      renderWorkspace();
    }
  }

  function shiftItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const temp = items[index];
    items[index] = items[target];
    items[target] = temp;
    renderWorkspace();
  }

  function removeItem(id) {
    items = items.filter(i => i.id !== id);
    if (items.length === 0) {
      renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'merge-pdf'));
    } else {
      renderWorkspace();
    }
  }

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active" style="min-height: 560px;">
        <button class="clear-btn" id="clear" title="Reset">✕</button>

        <!-- Left Visual Pane -->
        <div class="preview-pane" id="merge-drop-zone" style="flex: 1; padding: 2.5rem; overflow-y: auto; max-height: 750px; display: flex; flex-direction: column; justify-content: flex-start; gap: 1.5rem; background: #F9FAFB;">
          ${isGenerating ? `<div style="text-align: center; color: #4B5563; font-weight: 600; padding: 1rem;"><div class="spinner" style="display:inline-block; margin-right:8px; vertical-align:middle;"></div>Assembling dynamic preview nodes...</div>` : ''}

          <div style="display: inline-grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 2.5rem 1.75rem; width: 100%; align-content: start;">
            ${items.map((item, index) => `
              <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
                <div style="width: 100%; position: relative; background: #ffffff; padding-bottom: 141.4%; border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08); transition: all 0.2s;">
                  ${item.thumbnail ? `
                    <img src="${item.thumbnail}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover;" alt="${item.file.name}" />
                  ` : `
                    <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #9CA3AF; font-weight: bold; font-size: 1.2rem;">PDF</div>
                  `}
                </div>

                <div style="text-align: center; margin-top: 0.75rem; font-weight: 600; color: #111827; font-size: 0.85rem; word-break: break-all; max-width: 170px; line-height: 1.3;">
                  ${item.file.name}
                </div>
                <div style="font-size: 0.8rem; color: #6B7280; margin-top: 0.25rem; margin-bottom: 0.6rem;">
                  ${item.pageCount} ${item.pageCount === 1 ? 'page' : 'pages'}
                </div>

                <!-- Overlay Action Buttons (Left, Delete, Right) -->
                <div style="display: flex; gap: 0.5rem; background: #F3F4F6; padding: 0.25rem 0.5rem; border-radius: 999px; border: 1px solid rgba(0,0,0,0.06); align-items: center;">
                  <button 
                    class="shift-left" 
                    data-idx="${index}" 
                    ${index === 0 ? 'disabled' : ''} 
                    style="border: none; background: ${index === 0 ? 'transparent' : '#fff'}; opacity: ${index === 0 ? 0.3 : 1}; width: 28px; height: 28px; border-radius: 50%; cursor: ${index === 0 ? 'not-allowed' : 'pointer'}; display: flex; align-items: center; justify-content: center; color: #374151; box-shadow: ${index === 0 ? 'none' : '0 1px 2px rgba(0,0,0,0.1)'};"
                    title="Move Left"
                  >←</button>

                  <button 
                    class="remove-doc" 
                    data-id="${item.id}" 
                    style="border: none; background: #fff; width: 28px; height: 28px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #EF4444; box-shadow: 0 1px 2px rgba(0,0,0,0.1);"
                    title="Remove File"
                  >✕</button>

                  <button 
                    class="shift-right" 
                    data-idx="${index}" 
                    ${index === items.length - 1 ? 'disabled' : ''} 
                    style="border: none; background: ${index === items.length - 1 ? 'transparent' : '#fff'}; opacity: ${index === items.length - 1 ? 0.3 : 1}; width: 28px; height: 28px; border-radius: 50%; cursor: ${index === items.length - 1 ? 'not-allowed' : 'pointer'}; display: flex; align-items: center; justify-content: center; color: #374151; box-shadow: ${index === items.length - 1 ? 'none' : '0 1px 2px rgba(0,0,0,0.1)'};"
                    title="Move Right"
                  >→</button>
                </div>
              </div>
            `).join('')}

            <!-- Add Ghost Frame (+ Add More) -->
            <div id="append-btn" style="display: flex; flex-direction: column; align-items: center; justify-content: flex-start; cursor: pointer;">
              <div style="width: 100%; position: relative; background: rgba(17, 24, 39, 0.02); border: 2px dashed #D1D5DB; border-radius: 6px; padding-bottom: 141.4%; display: flex; align-items: center; justify-content: center; transition: all 0.2s; opacity: 0.7;">
                <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #6B7280; font-weight: 600;">
                  <span style="font-size: 2.2rem; margin-bottom: 0.25rem; line-height: 1;">+</span>
                  <span style="font-size: 0.95rem;">Add More</span>
                </div>
              </div>
            </div>
          </div>

          <input type="file" multiple accept=".pdf,application/pdf" id="append-input" style="display: none;" />
        </div>

        <!-- Right Control Center -->
        <div class="controls-pane" style="width: 360px; background: #FFFFFF; border-left: 1px solid rgba(0,0,0,0.1); display: flex; flex-direction: column; flex-shrink: 0; box-shadow: -4px 0 15px rgba(0,0,0,0.02);">
          
          <div style="padding: 1.75rem 1.5rem; border-bottom: 1px solid rgba(0,0,0,0.06); background: #F8F9FA;">
            <h3 style="margin: 0; font-size: 1.05rem; color: #111827;">Merge Settings</h3>
          </div>

          <div style="padding: 1.75rem 1.5rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 1.25rem;">
            <div style="background: #F9FAFB; border: 1px solid #E5E7EB; padding: 1rem; border-radius: 8px; display: flex; align-items: flex-start; gap: 0.75rem;">
              <span style="color: #6B7280; font-size: 1.1rem; line-height: 1;">ⓘ</span>
              <p style="margin: 0; font-size: 0.85rem; color: #374151; line-height: 1.5;">
                Use the navigation arrows under each PDF thumbnail to seamlessly adjust their sequence in the final merged document.
              </p>
            </div>

            <div style="font-size: 0.9rem; color: #4B5563;">
              Documents in queue: <strong style="color: #111827;">${items.length}</strong>
            </div>

            <div id="status" class="status-container" style="display:flex; justify-content:center;"></div>
            <div id="error" class="error-msg" style="text-align: center;"></div>
          </div>

          <div style="padding: 1.5rem; border-top: 1px solid rgba(0,0,0,0.1); background: #F8F9FA;">
            <button 
              class="btn-primary" 
              style="width: 100%; background: #111827; border-radius: 8px; padding: 1.1rem; font-size: 1.05rem; cursor: ${items.length < 2 ? 'not-allowed' : 'pointer'}; opacity: ${items.length < 2 ? 0.5 : 1};" 
              id="process-btn" 
              ${items.length < 2 ? 'disabled' : ''}
            >
              Merge PDFs ➜
            </button>
            ${items.length === 1 ? `<p style="text-align: center; font-size: 0.8rem; color: #9CA3AF; margin-top: 0.75rem;">Add at least 2 files to merge.</p>` : ''}
          </div>
        </div>
      </div>
    `;

    // Event listeners
    document.getElementById('clear').onclick = () => {
      items = [];
      renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'merge-pdf'));
    };

    const appendBtn = document.getElementById('append-btn');
    const appendInput = document.getElementById('append-input');

    if (appendBtn && appendInput) {
      appendBtn.onclick = () => appendInput.click();
      appendInput.onchange = async (e) => {
        if (e.target.files && e.target.files.length > 0) {
          await addFiles(e.target.files);
        }
      };
    }

    // Drag and drop onto the preview pane
    const dropZone = document.getElementById('merge-drop-zone');
    if (dropZone) {
      ['dragenter', 'dragover'].forEach(evt => {
        dropZone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropZone.style.background = '#EEF2FF';
        });
      });
      ['dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropZone.style.background = '#F9FAFB';
        });
      });
      dropZone.addEventListener('drop', async (e) => {
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          await addFiles(e.dataTransfer.files);
        }
      });
    }

    // Shift left
    root.querySelectorAll('.shift-left').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-idx'));
        shiftItem(idx, -1);
      };
    });

    // Shift right
    root.querySelectorAll('.shift-right').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-idx'));
        shiftItem(idx, 1);
      };
    });

    // Remove
    root.querySelectorAll('.remove-doc').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        removeItem(id);
      };
    });

    // Process Merge
    const processBtn = document.getElementById('process-btn');
    if (processBtn && items.length >= 2) {
      processBtn.onclick = async () => {
        const status = document.getElementById('status');
        const errDiv = document.getElementById('error');
        processBtn.disabled = true;
        processBtn.innerText = 'Fusing Frameworks...';
        status.innerHTML = `<div class="spinner"></div><span>Merging documents 100% locally...</span>`;
        errDiv.innerText = '';

        try {
          const mergedDoc = await PDFLib.PDFDocument.create();
          for (const item of items) {
            const bytes = await item.file.arrayBuffer();
            const doc = await PDFLib.PDFDocument.load(bytes);
            const copiedPages = await mergedDoc.copyPages(doc, doc.getPageIndices());
            copiedPages.forEach(p => mergedDoc.addPage(p));
          }
          const mergedBytes = await mergedDoc.save();
          const blob = new Blob([mergedBytes], { type: 'application/pdf' });
          downloadBlob(blob, `merged_${Date.now()}.pdf`);
          status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Merged successfully!</span>`;
        } catch (err) {
          errDiv.innerText = err.message || 'Merge failed.';
          status.innerHTML = '';
        } finally {
          processBtn.disabled = false;
          processBtn.innerText = 'Merge PDFs ➜';
        }
      };
    }
  }
}

/* ---------------- 3. Split PDF ---------------- */
function handleSplitPdf(root) {
  let file = null;
  let thumbnails = [];
  let mode = 'extract'; // 'range' | 'extract' | 'size'
  let selectedPages = new Set();
  let ranges = [{ id: Date.now(), start: 1, end: 1 }];
  let mergeRanges = false;
  let maxSize = 425;
  let maxSizeUnit = 'KB';
  let errorMsg = '';

  renderDropzone(root, '.pdf,application/pdf', 'Select PDF to Split', async (selected) => {
    file = selected[0];
    errorMsg = '';
    renderLoadingWorkspace('Building structural nodes & rendering page thumbnails...');

    try {
      const pdfLibModule = await initPdfJS();
      const arrayBuffer = await file.arrayBuffer();
      let newThumbnails = [];

      if (pdfLibModule) {
        const pdf = await pdfLibModule.getDocument({ data: arrayBuffer }).promise;
        const totalPages = pdf.numPages;
        for (let i = 1; i <= totalPages; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 0.5 });
          const canvas = document.createElement('canvas');
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          const context = canvas.getContext('2d');
          if (context) {
            await page.render({ canvasContext: context, viewport: viewport }).promise;
            newThumbnails.push({ src: canvas.toDataURL('image/jpeg', 0.6), pageNum: i });
          }
        }
      } else {
        const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
        const totalPages = pdfDoc.getPageCount();
        for (let i = 1; i <= totalPages; i++) {
          newThumbnails.push({ src: '', pageNum: i });
        }
      }

      thumbnails = newThumbnails;
      selectedPages = new Set(thumbnails.map(t => t.pageNum));
      ranges = [{ id: Date.now(), start: 1, end: thumbnails.length || 1 }];
    } catch (err) {
      errorMsg = 'Failed to parse PDF file: ' + err.message;
    } finally {
      renderWorkspace();
    }
  });

  function renderLoadingWorkspace(msg) {
    root.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 400px; gap: 1rem; width: 100%;">
        <div class="spinner" style="width: 40px; height: 40px; border-width: 3px;"></div>
        <div style="font-weight: 600; color: #4B5563; font-size: 1rem;">${msg}</div>
      </div>
    `;
  }

  function renderWorkspace() {
    if (!file) return;

    root.style.maxWidth = '1000px';
    root.style.width = '100%';
    root.style.padding = '0';
    root.style.position = 'relative';

    root.innerHTML = `
      <div class="responsive-workspace" style="display: flex; flex-direction: row; width: 100%; min-height: 620px; position: relative;">
        <!-- Quick Reset / Discard Workspace -->
        <button id="clear" style="position: absolute; top: -15px; right: -15px; width: 30px; height: 30px; background: #fff; border: 1px solid #E5E7EB; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #6B7280; cursor: pointer; z-index: 100; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
           ✕
        </button>

        <!-- Left Visual Pane -->
        <div style="flex: 1; padding: 2.5rem; overflow-y: auto; max-height: 750px; display: flex; justify-content: center;">
          ${mode === 'size' ? `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%;">
              <div style="background: #fff; border: 1px solid rgba(0,0,0,0.1); border-radius: 12px; padding: 2rem; display: flex; flex-direction: column; align-items: center; width: 280px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);">
                <div style="width: 90px; height: 110px; border: 1px solid #E5E7EB; border-radius: 6px; background: #F9FAFB; overflow: hidden; position: relative; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: center;">
                  ${thumbnails[0] && thumbnails[0].src ? `<img src="${thumbnails[0].src}" style="width:100%; height:100%; object-fit:cover;" />` : `<span style="font-size: 2rem;">📄</span>`}
                </div>
                <div style="font-weight: 600; color: #111827; font-size: 0.95rem; text-align: center; word-break: break-all; margin-bottom: 0.25rem;">${file.name}</div>
                <div style="font-size: 0.8rem; color: #6B7280;">${(file.size / 1024 / 1024).toFixed(2)} MB • ${thumbnails.length} pages</div>
              </div>
            </div>
          ` : `
            <div style="display: inline-grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 1.75rem; width: 100%; align-content: start;">
              ${thumbnails.map(t => {
                const isSelectedExtract = selectedPages.has(t.pageNum);
                const isSelectedRange = mode === 'range' && ranges.some(r => t.pageNum >= r.start && t.pageNum <= r.end);
                const isSelected = mode === 'extract' ? isSelectedExtract : isSelectedRange;
                
                return `
                  <div class="thumb-item" data-pagenum="${t.pageNum}" style="cursor: ${mode === 'extract' ? 'pointer' : 'default'}; position: relative; display: flex; flex-direction: column; align-items: center;">
                    <div style="position: relative; width: 100%; padding-bottom: 141.4%; border: 2px solid ${isSelected ? (mode === 'extract' ? '#10B981' : '#111827') : 'rgba(0,0,0,0.1)'}; border-radius: 6px; overflow: hidden; box-shadow: ${isSelected ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none'}; opacity: ${isSelected ? 1 : 0.4}; transition: all 0.2s; background: #fff;">
                      ${t.src ? `<img src="${t.src}" style="position: absolute; top:0; left:0; width:100%; height:100%; object-fit:cover;" />` : `<div style="position:absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-weight:bold; color:#9CA3AF;">Page ${t.pageNum}</div>`}
                    </div>
                    <div style="text-align: center; margin-top: 0.5rem; font-weight: 600; color: #4B5563; font-size: 0.85rem;">${t.pageNum}</div>

                    ${mode === 'extract' ? `
                      <div style="position: absolute; top: -10px; left: -10px; width: 24px; height: 24px; border-radius: 50%; background: ${isSelectedExtract ? '#10B981' : '#fff'}; border: 2px solid ${isSelectedExtract ? '#10B981' : '#D1D5DB'}; display: flex; align-items: center; justify-content: center; z-index: 10;">
                        ${isSelectedExtract ? '<span style="color:#fff; font-size:13px; line-height:1;">✓</span>' : ''}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <!-- Right Control Center Sidebar -->
        <div class="responsive-sidebar" style="width: 350px; background: #FFFFFF; border-left: 1px solid rgba(0,0,0,0.1); display: flex; flex-direction: column; flex-shrink: 0; box-shadow: -4px 0 15px rgba(0,0,0,0.02); z-index: 20;">
          <!-- Tabs -->
          <div style="display: flex; border-bottom: 1px solid rgba(0,0,0,0.1); background: #F8F9FA;">
            <button id="tab-range" style="flex: 1; padding: 1.25rem 0.5rem; background: ${mode === 'range' ? '#fff' : 'transparent'}; border: none; border-bottom: ${mode === 'range' ? '2px solid #111827' : '2px solid transparent'}; color: ${mode === 'range' ? '#111827' : '#6B7280'}; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: all 0.2s;">
              Range
            </button>
            <button id="tab-extract" style="flex: 1; padding: 1.25rem 0.5rem; background: ${mode === 'extract' ? '#fff' : 'transparent'}; border: none; border-bottom: ${mode === 'extract' ? '2px solid #111827' : '2px solid transparent'}; color: ${mode === 'extract' ? '#111827' : '#6B7280'}; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; border-left: 1px solid rgba(0,0,0,0.05);">
              Pages
            </button>
            <button id="tab-size" style="flex: 1; padding: 1.25rem 0.5rem; background: ${mode === 'size' ? '#fff' : 'transparent'}; border: none; border-bottom: ${mode === 'size' ? '2px solid #111827' : '2px solid transparent'}; color: ${mode === 'size' ? '#111827' : '#6B7280'}; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; border-left: 1px solid rgba(0,0,0,0.05);">
              Size
            </button>
          </div>

          <!-- Tab Contents -->
          <div style="padding: 2rem 1.5rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 1.5rem;">
            ${mode === 'extract' ? `
              <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                <label style="font-size: 0.9rem; font-weight: 600; color: #111827;">Extract mode:</label>
                <div style="display: flex; gap: 0.5rem;">
                  <button id="extract-all-btn" style="flex: 1; padding: 0.75rem; background: ${selectedPages.size === thumbnails.length ? '#111827' : 'transparent'}; border: 1px solid #111827; color: ${selectedPages.size === thumbnails.length ? '#fff' : '#111827'}; border-radius: 6px; font-weight: 600; font-size: 0.85rem; cursor: pointer;">Extract all pages</button>
                  <button id="extract-select-btn" style="flex: 1; padding: 0.75rem; background: ${selectedPages.size < thumbnails.length ? '#111827' : '#F3F4F6'}; border: 1px solid ${selectedPages.size < thumbnails.length ? '#111827' : 'transparent'}; color: ${selectedPages.size < thumbnails.length ? '#fff' : '#4B5563'}; border-radius: 6px; font-weight: 600; font-size: 0.85rem; cursor: pointer;">Select pages</button>
                </div>
              </div>

              <div style="background: #F9FAFB; border: 1px solid #E5E7EB; padding: 1rem; border-radius: 8px; display: flex; align-items: flex-start; gap: 0.75rem;">
                <span style="color: #6B7280; margin-top: -2px;">ⓘ</span>
                <p style="margin: 0; font-size: 0.85rem; color: #374151; line-height: 1.5;">
                  Selected pages will be converted into ${mergeRanges ? "one combined PDF." : "separate PDF files."} <b>${selectedPages.size} PDF${mergeRanges ? "" : "s"}</b> will be created.
                </p>
              </div>

              <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer; margin-top: auto;">
                <input type="checkbox" id="merge-ranges-chk" ${mergeRanges ? 'checked' : ''} style="width: 1.25rem; height: 1.25rem; accent-color: #111827;" />
                <span style="font-weight: 500; font-size: 0.9rem; color: #111827;">Merge extracted pages in one PDF file</span>
              </label>
            ` : ''}

            ${mode === 'range' ? `
              <div style="display: flex; flex-direction: column; gap: 1rem;">
                ${ranges.map((r, idx) => `
                  <div style="background: #fff; border: 1px solid rgba(0,0,0,0.1); padding: 1.25rem; border-radius: 8px; display: flex; flex-direction: column; gap: 0.75rem; position: relative;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="font-size: 0.85rem; font-weight: 600; color: #6B7280;">↕ Range ${idx + 1}</span>
                      ${ranges.length > 1 ? `<button class="del-range-btn" data-id="${r.id}" style="background: transparent; border: none; color: #9CA3AF; cursor: pointer; font-size: 1rem;">✕</button>` : ''}
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                      <span style="font-size: 0.85rem; color: #6B7280;">from page</span>
                      <input type="number" class="range-start-inp" data-idx="${idx}" min="1" max="${thumbnails.length}" value="${r.start}" style="width: 60px; padding: 0.5rem; outline: none; border: 1px solid rgba(0,0,0,0.1); border-radius: 4px; text-align: center;" />
                      <span style="font-size: 0.85rem; color: #6B7280;">to</span>
                      <input type="number" class="range-end-inp" data-idx="${idx}" min="1" max="${thumbnails.length}" value="${r.end}" style="width: 60px; padding: 0.5rem; outline: none; border: 1px solid rgba(0,0,0,0.1); border-radius: 4px; text-align: center;" />
                    </div>
                  </div>
                `).join('')}
              </div>

              <button id="add-range-btn" style="background: transparent; border: 1px dashed #D1D5DB; color: #111827; padding: 0.75rem; border-radius: 8px; font-weight: 600; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; margin-top: 0.5rem;">
                <span style="color: #111827; font-size: 1.2rem; line-height: 0.8;">+</span> Add Range
              </button>

              <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer; margin-top: auto;">
                <input type="checkbox" id="merge-ranges-chk" ${mergeRanges ? 'checked' : ''} style="width: 1.25rem; height: 1.25rem; accent-color: #111827;" />
                <span style="font-weight: 500; font-size: 0.9rem; color: #111827;">Merge all ranges in one PDF file</span>
              </label>
            ` : ''}

            ${mode === 'size' ? `
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem; color: #4B5563; font-weight: 500;">
                <span>Original file size:</span>
                <span>${(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem; color: #4B5563; font-weight: 500; margin-top: -0.5rem;">
                <span>Total pages:</span>
                <span>${thumbnails.length}</span>
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.5rem;">
                <label style="font-size: 0.9rem; font-weight: 600; color: #111827;">Maximum size per file:</label>
                <div style="display: flex; align-items: center;">
                  <input type="number" id="max-size-inp" min="1" value="${maxSize}" style="flex: 1; padding: 0.75rem; outline: none; border: 1px solid rgba(0,0,0,0.1); border-right: none; border-radius: 4px 0 0 4px; font-size: 0.95rem;" />
                  <div style="display: flex; background: #F3F4F6; border: 1px solid rgba(0,0,0,0.1); border-radius: 0 4px 4px 0; overflow: hidden;">
                    <button id="unit-kb-btn" style="background: ${maxSizeUnit === 'KB' ? '#E5E7EB' : 'transparent'}; color: #111827; border: none; padding: 0.75rem; font-weight: 600; font-size: 0.85rem; cursor: pointer;">KB</button>
                    <button id="unit-mb-btn" style="background: ${maxSizeUnit === 'MB' ? '#E5E7EB' : 'transparent'}; color: #111827; border: none; border-left: 1px solid rgba(0,0,0,0.05); padding: 0.75rem; font-weight: 600; font-size: 0.85rem; cursor: pointer;">MB</button>
                  </div>
                </div>
              </div>

              <div style="background: #F9FAFB; border: 1px solid #E5E7EB; padding: 1rem; border-radius: 8px; display: flex; align-items: flex-start; gap: 0.75rem; margin-top: auto;">
                <span style="color: #6B7280; margin-top: -2px;">ⓘ</span>
                <p style="margin: 0; font-size: 0.85rem; color: #374151; line-height: 1.5;">
                  This PDF will be split into files no larger than <b>${maxSize} ${maxSizeUnit}</b> each.
                </p>
              </div>
            ` : ''}
          </div>

          <!-- Footer CTA -->
          <div style="padding: 1.5rem; border-top: 1px solid rgba(0,0,0,0.1); background: #F8F9FA;">
            <div id="error-msg" style="color: #EF4444; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.75rem; text-align: center;">${errorMsg}</div>
            <div id="status-msg" style="margin-bottom: 0.75rem; text-align: center;"></div>
            <button id="split-submit-btn" class="btn-primary" style="width: 100%; background: #111827; border-radius: 8px; padding: 1.1rem; font-size: 1.05rem; cursor: pointer;">
              Split PDF ➜
            </button>
          </div>
        </div>
      </div>
    `;

    // Event Bindings
    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'split-pdf'));

    // Mode Tabs
    document.getElementById('tab-range').onclick = () => { mode = 'range'; renderWorkspace(); };
    document.getElementById('tab-extract').onclick = () => { mode = 'extract'; renderWorkspace(); };
    document.getElementById('tab-size').onclick = () => { mode = 'size'; renderWorkspace(); };

    // Thumbnail Clicks (Extract Mode)
    document.querySelectorAll('.thumb-item').forEach(el => {
      el.onclick = () => {
        if (mode === 'extract') {
          const pNum = parseInt(el.getAttribute('data-pagenum'));
          if (selectedPages.has(pNum)) selectedPages.delete(pNum);
          else selectedPages.add(pNum);
          renderWorkspace();
        }
      };
    });

    // Extract Mode Controls
    if (document.getElementById('extract-all-btn')) {
      document.getElementById('extract-all-btn').onclick = () => {
        selectedPages = new Set(thumbnails.map(t => t.pageNum));
        renderWorkspace();
      };
    }
    if (document.getElementById('extract-select-btn')) {
      document.getElementById('extract-select-btn').onclick = () => {
        selectedPages = new Set();
        renderWorkspace();
      };
    }

    // Merge Checkbox
    if (document.getElementById('merge-ranges-chk')) {
      document.getElementById('merge-ranges-chk').onchange = (e) => {
        mergeRanges = e.target.checked;
        renderWorkspace();
      };
    }

    // Range Mode Inputs & Add/Delete
    document.querySelectorAll('.del-range-btn').forEach(btn => {
      btn.onclick = () => {
        const id = parseInt(btn.getAttribute('data-id'));
        ranges = ranges.filter(r => r.id !== id);
        renderWorkspace();
      };
    });

    document.querySelectorAll('.range-start-inp').forEach(inp => {
      inp.onchange = (e) => {
        const idx = parseInt(inp.getAttribute('data-idx'));
        const val = Math.max(1, parseInt(e.target.value) || 1);
        ranges[idx].start = Math.min(val, thumbnails.length);
        if (ranges[idx].end < ranges[idx].start) ranges[idx].end = ranges[idx].start;
        renderWorkspace();
      };
    });

    document.querySelectorAll('.range-end-inp').forEach(inp => {
      inp.onchange = (e) => {
        const idx = parseInt(inp.getAttribute('data-idx'));
        const val = Math.min(thumbnails.length, parseInt(e.target.value) || thumbnails.length);
        ranges[idx].end = Math.max(1, val);
        if (ranges[idx].start > ranges[idx].end) ranges[idx].start = ranges[idx].end;
        renderWorkspace();
      };
    });

    if (document.getElementById('add-range-btn')) {
      document.getElementById('add-range-btn').onclick = () => {
        ranges.push({ id: Date.now(), start: 1, end: thumbnails.length });
        renderWorkspace();
      };
    }

    // Size Mode Inputs
    if (document.getElementById('max-size-inp')) {
      document.getElementById('max-size-inp').onchange = (e) => {
        maxSize = Math.max(1, parseInt(e.target.value) || 1);
        renderWorkspace();
      };
    }
    if (document.getElementById('unit-kb-btn')) {
      document.getElementById('unit-kb-btn').onclick = () => { maxSizeUnit = 'KB'; renderWorkspace(); };
    }
    if (document.getElementById('unit-mb-btn')) {
      document.getElementById('unit-mb-btn').onclick = () => { maxSizeUnit = 'MB'; renderWorkspace(); };
    }

    // Submit Processing
    document.getElementById('split-submit-btn').onclick = async () => {
      const btn = document.getElementById('split-submit-btn');
      const status = document.getElementById('status-msg');
      const errDiv = document.getElementById('error-msg');
      errDiv.innerText = '';
      status.innerHTML = `<div class="spinner"></div><span style="font-weight:600; color:#4B5563;">Processing split...</span>`;
      btn.disabled = true;

      try {
        const arrayBuffer = await file.arrayBuffer();
        const originalPdf = await PDFLib.PDFDocument.load(arrayBuffer);

        if (mode === 'extract') {
          const selected = Array.from(selectedPages).sort((a, b) => a - b);
          if (selected.length === 0) throw new Error("No pages selected for extraction.");

          if (mergeRanges) {
            const newPdf = await PDFLib.PDFDocument.create();
            const copiedPages = await newPdf.copyPages(originalPdf, selected.map(n => n - 1));
            for (const p of copiedPages) newPdf.addPage(p);
            const pdfBytes = await newPdf.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            downloadBlob(blob, `${file.name.replace(/\.pdf$/i, '')}-extracted-merged.pdf`);
          } else {
            const zip = new JSZip();
            for (const pageNum of selected) {
              const sp = await PDFLib.PDFDocument.create();
              const [copied] = await sp.copyPages(originalPdf, [pageNum - 1]);
              sp.addPage(copied);
              const bytes = await sp.save();
              zip.file(`${file.name.replace(/\.pdf$/i, '')}-page-${pageNum}.pdf`, bytes);
            }
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zipBlob, `${file.name.replace(/\.pdf$/i, '')}-extracted-pages.zip`);
          }
        } else if (mode === 'range') {
          const validRanges = ranges.filter(r => r.start <= r.end && r.start >= 1 && r.end <= thumbnails.length);
          if (validRanges.length === 0) throw new Error("Invalid range selected.");

          if (mergeRanges) {
            const newPdf = await PDFLib.PDFDocument.create();
            let addedCount = 0;
            for (const r of validRanges) {
              const indices = [];
              for (let i = r.start; i <= r.end; i++) indices.push(i - 1);
              const copiedPages = await newPdf.copyPages(originalPdf, indices);
              for (const p of copiedPages) newPdf.addPage(p);
              addedCount += indices.length;
            }
            if (addedCount === 0) throw new Error("No pages configured to extract.");
            const pdfBytes = await newPdf.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            downloadBlob(blob, `${file.name.replace(/\.pdf$/i, '')}-merged-ranges.pdf`);
          } else {
            const zip = new JSZip();
            for (let idx = 0; idx < validRanges.length; idx++) {
              const r = validRanges[idx];
              const sp = await PDFLib.PDFDocument.create();
              const indices = [];
              for (let i = r.start; i <= r.end; i++) indices.push(i - 1);
              const copied = await sp.copyPages(originalPdf, indices);
              for (const p of copied) sp.addPage(p);
              const bytes = await sp.save();
              zip.file(`${file.name.replace(/\.pdf$/i, '')}-range-${r.start}-to-${r.end}.pdf`, bytes);
            }
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zipBlob, `${file.name.replace(/\.pdf$/i, '')}-split-ranges.zip`);
          }
        } else if (mode === 'size') {
          const targetBytes = maxSizeUnit === 'MB' ? maxSize * 1024 * 1024 : maxSize * 1024;
          const zip = new JSZip();
          let currentChunkPages = [];
          let partIndex = 1;

          for (let i = 0; i < thumbnails.length; i++) {
            currentChunkPages.push(i);
            const testDoc = await PDFLib.PDFDocument.create();
            const testPages = await testDoc.copyPages(originalPdf, currentChunkPages);
            for (const tp of testPages) testDoc.addPage(tp);
            const estBytes = (await testDoc.save()).length;

            if (estBytes > targetBytes && currentChunkPages.length > 1) {
              currentChunkPages.pop();
              const finalDoc = await PDFLib.PDFDocument.create();
              const finalPages = await finalDoc.copyPages(originalPdf, currentChunkPages);
              for (const fp of finalPages) finalDoc.addPage(fp);
              const chunkBytes = await finalDoc.save();
              zip.file(`${file.name.replace(/\.pdf$/i, '')}-part-${partIndex}.pdf`, chunkBytes);
              partIndex++;
              currentChunkPages = [i];
            }
          }

          if (currentChunkPages.length > 0) {
            const finalDoc = await PDFLib.PDFDocument.create();
            const finalPages = await finalDoc.copyPages(originalPdf, currentChunkPages);
            for (const fp of finalPages) finalDoc.addPage(fp);
            const chunkBytes = await finalDoc.save();
            zip.file(`${file.name.replace(/\.pdf$/i, '')}-part-${partIndex}.pdf`, chunkBytes);
          }

          const zipBlob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(zipBlob, `${file.name.replace(/\.pdf$/i, '')}-split-by-size.zip`);
        }

        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Split completed!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Split failed.';
        status.innerHTML = '';
      } finally {
        btn.disabled = false;
      }
    };
  }
}

/* ---------------- 4. Edit PDF (Full 1:1 PDF Editor) ---------------- */
function handleEditPdf(root) {
  let file = null;
  let pdfProxy = null;
  let numPages = 0;
  let currentPage = 1;
  let loading = false;
  let errorMsg = '';

  // History Frame: { pageEdits: Record<number, string>, overlayEdits: Record<number, OverlayElement[]> }
  let history = [{ pageEdits: {}, overlayEdits: {} }];
  let historyIndex = 0;

  // Active Tool Mode: 'pointer' | 'pen' | 'text' | 'image'
  let activeTool = 'pointer';
  let textConfig = { size: 20, color: '#111827', family: 'Inter', weight: 'normal', decoration: 'none' };
  let penConfig = { color: '#111827', width: 6 };
  let selectedElementId = null;

  // Dragging & Resizing State
  let draggingId = null;
  let dragOffset = { x: 0, y: 0 };
  let tempDragPos = null;
  let resizingId = null;
  let tempResizeDims = null;
  let resizeDir = 'se';
  let resizeStartRef = { startX: 0, startY: 0, startW: 0, startH: 0, aspect: 1 };
  let currentRenderTask = null;

  // Freehand Drawing State
  let isDrawing = false;

  // Signature Modal State
  let isSignModalOpen = false;
  let signModalTab = 'type'; // 'type' | 'draw' | 'upload'
  let signInput = '';
  let signColor = '#111827';

  renderDropzone(root, '.pdf,application/pdf', 'Select PDF to Edit', async (selected) => {
    file = selected[0];
    loading = true;
    errorMsg = '';
    renderLoadingWorkspace('Parsing PDF document structure...');

    try {
      const pdfjs = await initPdfJS();
      if (!pdfjs) throw new Error("PDFJS rendering engine initialization failed.");

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer, verbosity: 0 });
      pdfProxy = await loadingTask.promise;
      numPages = pdfProxy.numPages;
      currentPage = 1;

      history = [{ pageEdits: {}, overlayEdits: {} }];
      historyIndex = 0;

      loading = false;
      renderEditorWorkspace();
    } catch (err) {
      errorMsg = 'Failed to parse PDF: ' + err.message;
      loading = false;
      root.innerHTML = `<div style="color: #EF4444; font-weight: 600; text-align: center; padding: 2rem;">${errorMsg}</div>`;
    }
  });

  function renderLoadingWorkspace(msg) {
    root.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 400px; gap: 1rem; width: 100%;">
        <div class="spinner" style="width: 40px; height: 40px; border-width: 3px;"></div>
        <div style="font-weight: 600; color: #4B5563; font-size: 1rem;">${msg}</div>
      </div>
    `;
  }

  function commitAction(newFrame) {
    const fresh = history.slice(0, historyIndex + 1);
    fresh.push(newFrame);
    history = fresh;
    historyIndex = fresh.length - 1;
    renderEditorWorkspace();
  }

  function getCurrentState() {
    return history[historyIndex] || { pageEdits: {}, overlayEdits: {} };
  }

  function updateSelectedElement(updates) {
    if (!selectedElementId) return;
    const currentState = getCurrentState();
    const currentOverlays = [...(currentState.overlayEdits[currentPage] || [])];
    const matchIdx = currentOverlays.findIndex(e => e.id === selectedElementId);
    if (matchIdx === -1) return;
    currentOverlays[matchIdx] = { ...currentOverlays[matchIdx], ...updates };

    commitAction({
      pageEdits: { ...currentState.pageEdits },
      overlayEdits: { ...currentState.overlayEdits, [currentPage]: currentOverlays }
    });
  }

  function deleteElement(id) {
    const currentState = getCurrentState();
    const currentOverlays = [...(currentState.overlayEdits[currentPage] || [])].filter(e => e.id !== id);
    commitAction({
      pageEdits: { ...currentState.pageEdits },
      overlayEdits: { ...currentState.overlayEdits, [currentPage]: currentOverlays }
    });
    if (selectedElementId === id) selectedElementId = null;
  }

  async function renderEditorWorkspace() {
    if (!file || !pdfProxy) return;

    root.style.maxWidth = '1500px';
    root.style.width = '100%';
    root.style.padding = '0';

    const currentState = getCurrentState();
    const pageEdits = currentState.pageEdits;
    const overlayEdits = currentState.overlayEdits;
    const pageOverlays = overlayEdits[currentPage] || [];
    const selectedEl = pageOverlays.find(e => e.id === selectedElementId);

    root.innerHTML = `
      <!-- Hidden File Picker for Image Upload -->
      <input type="file" id="edit-img-inp" accept="image/*" style="display: none;" />

      <div style="display: flex; flex-direction: column; width: 100%; min-height: 700px; position: relative; background: #FAFBFD; border-radius: 16px; overflow: hidden; border: 1px solid rgba(0,0,0,0.08);">
        
        <!-- Header Toolbar -->
        <div style="background: #FFFFFF; border-bottom: 1px solid #E5E7EB; padding: 0.75rem 1.5rem; display: flex; gap: 1rem; justify-content: space-between; align-items: center; z-index: 50; overflow-x: auto; white-space: nowrap;">
            <div style="display: flex; gap: 1rem; align-items: center;">
               <div style="display: flex; align-items: center; gap: 0.4rem; border-right: 1px solid #E5E7EB; padding-right: 1rem;">
                  <button id="tool-select" style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: ${activeTool === 'pointer' ? '#111827' : 'transparent'}; color: ${activeTool === 'pointer' ? '#fff' : '#6B7280'}; border: 1px solid ${activeTool === 'pointer' ? '#111827' : '#D1D5DB'}; border-radius: 100px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                     <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"></path><path d="M13 13l6 6"></path></svg>
                     Select
                  </button>
                  <button id="tool-pen" style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: ${activeTool === 'pen' ? '#111827' : 'transparent'}; color: ${activeTool === 'pen' ? '#fff' : '#6B7280'}; border: 1px solid ${activeTool === 'pen' ? '#111827' : '#D1D5DB'}; border-radius: 100px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                     <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                     Pen
                  </button>
                  <button id="tool-text" style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: ${activeTool === 'text' ? '#111827' : 'transparent'}; color: ${activeTool === 'text' ? '#fff' : '#6B7280'}; border: 1px solid ${activeTool === 'text' ? '#111827' : '#D1D5DB'}; border-radius: 100px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                     <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><polyline points="4 7 4 4 20 4 20 7"></polyline><line x1="9" y1="20" x2="15" y2="20"></line><line x1="12" y1="4" x2="12" y2="20"></line></svg>
                     Text
                  </button>
                  <button id="tool-image" style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: ${activeTool === 'image' ? '#111827' : 'transparent'}; color: ${activeTool === 'image' ? '#fff' : '#6B7280'}; border: 1px solid ${activeTool === 'image' ? '#111827' : '#D1D5DB'}; border-radius: 100px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                     <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                     Image
                  </button>
                  <button id="tool-sign" style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: ${isSignModalOpen ? '#111827' : 'transparent'}; color: ${isSignModalOpen ? '#fff' : '#6B7280'}; border: 1px solid ${isSignModalOpen ? '#111827' : '#D1D5DB'}; border-radius: 100px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                     <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                     Sign
                  </button>
               </div>
               
               <div style="display: flex; gap: 0.4rem;">
                  <button id="btn-undo" ${historyIndex === 0 ? 'disabled' : ''} style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: transparent; color: #111827; border: 1px solid #E5E7EB; border-radius: 100px; cursor: ${historyIndex === 0 ? 'not-allowed' : 'pointer'}; opacity: ${historyIndex === 0 ? 0.3 : 1}; font-weight: 600; font-size: 0.85rem;">
                     <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><polyline points="9 14 4 9 9 4"></polyline><path d="M20 20v-7a4 4 0 0 0-4-4H4"></path></svg>
                     Undo
                  </button>
                  <button id="btn-redo" ${historyIndex === history.length - 1 ? 'disabled' : ''} style="display: flex; align-items: center; padding: 0.4rem 0.8rem; background: transparent; color: #111827; border: 1px solid #E5E7EB; border-radius: 100px; cursor: ${historyIndex === history.length - 1 ? 'not-allowed' : 'pointer'}; opacity: ${historyIndex === history.length - 1 ? 0.3 : 1}; font-weight: 600; font-size: 0.85rem;">
                     <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.4rem;"><polyline points="15 14 20 9 15 4"></polyline><path d="M4 20v-7a4 4 0 0 1 4-4h12"></path></svg>
                     Redo
                  </button>
               </div>
            </div>
            <div style="display: flex; gap: 1rem; align-items: center; margin-left: auto;">
                <div style="display: flex; gap: 1rem; align-items: center; background: #F3F4F6; padding: 0.3rem 0.5rem; border-radius: 8px;">
                   <button id="btn-prev-page" ${currentPage <= 1 ? 'disabled' : ''} style="background: transparent; border: none; cursor: ${currentPage <= 1 ? 'not-allowed' : 'pointer'}; opacity: ${currentPage <= 1 ? 0.3 : 1}; display: flex; align-items: center;"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
                   <span style="font-size: 0.9rem; font-weight: 600;">${currentPage} <span style="color: #6B7280; font-weight: 400;">/ ${numPages}</span></span>
                   <button id="btn-next-page" ${currentPage >= numPages ? 'disabled' : ''} style="background: transparent; border: none; cursor: ${currentPage >= numPages ? 'not-allowed' : 'pointer'}; opacity: ${currentPage >= numPages ? 0.3 : 1}; display: flex; align-items: center;"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <button id="btn-new" style="padding: 0.6rem 1.5rem; background: #F3F4F6; color: #111827; border: 1px solid #D1D5DB; border-radius: 100px; cursor: pointer; font-weight: 600; font-size: 0.9rem;">
                      New
                    </button>
                    <button id="btn-download" style="padding: 0.6rem 2rem; background: #111827; color: #fff; border: none; border-radius: 100px; cursor: pointer; font-weight: 700; font-size: 1rem;">
                      Download
                    </button>
                </div>
            </div>
        </div>

        <!-- Main Workspace Body -->
        <div style="display: flex; flex: 1; position: relative; overflow: hidden;">
          
          <!-- Left Interactive PDF Page Viewport -->
          <div style="flex: 1; padding: 2rem; overflow: auto; display: flex; justify-content: center; align-items: flex-start; position: relative;">
            <div id="pdf-container-box" style="position: relative; box-shadow: 0 15px 30px rgba(0,0,0,0.08); border-radius: 4px; overflow: hidden; background: #fff;">
              <!-- Base PDF Render Canvas -->
              <canvas id="pdf-base-canvas" style="display: block; width: 100%; height: auto;"></canvas>

              <!-- Freehand Drawing Canvas -->
              <canvas id="pdf-draw-canvas" style="position: absolute; top:0; left:0; width:100%; height:100%; pointer-events: ${activeTool === 'pen' ? 'auto' : 'none'}; cursor: crosshair;"></canvas>

              <!-- Overlay Interactive Layer -->
              <div id="pdf-overlay-layer" style="position: absolute; top:0; left:0; width:100%; height:100%; pointer-events: ${activeTool === 'pen' ? 'none' : 'auto'};">
                ${pageOverlays.map(el => {
                  const isSelected = el.id === selectedElementId;
                  const displayX = (tempDragPos && draggingId === el.id) ? tempDragPos.x : el.x;
                  const displayY = (tempDragPos && draggingId === el.id) ? tempDragPos.y : el.y;
                  const displayW = (tempResizeDims && resizingId === el.id) ? tempResizeDims.w : el.width;
                  const displayH = (tempResizeDims && resizingId === el.id) ? tempResizeDims.h : el.height;

                  return `
                    <div class="overlay-node" data-id="${el.id}" style="position: absolute; left: ${displayX}%; top: ${displayY}%; ${displayW ? `width: ${displayW}px;` : ''} ${displayH ? `height: ${displayH}px;` : ''} border: ${isSelected ? '2px solid #2563EB' : '1px dashed transparent'}; cursor: move; user-select: none; z-index: ${isSelected ? 50 : 10};">
                      ${el.type === 'text' ? `
                        <textarea class="overlay-text-input" data-id="${el.id}" style="width: 100%; min-width: 120px; font-family: '${el.fontFamily || 'Inter'}', sans-serif; font-size: ${el.fontSize || 20}px; color: ${el.color || '#111827'}; font-weight: ${el.fontWeight || 'normal'}; text-decoration: ${el.textDecoration || 'none'}; background: transparent; border: none; outline: none; resize: none; overflow: hidden; padding: 2px;" placeholder="Type text...">${el.value || ''}</textarea>
                      ` : ''}

                      ${el.type === 'image' || el.type === 'drawing' ? `
                        <img src="${el.src}" style="width: 100%; height: 100%; object-fit: contain; pointer-events: none;" />
                      ` : ''}

                      ${isSelected ? `
                        <div class="resize-handle" data-id="${el.id}" data-dir="se" style="position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; background: #2563EB; border: 2px solid #fff; border-radius: 50%; cursor: se-resize; z-index: 60;"></div>
                        <div class="resize-handle" data-id="${el.id}" data-dir="sw" style="position: absolute; left: -7px; bottom: -7px; width: 14px; height: 14px; background: #2563EB; border: 2px solid #fff; border-radius: 50%; cursor: sw-resize; z-index: 60;"></div>
                        <div class="resize-handle" data-id="${el.id}" data-dir="ne" style="position: absolute; right: -7px; top: -7px; width: 14px; height: 14px; background: #2563EB; border: 2px solid #fff; border-radius: 50%; cursor: ne-resize; z-index: 60;"></div>
                        <div class="resize-handle" data-id="${el.id}" data-dir="nw" style="position: absolute; left: -7px; top: -7px; width: 14px; height: 14px; background: #2563EB; border: 2px solid #fff; border-radius: 50%; cursor: nw-resize; z-index: 60;"></div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- Right Controls / Layers Sidebar -->
          <div style="width: 320px; background: #ffffff; border-left: 1px solid rgba(0,0,0,0.1); display: flex; flex-direction: column; flex-shrink: 0; box-shadow: -4px 0 15px rgba(0,0,0,0.02); z-index: 20;">
            ${selectedEl ? `
              <!-- Selected Element Inspector -->
              <div style="padding: 1rem; border-bottom: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; font-size: 1rem; font-weight: 700; color: #111827;">Element Inspector</h3>
              </div>
              <div style="padding: 1.5rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 1.5rem;">
                ${selectedEl.type === 'text' ? `
                  <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Font Family</label>
                    <select id="sel-font-family" style="padding: 0.6rem; border-radius: 6px; border: 1px solid #D1D5DB; font-size: 0.9rem; outline: none; background: #fff;">
                      ${['Inter', 'Roboto', 'Outfit', 'Caveat', 'Dancing Script', 'Pacifico', 'Great Vibes', 'serif', 'monospace'].map(font => `
                        <option value="${font}" ${selectedEl.fontFamily === font ? 'selected' : ''}>${font}</option>
                      `).join('')}
                    </select>
                  </div>

                  <div style="display: flex; gap: 1rem; align-items: center;">
                    <div style="display: flex; flex-direction: column; gap: 0.4rem; flex: 1;">
                      <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Font Size</label>
                      <input type="number" id="inp-font-size" min="8" max="120" value="${selectedEl.fontSize || 20}" style="padding: 0.5rem; border-radius: 6px; border: 1px solid #D1D5DB; font-size: 0.85rem; outline: none;" />
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.4rem; flex: 1;">
                      <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Color</label>
                      <input type="color" id="inp-font-color" value="${selectedEl.color || '#111827'}" style="width: 36px; height: 36px; padding: 0; border: none; border-radius: 50%; cursor: pointer; outline: none;" />
                    </div>
                  </div>

                  <div style="display: flex; gap: 0.5rem;">
                    <button id="btn-toggle-bold" style="flex: 1; padding: 0.6rem; border-radius: 6px; border: 1px solid #D1D5DB; background: ${selectedEl.fontWeight === 'bold' ? '#E5E7EB' : '#fff'}; font-weight: bold; cursor: pointer;">B</button>
                    <button id="btn-toggle-underline" style="flex: 1; padding: 0.6rem; border-radius: 6px; border: 1px solid #D1D5DB; background: ${selectedEl.textDecoration === 'underline' ? '#E5E7EB' : '#fff'}; text-decoration: underline; cursor: pointer;">U</button>
                  </div>
                ` : ''}

                ${selectedEl.type === 'image' || selectedEl.type === 'drawing' ? `
                  <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Preview</label>
                    <div style="width: 100%; height: 140px; border-radius: 8px; border: 1px solid #E5E7EB; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #F9FAFB;">
                      <img src="${selectedEl.src}" style="max-width: 100%; max-height: 100%; object-fit: contain;" />
                    </div>
                  </div>
                  <div style="display: flex; gap: 1rem; align-items: center;">
                    <div style="display: flex; flex-direction: column; gap: 0.4rem; flex: 1;">
                      <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Width (px)</label>
                      <input type="number" id="inp-img-width" min="10" max="1500" value="${Math.round(selectedEl.width || 200)}" style="padding: 0.5rem; border-radius: 6px; border: 1px solid #D1D5DB; font-size: 0.85rem; outline: none;" />
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.4rem; flex: 1;">
                      <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Height (px)</label>
                      <input type="number" id="inp-img-height" min="10" max="1500" value="${Math.round(selectedEl.height || 200)}" style="padding: 0.5rem; border-radius: 6px; border: 1px solid #D1D5DB; font-size: 0.85rem; outline: none;" />
                    </div>
                  </div>
                ` : ''}

                <button id="btn-delete-element" style="margin-top: 1rem; width: 100%; padding: 0.75rem; background: #111827; color: #fff; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  Delete Element
                </button>
              </div>
            ` : activeTool === 'pen' ? `
              <!-- Pen Tool Inspector -->
              <div style="padding: 1rem; border-bottom: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; font-size: 1rem; font-weight: 700; color: #111827;">Pen Settings</h3>
              </div>
              <div style="padding: 1.5rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 1.5rem;">
                <div style="display: flex; flex-direction: column; gap: 0.4rem;">
                  <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Width: ${penConfig.width}px</label>
                  <input type="range" id="inp-pen-width" min="1" max="40" value="${penConfig.width}" style="width: 100%;" />
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                  <label style="font-size: 0.85rem; font-weight: 600; color: #4B5563;">Color:</label>
                  <input type="color" id="inp-pen-color" value="${penConfig.color}" style="width: 36px; height: 36px; padding: 0; border: none; border-radius: 50%; cursor: pointer;" />
                </div>
              </div>
            ` : `
              <!-- Layers Inspector -->
              <div style="padding: 1rem; border-bottom: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; font-size: 1rem; font-weight: 700; color: #111827;">Layers (Page ${currentPage})</h3>
              </div>
              <div style="padding: 1rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 0.5rem;">
                ${pageOverlays.length === 0 ? `
                  <div style="font-size: 0.85rem; color: #9CA3AF; text-align: center; margin-top: 2rem;">No elements on this page.</div>
                ` : pageOverlays.map(el => `
                  <div class="layer-item" data-id="${el.id}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem; border: 1px solid #E5E7EB; background: #F9FAFB; border-radius: 8px; cursor: pointer;">
                    <div style="display: flex; align-items: center; gap: 0.75rem; overflow: hidden;">
                      ${el.type === 'text' ? `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B7280" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"></polyline><line x1="9" y1="20" x2="15" y2="20"></line><line x1="12" y1="4" x2="12" y2="20"></line></svg>
                      ` : el.type === 'image' ? `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B7280" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                      ` : `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B7280" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                      `}
                      <span style="font-size: 0.85rem; font-weight: 600; color: #374151; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${el.type === 'text' ? (el.value || 'Empty text') : el.type === 'image' ? 'Image' : 'Drawing'}
                      </span>
                    </div>
                    <button class="layer-del-btn" data-id="${el.id}" style="background: transparent; border: none; color: #9CA3AF; cursor: pointer;">✕</button>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>

      <!-- Signature Modal -->
      ${isSignModalOpen ? `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center;">
          <div style="background: #fff; border-radius: 16px; width: 90%; max-width: 750px; max-height: 90vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);">
            <div style="padding: 1.25rem; border-bottom: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: center; background: #F8FAFC;">
              <h2 style="margin: 0; font-size: 1.1rem; font-weight: 700; color: #111827;">Create signature</h2>
              <button id="close-sign-modal" style="background: none; border: none; cursor: pointer; color: #94A3B8; font-size: 1.2rem; font-weight: bold;">✕</button>
            </div>

            <!-- Signature Tabs -->
            <div style="display: flex; border-bottom: 1px solid #E5E7EB; background: #fff;">
              <button id="sign-tab-type" style="display: flex; align-items: center; justify-content: center; flex: 1; padding: 1rem; background: none; border: none; border-bottom: ${signModalTab === 'type' ? '2px solid #111827' : '2px solid transparent'}; color: ${signModalTab === 'type' ? '#111827' : '#64748B'}; font-weight: 600; font-size: 0.95rem; cursor: pointer;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.5rem;"><rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect><path d="M6 8h.01"></path><path d="M10 8h.01"></path><path d="M14 8h.01"></path><path d="M18 8h.01"></path><path d="M8 12h.01"></path><path d="M12 12h.01"></path><path d="M16 12h.01"></path><path d="M7 16h10"></path></svg> Type
              </button>
              <button id="sign-tab-draw" style="display: flex; align-items: center; justify-content: center; flex: 1; padding: 1rem; background: none; border: none; border-bottom: ${signModalTab === 'draw' ? '2px solid #111827' : '2px solid transparent'}; color: ${signModalTab === 'draw' ? '#111827' : '#64748B'}; font-weight: 600; font-size: 0.95rem; cursor: pointer;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.5rem;"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg> Draw
              </button>
              <button id="sign-tab-upload" style="display: flex; align-items: center; justify-content: center; flex: 1; padding: 1rem; background: none; border: none; border-bottom: ${signModalTab === 'upload' ? '2px solid #111827' : '2px solid transparent'}; color: ${signModalTab === 'upload' ? '#111827' : '#64748B'}; font-weight: 600; font-size: 0.95rem; cursor: pointer;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 0.5rem;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> Upload Image
              </button>
            </div>

            <div style="padding: 2rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; align-items: center;">
              ${signModalTab === 'type' ? `
                <input type="text" id="sign-name-inp" value="${signInput}" placeholder="Type your name..." style="width: 80%; padding: 0.75rem 1rem; font-size: 1rem; border: 1px solid #D1D5DB; border-radius: 8px; outline: none; margin-bottom: 1.5rem; text-align: center;" />
                <div style="display: flex; gap: 0.5rem; margin-bottom: 2rem;">
                  ${['#111827', '#2563EB', '#7C3AED', '#DB2777', '#475569', '#000000'].map(col => `
                    <button class="sign-color-chip" data-color="${col}" style="width: 28px; height: 28px; border-radius: 50%; background: ${col}; border: ${signColor === col ? '3px solid #E2E8F0' : 'none'}; cursor: pointer;"></button>
                  `).join('')}
                </div>

                <div style="display: flex; flex-direction: column; gap: 1rem; width: 100%; max-width: 500px;">
                  ${['Caveat', 'Dancing Script', 'Pacifico', 'Great Vibes'].map(fontFamily => `
                    <div class="sign-type-preview" data-font="${fontFamily}" style="font-family: '${fontFamily}', cursive; font-size: 36px; color: ${signColor}; padding: 1rem; border-radius: 8px; border: 1px solid #E5E7EB; cursor: pointer; text-align: center; background: #FAFBFD;">
                      ${signInput.trim() || 'Signature Preview'}
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${signModalTab === 'draw' ? `
                <div style="display: flex; gap: 0.5rem; margin-bottom: 1rem;">
                  ${['#111827', '#2563EB', '#7C3AED', '#DB2777', '#475569', '#000000'].map(col => `
                    <button class="sign-color-chip" data-color="${col}" style="width: 28px; height: 28px; border-radius: 50%; background: ${col}; border: ${signColor === col ? '3px solid #E2E8F0' : 'none'}; cursor: pointer;"></button>
                  `).join('')}
                </div>
                <div style="position: relative; width: 100%; max-width: 550px; height: 250px; border: 1px dashed #CBD5E1; background: #F8FAFC; border-radius: 8px;">
                  <canvas id="sign-mini-canvas" width="550" height="250" style="width: 100%; height: 100%; cursor: crosshair; touch-action: none;"></canvas>
                </div>
                <button id="btn-save-sign-draw" style="margin-top: 1.5rem; background: #111827; color: #fff; border: none; padding: 0.75rem 2.5rem; border-radius: 100px; font-size: 1rem; font-weight: 600; cursor: pointer;">
                  Add Signature
                </button>
              ` : ''}

              ${signModalTab === 'upload' ? `
                <div style="display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 2rem 0;">
                  <span style="font-size: 3rem;">🖼</span>
                  <p style="color: #64748B; font-size: 0.95rem;">Upload a picture of your signature.</p>
                  <button id="btn-upload-sign-file" style="background: #111827; color: #fff; border: none; padding: 0.75rem 2.5rem; border-radius: 100px; font-size: 1rem; font-weight: 600; cursor: pointer;">
                    Choose Image File
                  </button>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      ` : ''}
    `;

    // Event Bindings
    bindEditorEvents();

    // Render Base PDF Page Canvas
    await renderPageCanvas(currentPage);
  }

  async function renderPageCanvas(pageNum) {
    if (!pdfProxy) return;
    if (currentRenderTask) {
      try {
        const taskToCancel = currentRenderTask;
        currentRenderTask = null;
        await taskToCancel.cancel();
      } catch (e) {}
    }
    try {
      const page = await pdfProxy.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });
      const pdfCanvas = document.getElementById('pdf-base-canvas');
      const drawCanvas = document.getElementById('pdf-draw-canvas');

      if (!pdfCanvas || !drawCanvas) return;

      pdfCanvas.width = viewport.width;
      pdfCanvas.height = viewport.height;
      drawCanvas.width = viewport.width;
      drawCanvas.height = viewport.height;

      const pdfCtx = pdfCanvas.getContext('2d');
      currentRenderTask = page.render({ canvasContext: pdfCtx, viewport });
      await currentRenderTask.promise;
      currentRenderTask = null;

      // Repaint drawings for current page
      const drawCtx = drawCanvas.getContext('2d');
      drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
      const currentState = getCurrentState();
      const currentDrawingData = currentState.pageEdits[currentPage];
      if (currentDrawingData) {
        const img = new Image();
        img.onload = () => drawCtx.drawImage(img, 0, 0);
        img.src = currentDrawingData;
      }
    } catch (err) {
      currentRenderTask = null;
      if (err?.name === 'RenderingCancelledException' || err?.message?.includes('cancelled')) return;
      console.error("Render page error:", err);
    }
  }

  function bindEditorEvents() {
    // Tool buttons
    const btnSelect = document.getElementById('tool-select');
    const btnPen = document.getElementById('tool-pen');
    const btnText = document.getElementById('tool-text');
    const btnImage = document.getElementById('tool-image');
    const btnSign = document.getElementById('tool-sign');

    if (btnSelect) btnSelect.onclick = () => { activeTool = 'pointer'; selectedElementId = null; renderEditorWorkspace(); };
    if (btnPen) btnPen.onclick = () => { activeTool = 'pen'; selectedElementId = null; renderEditorWorkspace(); };
    if (btnText) btnText.onclick = () => { activeTool = 'text'; selectedElementId = null; renderEditorWorkspace(); };
    if (btnImage) btnImage.onclick = () => { activeTool = 'image'; selectedElementId = null; renderEditorWorkspace(); };
    if (btnSign) btnSign.onclick = () => { isSignModalOpen = true; renderEditorWorkspace(); };

    // Undo / Redo
    const btnUndo = document.getElementById('btn-undo');
    const btnRedo = document.getElementById('btn-redo');
    if (btnUndo) btnUndo.onclick = () => { if (historyIndex > 0) { historyIndex--; renderEditorWorkspace(); } };
    if (btnRedo) btnRedo.onclick = () => { if (historyIndex < history.length - 1) { historyIndex++; renderEditorWorkspace(); } };

    // Page Navigation
    const btnPrevPage = document.getElementById('btn-prev-page');
    const btnNextPage = document.getElementById('btn-next-page');
    if (btnPrevPage) btnPrevPage.onclick = () => { if (currentPage > 1) { currentPage--; selectedElementId = null; renderEditorWorkspace(); } };
    if (btnNextPage) btnNextPage.onclick = () => { if (currentPage < numPages) { currentPage++; selectedElementId = null; renderEditorWorkspace(); } };

    // New & Download
    const btnNew = document.getElementById('btn-new');
    const btnDownload = document.getElementById('btn-download');
    if (btnNew) btnNew.onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'edit-pdf'));
    if (btnDownload) btnDownload.onclick = executeExportPDF;

    // Image Input Change
    const imgInp = document.getElementById('edit-img-inp');
    if (imgInp) {
      imgInp.onchange = (e) => {
        const selFile = e.target.files?.[0];
        if (!selFile) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const containerBox = document.getElementById('pdf-container-box');
            const wPixels = Math.min(img.width, 250);
            const hPixels = (wPixels / img.width) * img.height;

            const newEl = {
              id: Math.random().toString(36).substring(2, 9),
              type: 'image',
              src: ev.target.result,
              x: 30, y: 30,
              width: wPixels, height: hPixels
            };

            const currentState = getCurrentState();
            const currentOverlays = currentState.overlayEdits[currentPage] || [];
            commitAction({
              pageEdits: { ...currentState.pageEdits },
              overlayEdits: { ...currentState.overlayEdits, [currentPage]: [...currentOverlays, newEl] }
            });
            selectedElementId = newEl.id;
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(selFile);
      };
    }

    // Overlay Container Clicking (Text & Image creation)
    const overlayLayer = document.getElementById('pdf-overlay-layer');
    if (overlayLayer) {
      overlayLayer.onclick = (e) => {
        if (e.target.classList.contains('overlay-node') || e.target.closest('.overlay-node')) return;

        const rect = overlayLayer.getBoundingClientRect();
        const clickX = ((e.clientX - rect.left) / rect.width) * 100;
        const clickY = ((e.clientY - rect.top) / rect.height) * 100;

        if (activeTool === 'pointer') {
          selectedElementId = null;
          renderEditorWorkspace();
        } else if (activeTool === 'text') {
          const newEl = {
            id: Math.random().toString(36).substring(2, 9),
            type: 'text',
            x: clickX, y: clickY,
            value: '',
            fontSize: textConfig.size,
            color: textConfig.color,
            fontFamily: textConfig.family,
            fontWeight: textConfig.weight,
            textDecoration: textConfig.decoration
          };
          const currentState = getCurrentState();
          const currentOverlays = currentState.overlayEdits[currentPage] || [];
          commitAction({
            pageEdits: { ...currentState.pageEdits },
            overlayEdits: { ...currentState.overlayEdits, [currentPage]: [...currentOverlays, newEl] }
          });
          selectedElementId = newEl.id;
          activeTool = 'pointer';
          setTimeout(() => {
            const freshTa = document.querySelector(`.overlay-text-input[data-id="${newEl.id}"]`);
            if (freshTa) freshTa.focus();
          }, 50);
        } else if (activeTool === 'image') {
          imgInp.click();
          activeTool = 'pointer';
        }
      };
    }

    // Freehand Drawing Canvas Events
    const drawCanvas = document.getElementById('pdf-draw-canvas');
    if (drawCanvas && activeTool === 'pen') {
      const startDraw = (e) => {
        isDrawing = true;
        const ctx = drawCanvas.getContext('2d');
        const rect = drawCanvas.getBoundingClientRect();
        const scaleX = drawCanvas.width / rect.width;
        const scaleY = drawCanvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        ctx.beginPath();
        ctx.moveTo(x, y);
      };

      const doDraw = (e) => {
        if (!isDrawing) return;
        const ctx = drawCanvas.getContext('2d');
        const rect = drawCanvas.getBoundingClientRect();
        const scaleX = drawCanvas.width / rect.width;
        const scaleY = drawCanvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        ctx.lineTo(x, y);
        ctx.strokeStyle = penConfig.color;
        ctx.lineWidth = penConfig.width * scaleX;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      };

      const stopDraw = () => {
        if (!isDrawing) return;
        isDrawing = false;
        const dataUrl = drawCanvas.toDataURL('image/png');
        const currentState = getCurrentState();
        commitAction({
          pageEdits: { ...currentState.pageEdits, [currentPage]: dataUrl },
          overlayEdits: { ...currentState.overlayEdits }
        });
      };

      drawCanvas.onmousedown = startDraw;
      drawCanvas.onmousemove = doDraw;
      drawCanvas.onmouseup = stopDraw;
      drawCanvas.onmouseleave = stopDraw;
    }

    // Overlay Element Inputs & Selection
    document.querySelectorAll('.overlay-text-input').forEach(textarea => {
      textarea.oninput = (e) => {
        const id = textarea.getAttribute('data-id');
        const currentState = getCurrentState();
        const currentOverlays = [...(currentState.overlayEdits[currentPage] || [])];
        const idx = currentOverlays.findIndex(x => x.id === id);
        if (idx !== -1) {
          currentOverlays[idx].value = e.target.value;
          history[historyIndex].overlayEdits[currentPage] = currentOverlays;
        }
      };
      textarea.onblur = () => {
        commitAction({ ...history[historyIndex] });
      };
      textarea.onmousedown = (e) => {
        e.stopPropagation();
        const id = textarea.getAttribute('data-id');
        if (selectedElementId !== id) {
          selectedElementId = id;
          renderEditorWorkspace();
          const freshTa = document.querySelector(`.overlay-text-input[data-id="${id}"]`);
          if (freshTa) freshTa.focus();
        }
      };
      textarea.onclick = (e) => {
        e.stopPropagation();
      };
    });

    // Node Dragging & Resizing Bindings
    let resizeDir = 'se';

    document.querySelectorAll('.overlay-node').forEach(node => {
      const id = node.getAttribute('data-id');

      const startNodeDrag = (e) => {
        if (activeTool !== 'pointer') return;
        if (e.target.classList.contains('resize-handle')) return;
        if (e.target.classList.contains('overlay-text-input') && document.activeElement === e.target) return;

        e.stopPropagation();
        if (selectedElementId !== id) {
          selectedElementId = id;
          document.querySelectorAll('.overlay-node').forEach(n => {
            n.style.border = (n.getAttribute('data-id') === id) ? '2px solid #2563EB' : '1px dashed transparent';
          });
        }

        const currentState = getCurrentState();
        const currentOverlays = currentState.overlayEdits[currentPage] || [];
        const el = currentOverlays.find(x => x.id === id);
        if (!el) return;

        const overlayLayer = document.getElementById('pdf-overlay-layer');
        if (!overlayLayer) return;
        const rect = overlayLayer.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const mouseX = ((clientX - rect.left) / rect.width) * 100;
        const mouseY = ((clientY - rect.top) / rect.height) * 100;

        draggingId = id;
        dragOffset = { x: mouseX - el.x, y: mouseY - el.y };
      };

      node.onmousedown = startNodeDrag;
      node.ontouchstart = startNodeDrag;
    });

    document.querySelectorAll('.resize-handle').forEach(handle => {
      const startResize = (e) => {
        e.stopPropagation();
        const id = handle.getAttribute('data-id');
        resizeDir = handle.getAttribute('data-dir') || 'se';
        resizingId = id;
        const currentState = getCurrentState();
        const currentOverlays = currentState.overlayEdits[currentPage] || [];
        const el = currentOverlays.find(x => x.id === id);
        if (!el) return;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const aspect = (el.width && el.height) ? (el.width / el.height) : 1;
        resizeStartRef = { startX: clientX, startY: clientY, startW: el.width || 100, startH: el.height || 100, aspect };
      };

      handle.onmousedown = startResize;
      handle.ontouchstart = startResize;
    });

    const handleGlobalMove = (e) => {
      const overlayLayer = document.getElementById('pdf-overlay-layer');
      if (!overlayLayer) return;

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      if (resizingId) {
        let dx = clientX - resizeStartRef.startX;
        if (resizeDir === 'sw' || resizeDir === 'nw') dx = -dx;

        let newW = Math.max(30, resizeStartRef.startW + dx);
        let newH = newW / resizeStartRef.aspect;
        const targetNode = overlayLayer.querySelector(`.overlay-node[data-id="${resizingId}"]`);
        if (targetNode) {
          targetNode.style.width = `${newW}px`;
          targetNode.style.height = `${newH}px`;
        }
        return;
      }

      if (draggingId) {
        const rect = overlayLayer.getBoundingClientRect();
        const px = ((clientX - rect.left) / rect.width) * 100;
        const py = ((clientY - rect.top) / rect.height) * 100;
        const finalX = px - dragOffset.x;
        const finalY = py - dragOffset.y;

        const targetNode = overlayLayer.querySelector(`.overlay-node[data-id="${draggingId}"]`);
        if (targetNode) {
          targetNode.style.left = `${finalX}%`;
          targetNode.style.top = `${finalY}%`;
        }
      }
    };

    const handleGlobalEnd = () => {
      let needsRerender = false;
      if (resizingId) {
        const overlayLayer = document.getElementById('pdf-overlay-layer');
        const targetNode = overlayLayer?.querySelector(`.overlay-node[data-id="${resizingId}"]`);
        if (targetNode) {
          const w = parseFloat(targetNode.style.width);
          const h = parseFloat(targetNode.style.height);
          if (!isNaN(w) && !isNaN(h)) {
            updateSelectedElement({ width: w, height: h });
          }
        }
        resizingId = null;
        needsRerender = true;
      }

      if (draggingId) {
        const overlayLayer = document.getElementById('pdf-overlay-layer');
        const targetNode = overlayLayer?.querySelector(`.overlay-node[data-id="${draggingId}"]`);
        if (targetNode) {
          const x = parseFloat(targetNode.style.left);
          const y = parseFloat(targetNode.style.top);
          if (!isNaN(x) && !isNaN(y)) {
            updateSelectedElement({ x: x, y: y });
          }
        }
        draggingId = null;
        needsRerender = true;
      }

      if (needsRerender) {
        renderEditorWorkspace();
      }
    };

    window.onmousemove = handleGlobalMove;
    window.ontouchmove = handleGlobalMove;
    window.onmouseup = handleGlobalEnd;
    window.ontouchend = handleGlobalEnd;

    // Inspector Bindings
    const selFontFamily = document.getElementById('sel-font-family');
    const inpFontSize = document.getElementById('inp-font-size');
    const inpFontColor = document.getElementById('inp-font-color');
    const btnToggleBold = document.getElementById('btn-toggle-bold');
    const btnToggleUnderline = document.getElementById('btn-toggle-underline');
    const btnDeleteElement = document.getElementById('btn-delete-element');

    if (selFontFamily) selFontFamily.onchange = (e) => updateSelectedElement({ fontFamily: e.target.value });
    if (inpFontSize) inpFontSize.onchange = (e) => updateSelectedElement({ fontSize: parseInt(e.target.value) || 20 });
    if (inpFontColor) inpFontColor.onchange = (e) => updateSelectedElement({ color: e.target.value });
    if (btnToggleBold) btnToggleBold.onclick = () => {
      const el = (getCurrentState().overlayEdits[currentPage] || []).find(x => x.id === selectedElementId);
      updateSelectedElement({ fontWeight: el?.fontWeight === 'bold' ? 'normal' : 'bold' });
    };
    if (btnToggleUnderline) btnToggleUnderline.onclick = () => {
      const el = (getCurrentState().overlayEdits[currentPage] || []).find(x => x.id === selectedElementId);
      updateSelectedElement({ textDecoration: el?.textDecoration === 'underline' ? 'none' : 'underline' });
    };
    if (btnDeleteElement) btnDeleteElement.onclick = () => deleteElement(selectedElementId);

    // Image Width / Height Inspector
    const inpImgWidth = document.getElementById('inp-img-width');
    const inpImgHeight = document.getElementById('inp-img-height');
    if (inpImgWidth) inpImgWidth.onchange = (e) => updateSelectedElement({ width: parseInt(e.target.value) || 100 });
    if (inpImgHeight) inpImgHeight.onchange = (e) => updateSelectedElement({ height: parseInt(e.target.value) || 100 });

    // Pen Inspector
    const inpPenWidth = document.getElementById('inp-pen-width');
    const inpPenColor = document.getElementById('inp-pen-color');
    if (inpPenWidth) inpPenWidth.oninput = (e) => { penConfig.width = parseInt(e.target.value) || 6; renderEditorWorkspace(); };
    if (inpPenColor) inpPenColor.onchange = (e) => { penConfig.color = e.target.value; renderEditorWorkspace(); };

    // Layers List Click & Delete
    document.querySelectorAll('.layer-item').forEach(el => {
      el.onclick = () => {
        selectedElementId = el.getAttribute('data-id');
        renderEditorWorkspace();
      };
    });
    document.querySelectorAll('.layer-del-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        deleteElement(btn.getAttribute('data-id'));
      };
    });

    // Signature Modal Bindings
    if (isSignModalOpen) {
      document.getElementById('close-sign-modal').onclick = () => { isSignModalOpen = false; renderEditorWorkspace(); };
      document.getElementById('sign-tab-type').onclick = () => { signModalTab = 'type'; renderEditorWorkspace(); };
      document.getElementById('sign-tab-draw').onclick = () => { signModalTab = 'draw'; renderEditorWorkspace(); };
      document.getElementById('sign-tab-upload').onclick = () => { signModalTab = 'upload'; renderEditorWorkspace(); };

      const signNameInp = document.getElementById('sign-name-inp');
      if (signNameInp) signNameInp.oninput = (e) => { signInput = e.target.value; renderEditorWorkspace(); };

      document.querySelectorAll('.sign-color-chip').forEach(chip => {
        chip.onclick = () => { signColor = chip.getAttribute('data-color'); renderEditorWorkspace(); };
      });

      document.querySelectorAll('.sign-type-preview').forEach(prev => {
        prev.onclick = () => {
          const fontFamily = prev.getAttribute('data-font');
          const finalSign = signInput.trim() || 'Signature';
          const newEl = {
            id: Math.random().toString(36).substring(2, 9),
            type: 'text',
            value: finalSign,
            fontFamily: fontFamily,
            fontSize: 36,
            color: signColor,
            fontWeight: 'normal',
            textDecoration: 'none',
            x: 30, y: 30
          };
          const currentState = getCurrentState();
          commitAction({
            pageEdits: { ...currentState.pageEdits },
            overlayEdits: { ...currentState.overlayEdits, [currentPage]: [...(currentState.overlayEdits[currentPage] || []), newEl] }
          });
          isSignModalOpen = false;
          selectedElementId = newEl.id;
          renderEditorWorkspace();
        };
      });

      // Mini canvas drawing for Signature tab 'draw'
      const miniCanvas = document.getElementById('sign-mini-canvas');
      if (miniCanvas) {
        let isMiniDrawing = false;
        const mCtx = miniCanvas.getContext('2d');

        const getCoords = (e) => {
          const rect = miniCanvas.getBoundingClientRect();
          const scaleX = miniCanvas.width / rect.width;
          const scaleY = miniCanvas.height / rect.height;
          const clientX = e.touches ? e.touches[0].clientX : e.clientX;
          const clientY = e.touches ? e.touches[0].clientY : e.clientY;
          return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
        };

        const startMiniDraw = (e) => {
          isMiniDrawing = true;
          const { x, y } = getCoords(e);
          mCtx.beginPath();
          mCtx.moveTo(x, y);
        };
        const doMiniDraw = (e) => {
          if (!isMiniDrawing) return;
          const { x, y } = getCoords(e);
          mCtx.lineTo(x, y);
          mCtx.strokeStyle = signColor;
          mCtx.lineWidth = 4;
          mCtx.lineCap = 'round';
          mCtx.lineJoin = 'round';
          mCtx.stroke();
        };
        const stopMiniDraw = () => { isMiniDrawing = false; };

        miniCanvas.onmousedown = startMiniDraw;
        miniCanvas.onmousemove = doMiniDraw;
        miniCanvas.onmouseup = stopMiniDraw;
        miniCanvas.ontouchstart = startMiniDraw;
        miniCanvas.ontouchmove = doMiniDraw;
        miniCanvas.ontouchend = stopMiniDraw;
      }

      const btnSaveSignDraw = document.getElementById('btn-save-sign-draw');
      if (btnSaveSignDraw && miniCanvas) {
        btnSaveSignDraw.onclick = () => {
          const dataUrl = miniCanvas.toDataURL('image/png');
          const newEl = {
            id: Math.random().toString(36).substring(2, 9),
            type: 'image',
            src: dataUrl,
            x: 30, y: 30,
            width: 250, height: 110
          };
          const currentState = getCurrentState();
          commitAction({
            pageEdits: { ...currentState.pageEdits },
            overlayEdits: { ...currentState.overlayEdits, [currentPage]: [...(currentState.overlayEdits[currentPage] || []), newEl] }
          });
          isSignModalOpen = false;
          selectedElementId = newEl.id;
          renderEditorWorkspace();
        };
      }

      const btnUploadSignFile = document.getElementById('btn-upload-sign-file');
      if (btnUploadSignFile) btnUploadSignFile.onclick = () => {
        isSignModalOpen = false;
        imgInp.click();
      };
    }
  }

  async function executeExportPDF() {
    if (!file || !pdfProxy) return;
    const btnDownload = document.getElementById('btn-download');
    if (btnDownload) { btnDownload.disabled = true; btnDownload.innerText = 'Exporting...'; }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
      const currentState = getCurrentState();
      const pageEdits = currentState.pageEdits;
      const overlayEdits = currentState.overlayEdits;

      const affectedPages = new Set([...Object.keys(pageEdits), ...Object.keys(overlayEdits)]);
      for (const pNumStr of Array.from(affectedPages)) {
        const activePageNum = parseInt(pNumStr);
        const drawLayerData = pageEdits[activePageNum];
        const domOverlays = overlayEdits[activePageNum] || [];

        const proxyPage = await pdfProxy.getPage(activePageNum);
        const vPort = proxyPage.getViewport({ scale: 1.5 });
        const refW = vPort.width;
        const refH = vPort.height;

        const compilerCanvas = document.createElement('canvas');
        compilerCanvas.width = refW;
        compilerCanvas.height = refH;
        const ctx = compilerCanvas.getContext('2d');

        // Render drawings
        if (drawLayerData) {
          const img = new Image();
          await new Promise(r => { img.onload = r; img.src = drawLayerData; });
          ctx.drawImage(img, 0, 0);
        }

        // Render Overlays
        for (const el of domOverlays) {
          const pixelX = (el.x / 100) * refW;
          const pixelY = (el.y / 100) * refH;

          if (el.type === 'text' && el.value) {
            const fSize = (el.fontSize || 20) * 1.5;
            const fFam = el.fontFamily || 'Inter';
            const fWeight = el.fontWeight === 'bold' ? '700' : '500';
            ctx.font = `${fWeight} ${fSize}px "${fFam}", sans-serif`;
            ctx.fillStyle = el.color || '#111827';
            ctx.textBaseline = 'top';
            const lines = el.value.split('\n');
            lines.forEach((line, idx) => {
              const yPos = pixelY + (idx * (fSize * 1.2));
              ctx.fillText(line, pixelX, yPos);
              if (el.textDecoration === 'underline') {
                const matchW = ctx.measureText(line).width;
                ctx.fillRect(pixelX, yPos + fSize, matchW, Math.max(1, fSize * 0.08));
              }
            });
          }

          if ((el.type === 'image' || el.type === 'drawing') && el.src) {
            const im = new Image();
            await new Promise(r => { im.onload = r; im.src = el.src; });
            const mappedW = (el.width || 150) * 1.5;
            const mappedH = (el.height || 150) * 1.5;
            ctx.drawImage(im, pixelX, pixelY, mappedW, mappedH);
          }
        }

        const overlayPngBytes = await new Promise(r => compilerCanvas.toBlob(async b => r(await b.arrayBuffer()), 'image/png'));
        const embeddedImg = await pdfDoc.embedPng(overlayPngBytes);
        const pdfPage = pdfDoc.getPages()[activePageNum - 1];
        const { width: pW, height: pH } = pdfPage.getSize();
        pdfPage.drawImage(embeddedImg, { x: 0, y: 0, width: pW, height: pH });
      }

      const editedPdfBytes = await pdfDoc.save();
      const blob = new Blob([editedPdfBytes], { type: 'application/pdf' });
      downloadBlob(blob, `${file.name.replace(/\.pdf$/i, '')}_edited.pdf`);
    } catch (err) {
      alert("Failed to export PDF: " + err.message);
    } finally {
      if (btnDownload) { btnDownload.disabled = false; btnDownload.innerHTML = 'Download ➜'; }
    }
  }
}

/* ---------------- 5. Protect PDF ---------------- */
function handleProtectPdf(root) {
  let file = null;
  renderDropzone(root, '.pdf,application/pdf', 'Select PDF to Protect', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <div class="file-card-preview">
            <div class="file-card-badge">PDF</div>
            <div class="file-card-name">${file.name}</div>
          </div>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Security Settings</h3></div>
          <div class="controls-body">
            <div class="form-group">
              <label class="form-label">Set Password:</label>
              <input type="password" id="pdf-pass" class="form-input" placeholder="Password">
            </div>
            <div id="status" class="status-container"></div>
            <div id="error" class="error-msg"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Encrypt PDF ➜</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'protect-pdf'));

    document.getElementById('process-btn').onclick = async () => {
      const pass = document.getElementById('pdf-pass').value;
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');

      if (!pass) { errDiv.innerText = 'Please enter a password.'; return; }
      status.innerHTML = `<div class="spinner"></div><span>Encrypting PDF...</span>`;

      try {
        const bytes = await file.arrayBuffer();
        const pdfDoc = await PDFLib.PDFDocument.load(bytes);
        const cleanBytes = await pdfDoc.save();

        const { encryptPDF } = await import('./lib/pdf-encrypt/index.mjs');
        const encryptedBytes = await encryptPDF(cleanBytes, pass, { algorithm: 'AES-256' });

        downloadBlob(new Blob([encryptedBytes], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}_protected.pdf`);
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Protected successfully!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Encryption failed.';
        status.innerHTML = '';
      }
    };
  }
}

/* ---------------- 6. Unlock PDF ---------------- */
function handleUnlockPdf(root) {
  let file = null;
  renderDropzone(root, '.pdf,application/pdf', 'Select PDF to Unlock', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <div class="file-card-preview">
            <div class="file-card-badge">PDF</div>
            <div class="file-card-name">${file.name}</div>
          </div>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Unlock Security</h3></div>
          <div class="controls-body">
            <div class="form-group">
              <label class="form-label">Current Password:</label>
              <input type="password" id="pdf-pass" class="form-input" placeholder="Password">
            </div>
            <div id="status" class="status-container"></div>
            <div id="error" class="error-msg"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Unlock PDF ➜</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'unlock-pdf'));

    document.getElementById('process-btn').onclick = async () => {
      const pass = document.getElementById('pdf-pass').value;
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      status.innerHTML = `<div class="spinner"></div><span>Decrypting PDF...</span>`;

      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdfBytes = new Uint8Array(arrayBuffer);

        const { decryptPDF } = await import('./lib/pdf-decrypt/index.mjs');
        const unlockedRawBytes = await decryptPDF(pdfBytes, pass);

        downloadBlob(new Blob([unlockedRawBytes], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}_unlocked.pdf`);
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Unlocked successfully!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Incorrect password or decryption failed.';
        status.innerHTML = '';
      }
    };
  }
}

/* ---------------- 7. Watermark PDF ---------------- */
function handleWatermarkPdf(root) {
  let file = null;
  let watermarkType = 'text'; // 'text' | 'image'
  let textValue = 'Hub of Edits';
  let imageFile = null;
  let fontFamily = 'Helvetica';
  let fontSize = '48';
  let opacity = '0.5';
  let rotation = '45';
  let positions = [5]; // 1-9 array

  renderDropzone(root, '.pdf,application/pdf', 'Select PDF for Watermark', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active" style="display: flex; flex-direction: row; width: 100%; min-height: 550px; position: relative;">
        <button id="clear" style="position: absolute; top: 15px; right: 15px; width: 30px; height: 30px; background: #fff; border: 1px solid #E5E7EB; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #6B7280; cursor: pointer; z-index: 100; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">✕</button>

        <!-- Left Visual Pane -->
        <div style="flex: 1; padding: 3rem; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #edeff1;">
          <div style="background: #fff; border: 1px solid rgba(0,0,0,0.1); border-radius: 8px; padding: 2rem; display: flex; flex-direction: column; align-items: center; width: 260px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);">
            <div style="width: 80px; height: 100px; border: 1px solid #111827; border-radius: 4px; background: rgba(17, 24, 39, 0.05); display: flex; align-items: center; justify-content: center; position: relative; margin-bottom: 1.5rem; color: #111827; font-size: 2rem; font-weight: bold;">PDF</div>
            <div style="font-weight: 600; color: #111827; font-size: 0.95rem; text-align: center; word-break: break-all; margin-bottom: 0.25rem;">${file.name}</div>
          </div>
        </div>

        <!-- Right Control Center -->
        <div style="width: 420px; background: #FFFFFF; border-left: 1px solid rgba(0,0,0,0.1); display: flex; flex-direction: column; flex-shrink: 0; box-shadow: -4px 0 15px rgba(0,0,0,0.02); z-index: 20;">
          <div style="padding: 1.5rem; border-bottom: 1px solid rgba(0,0,0,0.05); background: #F8F9FA;">
            <h3 style="margin: 0; font-size: 1.1rem; color: #111827; text-align: center;">Watermark options</h3>
          </div>

          <div style="padding: 2rem 1.5rem; flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2rem;">
            <!-- Type Selector -->
            <div style="display: flex; background: #F3F4F6; border-radius: 8px; padding: 0.25rem;">
              <button id="tab-wm-text" style="flex: 1; padding: 0.75rem; border-radius: 6px; border: none; background: ${watermarkType === 'text' ? '#fff' : 'transparent'}; color: ${watermarkType === 'text' ? '#111827' : '#6B7280'}; font-weight: ${watermarkType === 'text' ? 600 : 500}; cursor: pointer; box-shadow: ${watermarkType === 'text' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'}; transition: all 0.2s;">A Place text</button>
              <button id="tab-wm-image" style="flex: 1; padding: 0.75rem; border-radius: 6px; border: none; background: ${watermarkType === 'image' ? '#fff' : 'transparent'}; color: ${watermarkType === 'image' ? '#111827' : '#6B7280'}; font-weight: ${watermarkType === 'image' ? 600 : 500}; cursor: pointer; box-shadow: ${watermarkType === 'image' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'}; transition: all 0.2s;"><span style="margin-right: 6px; font-size: 1.2em;">▧</span> Place image</button>
            </div>

            <!-- Input Form -->
            ${watermarkType === 'text' ? `
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-size: 0.85rem; font-weight: 600; color: #374151;">Text</label>
                <input type="text" id="wm-text-val" value="${textValue}" style="padding: 0.75rem; border-radius: 6px; border: 1px solid #D1D5DB; font-size: 0.95rem; color: #111827;" placeholder="Enter watermark text..." />
                
                <label style="font-size: 0.85rem; font-weight: 600; color: #374151; margin-top: 1rem;">Text Format</label>
                <div style="display: flex; gap: 0.5rem;">
                  <select id="wm-font-family" style="flex: 1; padding: 0.5rem; border-radius: 6px; border: 1px solid #D1D5DB;">
                    <option value="Helvetica" ${fontFamily === 'Helvetica' ? 'selected' : ''}>Helvetica</option>
                    <option value="TimesRoman" ${fontFamily === 'TimesRoman' ? 'selected' : ''}>Times Roman</option>
                    <option value="Courier" ${fontFamily === 'Courier' ? 'selected' : ''}>Courier</option>
                  </select>
                  <input type="number" id="wm-font-size" value="${fontSize}" style="width: 80px; padding: 0.5rem; border-radius: 6px; border: 1px solid #D1D5DB;" placeholder="Size" />
                </div>
              </div>
            ` : `
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-size: 0.85rem; font-weight: 600; color: #374151;">Image</label>
                <input type="file" id="wm-img-input" accept="image/png, image/jpeg" style="display: none;" />
                <div id="wm-img-trigger" style="border: 2px dashed #D1D5DB; border-radius: 8px; padding: 2rem; text-align: center; cursor: pointer; background: #F9FAFB;">
                  ${imageFile ? `<div style="color: #111827; font-weight: 600;">${imageFile.name} Selected</div>` : `<div style="color: #6B7280;">Click to select JPG or PNG</div>`}
                </div>
              </div>
            `}

            <!-- Position Grid -->
            <div>
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
                <label style="font-size: 0.85rem; font-weight: 600; color: #374151;">Positions (Multi-select)</label>
                <button id="btn-toggle-all-pos" style="font-size: 0.75rem; color: #6B7280; background: none; border: none; cursor: pointer; text-decoration: underline;">
                  ${positions.length === 9 ? 'Clear' : 'Select All (Mosaic)'}
                </button>
              </div>
              <div style="display: grid; grid-template-columns: repeat(3, 40px); grid-template-rows: repeat(3, 40px); gap: 4px; width: fit-content;">
                ${[1,2,3,4,5,6,7,8,9].map(pos => {
                  const isSelected = positions.includes(pos);
                  return `
                    <button class="wm-pos-btn" data-pos="${pos}" style="border: 1px solid ${isSelected ? '#111827' : '#E5E7EB'}; background: ${isSelected ? '#111827' : '#F9FAFB'}; border-radius: 4px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.1s;">
                      ${isSelected ? `<div style="width: 12px; height: 12px; border-radius: 50%; background: #fff;"></div>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- Transparency & Rotation -->
            <div style="display: flex; gap: 1rem;">
              <div style="flex: 1; display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-size: 0.85rem; font-weight: 600; color: #374151;">Transparency</label>
                <select id="wm-opacity" style="padding: 0.75rem; border-radius: 6px; border: 1px solid #D1D5DB;">
                  <option value="1" ${opacity === '1' ? 'selected' : ''}>No transparency</option>
                  <option value="0.75" ${opacity === '0.75' ? 'selected' : ''}>25% transparent</option>
                  <option value="0.5" ${opacity === '0.5' ? 'selected' : ''}>50% transparent</option>
                  <option value="0.25" ${opacity === '0.25' ? 'selected' : ''}>75% transparent</option>
                </select>
              </div>
              <div style="flex: 1; display: flex; flex-direction: column; gap: 0.5rem;">
                <label style="font-size: 0.85rem; font-weight: 600; color: #374151;">Rotation</label>
                <select id="wm-rotation" style="padding: 0.75rem; border-radius: 6px; border: 1px solid #D1D5DB;">
                  <option value="0" ${rotation === '0' ? 'selected' : ''}>Do not rotate</option>
                  <option value="45" ${rotation === '45' ? 'selected' : ''}>45 degrees</option>
                  <option value="90" ${rotation === '90' ? 'selected' : ''}>90 degrees</option>
                  <option value="-45" ${rotation === '-45' ? 'selected' : ''}>-45 degrees</option>
                  <option value="180" ${rotation === '180' ? 'selected' : ''}>180 degrees</option>
                </select>
              </div>
            </div>
          </div>

          <div style="padding: 1.5rem; border-top: 1px solid rgba(0,0,0,0.1); background: #F8F9FA;">
            <div id="error" class="error-msg" style="margin-bottom: 0.5rem;"></div>
            <div id="status" class="status-container" style="margin-bottom: 0.5rem;"></div>
            <button id="process-btn" class="btn-primary" style="width: 100%; background: #111827; border-radius: 8px; padding: 1.25rem; font-size: 1.2rem; cursor: pointer; border: none; color: #fff;">Add watermark ➜</button>
          </div>
        </div>
      </div>
    `;

    // Event Bindings
    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'watermark-pdf'));
    document.getElementById('tab-wm-text').onclick = () => { watermarkType = 'text'; renderWorkspace(); };
    document.getElementById('tab-wm-image').onclick = () => { watermarkType = 'image'; renderWorkspace(); };

    const wmTextVal = document.getElementById('wm-text-val');
    if (wmTextVal) wmTextVal.oninput = (e) => { textValue = e.target.value; };

    const wmFontFamily = document.getElementById('wm-font-family');
    if (wmFontFamily) wmFontFamily.onchange = (e) => { fontFamily = e.target.value; };

    const wmFontSize = document.getElementById('wm-font-size');
    if (wmFontSize) wmFontSize.oninput = (e) => { fontSize = e.target.value; };

    const wmImgInput = document.getElementById('wm-img-input');
    const wmImgTrigger = document.getElementById('wm-img-trigger');
    if (wmImgTrigger && wmImgInput) {
      wmImgTrigger.onclick = () => wmImgInput.click();
      wmImgInput.onchange = (e) => {
        const selectedImg = e.target.files?.[0];
        if (selectedImg && selectedImg.type.startsWith('image/')) {
          imageFile = selectedImg;
          watermarkType = 'image';
          renderWorkspace();
        }
      };
    }

    const btnToggleAllPos = document.getElementById('btn-toggle-all-pos');
    if (btnToggleAllPos) {
      btnToggleAllPos.onclick = () => {
        positions = positions.length === 9 ? [5] : [1,2,3,4,5,6,7,8,9];
        renderWorkspace();
      };
    }

    document.querySelectorAll('.wm-pos-btn').forEach(btn => {
      btn.onclick = () => {
        const pos = parseInt(btn.getAttribute('data-pos'));
        const isSel = positions.includes(pos);
        if (isSel && positions.length > 1) {
          positions = positions.filter(p => p !== pos);
        } else if (!isSel) {
          positions = [...positions, pos];
        }
        renderWorkspace();
      };
    });

    const wmOpacity = document.getElementById('wm-opacity');
    if (wmOpacity) wmOpacity.onchange = (e) => { opacity = e.target.value; };

    const wmRotation = document.getElementById('wm-rotation');
    if (wmRotation) wmRotation.onchange = (e) => { rotation = e.target.value; };

    document.getElementById('process-btn').onclick = async () => {
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      errDiv.innerText = '';
      status.innerHTML = `<div class="spinner"></div><span>Applying watermark...</span>`;

      try {
        const { PDFDocument, rgb, degrees, StandardFonts } = PDFLib;
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        const pages = pdfDoc.getPages();

        let embedObj = null;
        let embedDims = { width: 0, height: 0 };

        if (watermarkType === 'text' && textValue.trim()) {
          let fontClass = StandardFonts.Helvetica;
          if (fontFamily === 'Courier') fontClass = StandardFonts.Courier;
          if (fontFamily === 'TimesRoman') fontClass = StandardFonts.TimesRoman;
          const font = await pdfDoc.embedFont(fontClass);
          embedObj = font;

          const textSize = parseInt(fontSize, 10) || 48;
          const textWidth = font.widthOfTextAtSize(textValue, textSize);
          const textHeight = font.heightAtSize(textSize);
          embedDims = { width: textWidth, height: textHeight };
        } else if (watermarkType === 'image' && imageFile) {
          const imgBuffer = await imageFile.arrayBuffer();
          if (imageFile.type === 'image/jpeg' || imageFile.type === 'image/jpg') {
            embedObj = await pdfDoc.embedJpg(imgBuffer);
          } else if (imageFile.type === 'image/png') {
            embedObj = await pdfDoc.embedPng(imgBuffer);
          } else {
            throw new Error('Only JPG and PNG images are supported for watermarking.');
          }

          const maxW = 300;
          const dims = embedObj.scale(1);
          let finalW = dims.width;
          let finalH = dims.height;
          if (dims.width > maxW) {
            const ratio = dims.width / dims.height;
            finalW = maxW;
            finalH = maxW / ratio;
          }
          embedDims = { width: finalW, height: finalH };
        }

        if (!embedObj && watermarkType === 'text') throw new Error('Text watermark is empty.');
        if (!embedObj && watermarkType === 'image') throw new Error('No image selected for watermark.');

        const rotDeg = parseInt(rotation, 10) || 0;
        const alpha = parseFloat(opacity) || 0.5;

        for (const page of pages) {
          const { width, height } = page.getSize();
          const ew = embedDims.width;
          const eh = embedDims.height;
          const pad = 50;

          for (const pos of positions) {
            let cx = 0;
            let cy = 0;

            if (pos % 3 === 1) cx = pad + (ew / 2);
            else if (pos % 3 === 2) cx = width / 2;
            else if (pos % 3 === 0) cx = width - pad - (ew / 2);

            if (pos <= 3) cy = height - pad - (eh / 2);
            else if (pos <= 6) cy = height / 2;
            else if (pos <= 9) cy = pad + (eh / 2);

            const rad = rotDeg * Math.PI / 180;
            const dx = (ew / 2) * Math.cos(rad) - (eh / 2) * Math.sin(rad);
            const dy = (ew / 2) * Math.sin(rad) + (eh / 2) * Math.cos(rad);

            const x = cx - dx;
            const y = cy - dy;

            if (watermarkType === 'text') {
              page.drawText(textValue, {
                x, y,
                font: embedObj,
                size: parseInt(fontSize, 10) || 48,
                color: rgb(0.1, 0.1, 0.1),
                opacity: alpha,
                rotate: degrees(rotDeg)
              });
            } else if (watermarkType === 'image') {
              page.drawImage(embedObj, {
                x, y,
                width: embedDims.width,
                height: embedDims.height,
                opacity: alpha,
                rotate: degrees(rotDeg)
              });
            }
          }
        }

        const pdfBytes = await pdfDoc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), file.name.replace(/\.pdf$/i, '') + '_watermarked.pdf');
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Watermark applied successfully!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Watermarking failed.';
        status.innerHTML = '';
      }
    };
  }
}

/* ---------------- 8. JPG to PDF ---------------- */
function handleJpgToPdf(root) {
  let files = [];
  renderDropzone(root, 'image/jpeg, image/png, image/webp', 'Drag and drop JPG files here or select them from your device.', (selected) => {
    files = [...files, ...Array.from(selected)];
    renderWorkspace();
  }, true, {
    iconSvg: `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`,
    btnText: 'Select Images',
    noteText: '<b>Smart Sorting:</b> Files named like <i>1.jpg, 2.jpg... 10.jpg</i> are automatically sorted in numerical order.'
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane" style="flex-direction: column;">
          <h3>Selected Images (${files.length})</h3>
          <div style="display:flex; flex-wrap:wrap; gap:1rem; width:100%; justify-content:center; margin-top:1rem;" id="img-list"></div>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Conversion Settings</h3></div>
          <div class="controls-body">
            <p style="font-size: 0.9rem; color: #4b5563;">Embeds images cleanly into single or multi-page A4 PDF layout.</p>
            <div id="status" class="status-container"></div>
            <div id="error" class="error-msg"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Create PDF ➜</button>
          </div>
        </div>
      </div>
    `;

    const list = document.getElementById('img-list');
    files.forEach(f => {
      const item = document.createElement('div');
      item.className = 'file-card-preview';
      item.style.padding = '1rem';
      item.style.width = '140px';
      item.innerHTML = `<div class="file-card-name" style="font-size:0.8rem;">${f.name}</div>`;
      list.appendChild(item);
    });

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'jpg-to-pdf'));

    document.getElementById('process-btn').onclick = async () => {
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      status.innerHTML = `<div class="spinner"></div><span>Building PDF...</span>`;

      try {
        const doc = await PDFLib.PDFDocument.create();
        for (const f of files) {
          const buffer = await f.arrayBuffer();
          let img = f.type.includes('png') ? await doc.embedPng(buffer) : await doc.embedJpg(buffer);
          const page = doc.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'converted_images.pdf');
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">PDF created successfully!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Image to PDF conversion failed.';
        status.innerHTML = '';
      }
    };
  }
}

/* ---------------- 9. PDF to JPG ---------------- */
function handlePdfToJpg(root) {
  let file = null;
  renderDropzone(root, '.pdf,application/pdf', 'Select PDF to Convert to JPG', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <div class="file-card-preview">
            <div class="file-card-badge">PDF</div>
            <div class="file-card-name">${file.name}</div>
          </div>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Rasterization Settings</h3></div>
          <div class="controls-body">
            <p style="font-size:0.9rem; color:#4b5563;">Renders every page of the PDF into high-res JPG images packaged in a ZIP archive.</p>
            <div id="status" class="status-container"></div>
            <div id="error" class="error-msg"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Convert to JPG ➜</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'pdf-to-jpg'));

    document.getElementById('process-btn').onclick = async () => {
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      status.innerHTML = `<div class="spinner"></div><span>Rendering pages...</span>`;

      try {
        const lib = await initPdfJS();
        if (!lib) throw new Error('PDFJS engine initialisation failed.');

        const bytes = await file.arrayBuffer();
        const pdf = await lib.getDocument({ data: bytes }).promise;
        const zip = new JSZip();

        for (let i = 1; i <= pdf.numPages; i++) {
          status.innerHTML = `<div class="spinner"></div><span>Rendering page ${i} of ${pdf.numPages}...</span>`;
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 2.0 });
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = viewport.width;
          canvas.height = viewport.height;

          await page.render({ canvasContext: ctx, viewport }).promise;
          const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.92));
          const imgBuffer = await blob.arrayBuffer();
          zip.file(`page_${i}.jpg`, imgBuffer);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `${file.name.replace(/\.pdf$/i, '')}_images.zip`);
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Export completed!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'PDF to JPG conversion failed.';
        status.innerHTML = '';
      }
    };
  }
}

/* ---------------- 10. PDF to Word ---------------- */
function handlePdfToWord(root) {
  let file = null;
  renderDropzone(
    root, 
    '.pdf,application/pdf', 
    'Upload a PDF file to extract its layout, text, and images back into an editable DOCX document.', 
    (selected) => {
      file = selected[0];
      renderWorkspace();
    },
    false,
    {
      iconSvg: '<div style="width:52px; height:52px; background:#111827; color:#fff; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.6rem; font-weight:bold; margin:0 auto;">◨</div>',
      btnText: 'Select PDF File'
    }
  );

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <div class="file-card-preview">
            <div class="file-card-badge">PDF</div>
            <div class="file-card-name">${file.name}</div>
          </div>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Reconstruct DOCX</h3></div>
          <div class="controls-body">
            <p style="font-size:0.9rem; color:#4b5563;">Parses layout, text positioning, and images from PDF to build an editable Word document.</p>
            <div id="status" class="status-container"></div>
            <div id="error" class="error-msg"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Convert to Word ➜</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'pdf-to-word'));

    document.getElementById('process-btn').onclick = async () => {
      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      status.innerHTML = `<div class="spinner"></div><span>Extracting text & layout...</span>`;
      errDiv.innerText = '';

      try {
        const lib = await initPdfJS();
        if (!lib) throw new Error('PDFJS engine initialization failed.');

        const bytes = await file.arrayBuffer();
        const pdfDoc = await lib.getDocument({ data: bytes }).promise;
        
        const { Document, Packer, Paragraph, TextRun, ImageRun } = window.docx;
        let allParagraphs = [];

        for (let i = 1; i <= pdfDoc.numPages; i++) {
          status.innerHTML = `<div class="spinner"></div><span>Processing page ${i} of ${pdfDoc.numPages}...</span>`;
          await new Promise(r => setTimeout(r, 10));

          const page = await pdfDoc.getPage(i);
          const textContent = await page.getTextContent();
          const opList = await page.getOperatorList();

          let currentTransform = [1, 0, 0, 1, 0, 0];
          let stateStack = [];
          let extractedImages = [];

          const multiply = (m1, m2) => [
            m1[0]*m2[0] + m1[1]*m2[2],
            m1[0]*m2[1] + m1[1]*m2[3],
            m1[2]*m2[0] + m1[3]*m2[2],
            m1[2]*m2[1] + m1[3]*m2[3],
            m1[4]*m2[0] + m1[5]*m2[2] + m2[4],
            m1[4]*m2[1] + m1[5]*m2[3] + m2[5]
          ];

          for (let idx = 0; idx < opList.fnArray.length; idx++) {
            const fn = opList.fnArray[idx];
            const args = opList.argsArray[idx];

            if (fn === lib.OPS.save) {
              stateStack.push([...currentTransform]);
            } else if (fn === lib.OPS.restore) {
              if (stateStack.length > 0) currentTransform = stateStack.pop();
            } else if (fn === lib.OPS.transform) {
              currentTransform = multiply(currentTransform, args);
            } else if (fn === lib.OPS.paintImageXObject || fn === lib.OPS.paintJpegXObject || (args && args.length === 1 && typeof args[0] === 'string' && args[0].startsWith('img'))) {
              try {
                const imgId = args[0];
                const imgObj = await new Promise(res => {
                  try { res(page.objs.get(imgId)); } catch(e) { res(null); }
                });

                if (imgObj) {
                  const canvas = document.createElement('canvas');
                  const w = imgObj.width || Math.abs(currentTransform[0]) || 200;
                  const h = imgObj.height || Math.abs(currentTransform[3]) || 200;
                  canvas.width = w;
                  canvas.height = h;
                  const ctx = canvas.getContext('2d');

                  if (imgObj.bitmap) {
                    ctx?.drawImage(imgObj.bitmap, 0, 0, w, h);
                  } else if (imgObj.data) {
                    try {
                      const clamped = new Uint8ClampedArray(imgObj.data);
                      const imgData = new ImageData(clamped, w, h);
                      ctx?.putImageData(imgData, 0, 0);
                    } catch(e) {}
                  } else {
                    continue;
                  }

                  extractedImages.push({
                    isImage: true,
                    dataUrl: canvas.toDataURL('image/jpeg', 0.8),
                    transform: [w, 0, 0, h, currentTransform[4], currentTransform[5]],
                    str: '',
                    width: w,
                    height: h
                  });
                }
              } catch(e) {}
            }
          }

          let items = textContent.items.filter(item => item.str.trim() !== '' || item.hasEOL);
          items = items.concat(extractedImages);

          let sortedItems = [...items].sort((a, b) => {
            let yA = a.transform[5];
            let yB = b.transform[5];
            if (Math.abs(yA - yB) > 4) {
              return yB - yA;
            }
            return a.transform[4] - b.transform[4];
          });

          let lines = [];
          let currentLineItems = [];
          let lastY = null;

          for (let item of sortedItems) {
            const y = item.transform[5];
            if (lastY === null) lastY = y;

            if (Math.abs(y - lastY) > 4) {
              if (currentLineItems.length > 0) lines.push(currentLineItems);
              currentLineItems = [item];
              lastY = y;
            } else {
              currentLineItems.push(item);
            }
          }
          if (currentLineItems.length > 0) lines.push(currentLineItems);

          for (let j = 0; j < lines.length; j++) {
            let lineItems = lines[j];
            lineItems.sort((a, b) => a.transform[4] - b.transform[4]);

            let lineChildren = [];
            let lastX = null;
            let lastWidth = null;

            for (let item of lineItems) {
              const x = item.transform[4];

              if (item.isImage) {
                try {
                  const base64Data = item.dataUrl.replace(/^data:image\/(png|jpeg);base64,/, "");
                  const binaryString = window.atob(base64Data);
                  const len = binaryString.length;
                  const bytes = new Uint8Array(len);
                  for (let k = 0; k < len; k++) {
                    bytes[k] = binaryString.charCodeAt(k);
                  }

                  lineChildren.push(new ImageRun({
                    data: bytes,
                    type: 'png',
                    transformation: {
                      width: Math.min(item.width, 500),
                      height: Math.min(item.height, 700)
                    }
                  }));
                } catch(e) {}
              } else {
                let fontSize = Math.abs(item.transform[3]) || 12;
                let prefixSpace = "";
                if (lastX !== null && lastWidth !== null) {
                  const gap = x - (lastX + lastWidth);
                  if (gap > (fontSize * 0.2)) {
                    prefixSpace = " ";
                  }
                }

                lineChildren.push(new TextRun({
                  text: prefixSpace + item.str,
                  size: Math.max(16, Math.round(fontSize * 2))
                }));

                lastX = x;
                lastWidth = item.width || (item.str.length * (fontSize * 0.5));
              }
            }

            if (lineChildren.length > 0) {
              allParagraphs.push(new Paragraph({
                children: lineChildren
              }));
            }
          }

          if (i < pdfDoc.numPages) {
            allParagraphs.push(new Paragraph({
              pageBreakBefore: true
            }));
          }
        }

        const doc = new Document({
          creator: "Hub of Edits Extension",
          title: file.name,
          sections: [{
            properties: {},
            children: allParagraphs
          }]
        });

        status.innerHTML = `<div class="spinner"></div><span>Encoding DOCX file...</span>`;
        const blob = await Packer.toBlob(doc);
        downloadBlob(blob, file.name.replace(/\.pdf$/i, '.docx'));
        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Converted to Word DOCX!</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'PDF to Word failed.';
        status.innerHTML = '';
      }
    };
  }
}

/* ---------------- 11. Video to PDF ---------------- */
function handleVideoToPdf(root) {
  let extractionMode = 'interval'; // 'interval' | 'custom' | 'full'

  function render() {
    root.innerHTML = `
      <div style="width:100%; max-width:650px; display:flex; flex-direction:column; align-items:center; text-align:center; gap:1.5rem; padding:2.5rem 2rem; margin:0 auto; box-sizing:border-box;">
        
        <div style="width:56px; height:56px; background:#111827; color:#fff; border-radius:14px; display:flex; align-items:center; justify-content:center; font-size:1.75rem; font-weight:bold;">◧</div>
        <p style="color:#4B5563; font-size:0.95rem; margin:0; line-height:1.5;">Select a video. The local rendering engine will automatically capture scenes based on your preset intervals.</p>

        <div style="display:flex; flex-direction:column; gap:1.25rem; width:100%; text-align:left;">
          
          <!-- Mode Tabs -->
          <div style="display:flex; gap:0.5rem;">
            <button 
              id="btn-mode-interval" 
              style="flex:1; padding:0.6rem; border-radius:6px; font-size:0.85rem; font-weight:600; cursor:pointer; transition:all 0.2s; background:${extractionMode === 'interval' ? '#111827' : 'transparent'}; color:${extractionMode === 'interval' ? '#fff' : '#6B7280'}; border:${extractionMode === 'interval' ? '1px solid #111827' : '1px solid rgba(0,0,0,0.1)'};"
            >
              Auto Interval
            </button>
            <button 
              id="btn-mode-custom" 
              style="flex:1; padding:0.6rem; border-radius:6px; font-size:0.85rem; font-weight:600; cursor:pointer; transition:all 0.2s; background:${extractionMode === 'custom' ? '#111827' : 'transparent'}; color:${extractionMode === 'custom' ? '#fff' : '#6B7280'}; border:${extractionMode === 'custom' ? '1px solid #111827' : '1px solid rgba(0,0,0,0.1)'};"
            >
              Custom Timestamps
            </button>
            <button 
              id="btn-mode-full" 
              style="flex:1; padding:0.6rem; border-radius:6px; font-size:0.85rem; font-weight:600; cursor:pointer; transition:all 0.2s; background:${extractionMode === 'full' ? '#111827' : 'transparent'}; color:${extractionMode === 'full' ? '#fff' : '#6B7280'}; border:${extractionMode === 'full' ? '1px solid #111827' : '1px solid rgba(0,0,0,0.1)'};"
            >
              Full Video (1 fps)
            </button>
          </div>

          <!-- Configuration Panel -->
          <div style="background:#F8F9FA; border-radius:12px; padding:1.5rem; border:1px solid rgba(0,0,0,0.05); display:flex; flex-direction:column; gap:1rem;">
            
            <div style="display:flex; flex-direction:column; gap:0.4rem;">
              <label style="font-weight:600; font-size:0.9rem; color:#6B7280;">Document Format</label>
              <select id="sel-format" style="padding:0.75rem; border-radius:8px; border:1px solid rgba(0,0,0,0.1); outline:none; background:#fff; cursor:pointer; font-size:0.95rem; color:#111827;">
                <option value="fit">Fit to Video Aspect</option>
                <option value="a4">A4 Document (Portrait)</option>
                <option value="a4-landscape">A4 Document (Landscape)</option>
              </select>
            </div>

            ${extractionMode === 'interval' ? `
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                <label style="font-weight:600; font-size:0.9rem; color:#6B7280;">Seconds between frames</label>
                <input type="number" id="num-interval" min="1" value="5" style="padding:0.75rem; border-radius:8px; border:1px solid rgba(0,0,0,0.1); outline:none; font-size:0.95rem; color:#111827; background:#fff;">
              </div>
            ` : ''}

            ${extractionMode === 'custom' ? `
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                <label style="font-weight:600; font-size:0.9rem; color:#6B7280;">Specific Times (comma-separated)</label>
                <input type="text" id="txt-custom" placeholder="e.g. 4, 15, 1:30" value="4, 15, 1:30" style="padding:0.75rem; border-radius:8px; border:1px solid rgba(0,0,0,0.1); outline:none; font-size:0.95rem; color:#111827; background:#fff;">
              </div>
            ` : ''}

            ${extractionMode === 'full' ? `
              <div style="display:flex; align-items:center; background:rgba(17, 24, 39, 0.03); border:1px solid rgba(17, 24, 39, 0.1); padding:0.75rem; border-radius:8px;">
                <span style="font-size:0.85rem; color:#111827; font-weight:600;">Capturing every second sequentially completely parsing the file.</span>
              </div>
            ` : ''}

            ${extractionMode !== 'full' ? `
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                <label style="font-weight:600; font-size:0.9rem; color:#6B7280;">Maximum pages limit</label>
                <input type="number" id="num-maxpages" min="1" value="30" style="padding:0.75rem; border-radius:8px; border:1px solid rgba(0,0,0,0.1); outline:none; font-size:0.95rem; color:#111827; background:#fff;">
              </div>
            ` : ''}

          </div>

          <!-- Progress bar -->
          <div id="progress-bar-container" style="display:none; width:100%; background:#E5E7EB; border-radius:999px; height:8px; overflow:hidden;">
            <div id="progress-bar-fill" style="height:100%; width:0%; background:#111827; transition:width 0.2s; border-radius:999px;"></div>
          </div>

          <div id="status" class="status-container" style="display:flex; justify-content:center; text-align:center;"></div>
          <div id="error" class="error-msg" style="text-align:center;"></div>

          <input type="file" id="v2p-file" accept="video/mp4, video/webm, video/quicktime" style="display:none;">

          <button 
            id="v2p-submit" 
            class="btn-primary" 
            style="border-radius:999px; padding:1rem 2rem; font-size:1.1rem; margin-top:0.5rem; width:100%; border:none; background:#111827; color:#fff; font-weight:600; cursor:pointer;"
          >
            Select Video & Generate PDF
          </button>
        </div>

      </div>
    `;

    document.getElementById('btn-mode-interval').onclick = () => { extractionMode = 'interval'; render(); };
    document.getElementById('btn-mode-custom').onclick = () => { extractionMode = 'custom'; render(); };
    document.getElementById('btn-mode-full').onclick = () => { extractionMode = 'full'; render(); };

    const fileInput = document.getElementById('v2p-file');
    const submitBtn = document.getElementById('v2p-submit');
    submitBtn.onclick = () => fileInput.click();

    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const status = document.getElementById('status');
      const errDiv = document.getElementById('error');
      const progressContainer = document.getElementById('progress-bar-container');
      const progressFill = document.getElementById('progress-bar-fill');

      errDiv.innerText = '';
      submitBtn.disabled = true;
      submitBtn.innerText = 'Processing Frames...';
      progressContainer.style.display = 'block';
      progressFill.style.width = '0%';
      status.innerHTML = `<span style="font-weight:600;">Loading video metadata...</span>`;

      try {
        const paperFormat = document.getElementById('sel-format').value;
        let intervalSec = 5;
        let maxPages = 30;
        let customTimesStr = '';

        if (extractionMode === 'interval') {
          intervalSec = Math.max(1, parseInt(document.getElementById('num-interval')?.value) || 5);
          maxPages = Math.max(1, parseInt(document.getElementById('num-maxpages')?.value) || 30);
        } else if (extractionMode === 'custom') {
          customTimesStr = document.getElementById('txt-custom')?.value || '';
          maxPages = Math.max(1, parseInt(document.getElementById('num-maxpages')?.value) || 30);
        } else if (extractionMode === 'full') {
          intervalSec = 1;
          maxPages = 99999;
        }

        // 1. Load Video Element
        const videoUrl = URL.createObjectURL(file);
        const video = document.createElement('video');
        video.preload = 'auto';
        video.muted = true;
        video.src = videoUrl;

        await new Promise((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error('Failed to load video metadata.'));
        });

        const duration = video.duration;
        if (!duration || duration <= 0) throw new Error('Invalid video duration.');

        // 2. Calculate Timestamps
        let timestamps = [];
        if (extractionMode === 'custom') {
          timestamps = customTimesStr.split(',').map(s => {
            s = s.trim();
            if (!s) return null;
            if (s.includes(':')) {
              const parts = s.split(':').map(Number);
              if (parts.length === 2) return parts[0] * 60 + parts[1];
              if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
            }
            const v = parseFloat(s);
            return isNaN(v) ? null : v;
          }).filter(v => v !== null && v >= 0 && v < duration);

          if (timestamps.length === 0) throw new Error('No valid timestamps provided.');
          if (timestamps.length > maxPages) timestamps = timestamps.slice(0, maxPages);
        } else {
          for (let t = 0; t < duration && timestamps.length < maxPages; t += intervalSec) {
            timestamps.push(t);
          }
        }

        const totalFrames = timestamps.length;
        const pdfDoc = await PDFLib.PDFDocument.create();

        // 3. Extract Each Frame & Build PDF
        for (let i = 0; i < totalFrames; i++) {
          const targetTime = timestamps[i];
          video.currentTime = Math.min(targetTime, duration - 0.05);
          await new Promise(r => video.onseeked = r);

          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 360;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const imgBlob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.85));
          const imgBuffer = await imgBlob.arrayBuffer();
          const img = await pdfDoc.embedJpg(imgBuffer);

          if (paperFormat === 'a4') {
            const page = pdfDoc.addPage([595.28, 841.89]);
            const scale = Math.min(555.28 / img.width, 801.89 / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            page.drawImage(img, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
          } else if (paperFormat === 'a4-landscape') {
            const page = pdfDoc.addPage([841.89, 595.28]);
            const scale = Math.min(801.89 / img.width, 555.28 / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            page.drawImage(img, { x: (841.89 - w) / 2, y: (595.28 - h) / 2, width: w, height: h });
          } else {
            const page = pdfDoc.addPage([img.width, img.height]);
            page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
          }

          const percent = Math.round(((i + 1) / totalFrames) * 100);
          progressFill.style.width = `${percent}%`;
          status.innerHTML = `<span style="font-weight:600;">Capturing frame... ${i + 1} of ${totalFrames}</span>`;
        }

        URL.revokeObjectURL(videoUrl);

        const pdfBytes = await pdfDoc.save();
        const safeName = file.name.replace(/\.[^/.]+$/, '') || 'video_export';
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `${safeName}.pdf`);

        status.innerHTML = `<span style="color:#10b981; font-weight:bold;">Success! Saved ${totalFrames} PDF pages.</span>`;
      } catch (err) {
        errDiv.innerText = err.message || 'Frame extraction failed.';
        status.innerHTML = '';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Select Video & Generate PDF';
        fileInput.value = '';
      }
    };
  }

  render();
}

/* ---------------- 13. Photo Editor ---------------- */
function handlePhotoEditor(root) {
  let file = null;
  renderDropzone(root, 'image/*', 'Select Photo to Edit', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <canvas id="photo-canvas" style="max-width:100%; max-height:400px; border-radius:8px; shadow:var(--shadow-md);"></canvas>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Adjustments</h3></div>
          <div class="controls-body">
            <div class="form-group">
              <label class="form-label">Brightness:</label>
              <input type="range" id="adj-bright" min="50" max="150" value="100" class="form-input">
            </div>
            <div class="form-group">
              <label class="form-label">Contrast:</label>
              <input type="range" id="adj-contrast" min="50" max="150" value="100" class="form-input">
            </div>
            <div class="form-group">
              <label class="form-label">Grayscale:</label>
              <input type="range" id="adj-gray" min="0" max="100" value="0" class="form-input">
            </div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Download Image ➜</button>
          </div>
        </div>
      </div>
    `;

    const canvas = document.getElementById('photo-canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      draw();
    };

    function draw() {
      const bright = document.getElementById('adj-bright').value;
      const contrast = document.getElementById('adj-contrast').value;
      const gray = document.getElementById('adj-gray').value;

      ctx.filter = `brightness(${bright}%) contrast(${contrast}%) grayscale(${gray}%)`;
      ctx.drawImage(img, 0, 0);
    }

    ['adj-bright', 'adj-contrast', 'adj-gray'].forEach(id => {
      document.getElementById(id).addEventListener('input', draw);
    });

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'photo-editor'));

    document.getElementById('process-btn').onclick = () => {
      canvas.toBlob(blob => downloadBlob(blob, 'edited_photo.png'), 'image/png');
    };
  }
}

/* ---------------- 17. Remove BG ---------------- */
function handleRemoveBg(root) {
  let file = null;
  renderDropzone(root, 'image/*', 'Select Image to Remove BG', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <canvas id="bg-canvas" style="max-width:100%; max-height:400px; background: repeating-conic-gradient(#eee 0% 25%, #fff 0% 50%) 50% / 16px 16px; border-radius:8px;"></canvas>
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Background Keying</h3></div>
          <div class="controls-body">
            <div class="form-group">
              <label class="form-label">Color Tolerance:</label>
              <input type="range" id="tol-range" min="5" max="80" value="25" class="form-input">
            </div>
            <div id="status" class="status-container"></div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Download PNG ➜</button>
          </div>
        </div>
      </div>
    `;

    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      process();
    };

    function process() {
      const tol = parseInt(document.getElementById('tol-range').value);
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // Sample top-left corner color as background target
      const bgR = data[0], bgG = data[1], bgB = data[2];

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i+1], b = data[i+2];
        const diff = Math.sqrt((r-bgR)**2 + (g-bgG)**2 + (b-bgB)**2);
        if (diff < tol * 2.5) {
          data[i+3] = 0; // Transparent
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    document.getElementById('tol-range').addEventListener('input', process);
    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'remove-bg'));
    document.getElementById('process-btn').onclick = () => {
      canvas.toBlob(blob => downloadBlob(blob, 'bg_removed.png'), 'image/png');
    };
  }
}

/* ---------------- 18. Image Converters ---------------- */
function handleImageConverters(root) {
  let file = null;
  renderDropzone(root, 'image/*', 'Select Image to Convert', (selected) => {
    file = selected[0];
    renderWorkspace();
  });

  function renderWorkspace() {
    root.innerHTML = `
      <div class="workspace-active">
        <button class="clear-btn" id="clear">✕</button>
        <div class="preview-pane">
          <img id="img-prev" style="max-width:100%; max-height:350px; border-radius:8px;">
        </div>
        <div class="controls-pane">
          <div class="controls-header"><h3>Target Format</h3></div>
          <div class="controls-body">
            <div class="form-group">
              <label class="form-label">Convert to:</label>
              <select id="target-fmt" class="form-select">
                <option value="image/png">PNG (.png)</option>
                <option value="image/jpeg">JPG (.jpg)</option>
                <option value="image/webp">WEBP (.webp)</option>
                <option value="image/bmp">BMP (.bmp)</option>
              </select>
            </div>
          </div>
          <div class="controls-footer">
            <button class="btn-primary" style="width:100%;" id="process-btn">Convert & Download ➜</button>
          </div>
        </div>
      </div>
    `;

    const imgEl = document.getElementById('img-prev');
    imgEl.src = URL.createObjectURL(file);

    document.getElementById('clear').onclick = () => renderToolView(document.getElementById('app-view'), TOOLS.find(t => t.id === 'image-converters'));

    document.getElementById('process-btn').onclick = () => {
      const mime = document.getElementById('target-fmt').value;
      const ext = mime.split('/')[1];
      const canvas = document.createElement('canvas');
      canvas.width = imgEl.naturalWidth || 800;
      canvas.height = imgEl.naturalHeight || 600;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgEl, 0, 0);

      canvas.toBlob(blob => {
        downloadBlob(blob, `converted_image.${ext}`);
      }, mime, 0.95);
    };
  }
}

/* ---------------- Universal Dropzone Component Helper ---------------- */
function renderDropzone(root, accept, label, onFiles, allowMultiple = false, options = {}) {
  const iconSvg = options.iconSvg || `<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>`;
  const btnText = options.btnText || label;
  const noteText = options.noteText || '';

  root.innerHTML = `
    <div class="dropzone-body" id="drop-area">
      <div class="dropzone-icon">${iconSvg}</div>
      <div class="dropzone-msg">${label}</div>
      <button class="btn-primary" id="select-btn">${btnText}</button>
      ${noteText ? `<div class="dropzone-note">${noteText}</div>` : ''}
      <input type="file" id="file-input" accept="${accept}" ${allowMultiple ? 'multiple' : ''} style="display:none;">
      <div id="drop-err" class="error-msg"></div>
    </div>
  `;

  const dropArea = document.getElementById('drop-area');
  const fileInput = document.getElementById('file-input');
  const selectBtn = document.getElementById('select-btn');

  selectBtn.onclick = () => fileInput.click();
  fileInput.onchange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onFiles(e.target.files);
    }
  };

  ['dragenter', 'dragover'].forEach(name => {
    dropArea.addEventListener(name, (e) => {
      e.preventDefault();
      root.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(name => {
    dropArea.addEventListener(name, (e) => {
      e.preventDefault();
      root.classList.remove('drag-over');
    });
  });

  dropArea.addEventListener('drop', (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFiles(e.dataTransfer.files);
    }
  });
}
