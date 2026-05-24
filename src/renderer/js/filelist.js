const fileList = (() => {
  let files = [];
  let idCounter = 0;

  const tbody = document.getElementById('fileListBody');
  const emptyState = document.getElementById('emptyState');
  const fileCountSpan = document.getElementById('fileCount');

  const STATUS_LABELS = {
    pending: '待处理',
    done: '已完成',
    error: '失败',
    skipped: '已跳过'
  };

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function updateEmptyState() {
    const hasFiles = files.length > 0;
    emptyState.classList.toggle('hidden', hasFiles);
    tbody.parentElement.style.display = hasFiles ? '' : 'none';
    fileCountSpan.textContent = files.length;
  }

  function renderRow(file) {
    const tr = document.createElement('tr');
    tr.setAttribute('data-file-id', file.id);

    tr.innerHTML = `
      <td class="col-index">${file.id}</td>
      <td class="col-preview">
        ${file.objectUrl
          ? `<img class="file-list__thumb" src="${file.objectUrl}" alt="">`
          : `<div class="file-list__thumb" style="display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--text-muted)">IMG</div>`
        }
      </td>
      <td class="col-name" title="${file.path}">${file.name}</td>
      <td class="col-size">${formatBytes(file.size)}</td>
      <td class="col-result" id="result-${file.id}">-</td>
      <td class="col-status" id="status-${file.id}">
        <span class="status-badge status-badge--${file.status}">${STATUS_LABELS[file.status] || file.status}</span>
      </td>
      <td class="col-action">
        <button class="remove-btn" data-action="remove" data-id="${file.id}" title="移除">×</button>
      </td>
    `;

    tr.querySelector('[data-action="remove"]').addEventListener('click', (e) => {
      e.stopPropagation();
      removeFile(file.id);
    });

    return tr;
  }

  function addFiles(fileArray) {
    const existingPaths = new Set(files.map(f => f.path));
    const newFiles = [];

    for (const f of fileArray) {
      const normalizedPath = f.path.replace(/\\/g, '/');
      if (existingPaths.has(normalizedPath)) continue;
      existingPaths.add(normalizedPath);

      idCounter++;
      newFiles.push({
        id: idCounter,
        path: f.path,
        name: f.name,
        size: f.size,
        status: 'pending',
        objectUrl: f.objectUrl || null
      });
    }

    if (newFiles.length > 0) {
      files.push(...newFiles);
      for (const file of newFiles) {
        tbody.appendChild(renderRow(file));
      }
      updateEmptyState();
    }

    return newFiles.length;
  }

  function removeFile(id) {
    const idx = files.findIndex(f => f.id === id);
    if (idx === -1) return;

    const file = files[idx];
    if (file.objectUrl) {
      URL.revokeObjectURL(file.objectUrl);
    }

    files.splice(idx, 1);
    const row = tbody.querySelector(`[data-file-id="${id}"]`);
    if (row) row.remove();
    updateEmptyState();
  }

  function updateStatus(id, status, resultData) {
    const file = files.find(f => f.id === id);
    if (!file) return;

    file.status = status;

    if (resultData) {
      file.compressedSize = resultData.compressedSize;
      file.saved = resultData.saved;
      file.savedPercent = resultData.savedPercent;
      file.outputPath = resultData.outputPath;
    }

    const statusCell = document.getElementById(`status-${id}`);
    const resultCell = document.getElementById(`result-${id}`);
    const actionCell = document.querySelector(`[data-file-id="${id}"] .col-action`);

    if (statusCell) {
      statusCell.innerHTML = `<span class="status-badge status-badge--${status}">${STATUS_LABELS[status] || status}</span>`;
    }

    if (resultCell && resultData) {
      if (status === 'done') {
        resultCell.innerHTML = `${formatBytes(resultData.compressedSize)} <span class="saved-text">(-${Math.round(resultData.savedPercent)}%)</span>`;
      } else if (status === 'skipped') {
        resultCell.textContent = '已跳过';
      } else if (status === 'error') {
        resultCell.textContent = resultData.error || '未知错误';
        resultCell.style.color = 'var(--error)';
      }
    }

    // Add download button for completed files
    if (status === 'done' && resultData && resultData.outputPath && actionCell) {
      const removeBtn = actionCell.querySelector('.remove-btn');
      const downloadBtn = document.createElement('button');
      downloadBtn.className = 'download-btn';
      downloadBtn.title = '下载/另存为';
      downloadBtn.innerHTML = '⬇';
      downloadBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          const savedPath = await window.electronAPI.saveAs(resultData.outputPath);
          if (savedPath) {
            downloadBtn.style.color = 'var(--success)';
            setTimeout(() => { downloadBtn.style.color = ''; }, 1500);
          }
        } catch (err) {
          alert('保存失败: ' + err.message);
        }
      });
      actionCell.insertBefore(downloadBtn, removeBtn);
    }
  }

  function getPendingFiles() {
    return files.filter(f => f.status === 'pending');
  }

  function getFileById(id) {
    return files.find(f => f.id === id);
  }

  function clearCompleted() {
    const toRemove = files.filter(f => f.status === 'done' || f.status === 'skipped');
    for (const file of toRemove) {
      removeFile(file.id);
    }
  }

  function clearAll() {
    for (const file of files) {
      if (file.objectUrl) {
        URL.revokeObjectURL(file.objectUrl);
      }
    }
    files = [];
    tbody.innerHTML = '';
    updateEmptyState();
  }

  function getFileCount() {
    return files.length;
  }

  updateEmptyState();

  return {
    addFiles,
    removeFile,
    updateStatus,
    getPendingFiles,
    getFileById,
    clearCompleted,
    clearAll,
    getFileCount
  };
})();
