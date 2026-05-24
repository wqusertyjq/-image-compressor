const app = (() => {
  const compressBtn = document.getElementById('compressBtn');
  const clearDoneBtn = document.getElementById('clearDoneBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');

  function updateCompressButton() {
    const pendingCount = fileList.getPendingFiles().length;
    compressBtn.disabled = pendingCount === 0;
  }

  // Watch for file list changes to update button state
  const originalAdd = fileList.addFiles.bind(fileList);
  fileList.addFiles = function (...args) {
    const result = originalAdd(...args);
    updateCompressButton();
    return result;
  };

  const originalRemove = fileList.removeFile.bind(fileList);
  fileList.removeFile = function (...args) {
    originalRemove(...args);
    updateCompressButton();
  };

  const originalClearAll = fileList.clearAll.bind(fileList);
  fileList.clearAll = function (...args) {
    originalClearAll(...args);
    updateCompressButton();
  };

  const originalClearCompleted = fileList.clearCompleted.bind(fileList);
  fileList.clearCompleted = function (...args) {
    originalClearCompleted(...args);
    updateCompressButton();
  };

  clearDoneBtn.addEventListener('click', () => {
    fileList.clearCompleted();
  });

  clearAllBtn.addEventListener('click', () => {
    if (fileList.getFileCount() > 0) {
      fileList.clearAll();
    }
  });

  updateCompressButton();
})();
