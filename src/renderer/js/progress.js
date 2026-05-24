const progressManager = (() => {
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');
  const compressBtn = document.getElementById('compressBtn');
  const cancelBtn = document.getElementById('cancelBtn');

  let isRunning = false;
  let unsubscribeProgress = null;
  let unsubscribeComplete = null;
  let unsubscribeError = null;

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function setRunning(running) {
    isRunning = running;
    compressBtn.disabled = running;
    cancelBtn.disabled = !running;
    if (!running) {
      progressBar.value = 0;
      progressText.textContent = '就绪';
    }
  }

  async function startCompression() {
    const pendingFiles = fileList.getPendingFiles();
    if (pendingFiles.length === 0) return;

    const settings = settingsManager.getSettings();
    const items = pendingFiles.map(f => ({
      path: f.path,
      name: f.name,
      size: f.size,
      fileId: f.id
    }));

    setRunning(true);

    unsubscribeProgress = window.electronAPI.onProgress((data) => {
      const percent = data.total > 0 ? Math.round((data.current / data.total) * 100) : 0;
      progressBar.value = percent;
      progressText.textContent = `处理中 ${data.current}/${data.total} — ${data.filename}`;

      if (data.fileId != null) {
        const file = fileList.getFileById(items[data.fileId].fileId);
        if (file) {
          fileList.updateStatus(file.id, 'done', {
            compressedSize: data.compressedSize,
            saved: data.saved,
            savedPercent: data.savedPercent,
            outputPath: data.outputPath
          });
        }
      }
    });

    unsubscribeComplete = window.electronAPI.onComplete((data) => {
      if (data.cancelled) {
        progressText.textContent = `已取消（已完成 ${data.processed} 个文件）`;
      } else {
        const savedText = formatBytes(data.totalSaved || 0);
        progressBar.value = 100;
        progressText.textContent = `完成 — ${data.processed} 个文件，共节省 ${savedText}`;
      }
      cleanup();
      setRunning(false);
    });

    unsubscribeError = window.electronAPI.onError((data) => {
      if (data.fileId != null) {
        const item = items[data.fileId];
        if (item) {
          fileList.updateStatus(item.fileId, 'error', { error: data.message });
        }
      }
    });

    await window.electronAPI.compressImages(items, settings);
  }

  function cancelCompression() {
    window.electronAPI.cancelCompression();
    progressText.textContent = '正在取消...';
  }

  function cleanup() {
    if (unsubscribeProgress) { unsubscribeProgress(); unsubscribeProgress = null; }
    if (unsubscribeComplete) { unsubscribeComplete(); unsubscribeComplete = null; }
    if (unsubscribeError) { unsubscribeError(); unsubscribeError = null; }
  }

  compressBtn.addEventListener('click', startCompression);
  cancelBtn.addEventListener('click', cancelCompression);

  return { setRunning };
})();
