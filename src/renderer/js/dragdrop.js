const dragDrop = (() => {
  const dropZone = document.getElementById('dropZone');

  const allowedExtensions = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'tiff', 'bmp', 'svg', 'ico'];

  function isValidFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    return allowedExtensions.includes(ext);
  }

  function handleFiles(fileList) {
    const validFiles = [];
    for (const file of fileList) {
      if (isValidFile(file)) {
        validFiles.push({
          path: file.path,
          name: file.name,
          size: file.size,
          objectUrl: URL.createObjectURL(file)
        });
      }
    }

    if (validFiles.length > 0) {
      fileList.addFiles(validFiles);
    }
  }

  dropZone.addEventListener('click', async () => {
    const files = await window.electronAPI.selectFiles();
    if (files && files.length > 0) {
      fileList.addFiles(files);
    }
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.add('drop-zone--active');
  });

  dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dropZone.contains(e.relatedTarget)) {
      dropZone.classList.remove('drop-zone--active');
    }
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drop-zone--active');

    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  });

  // Prevent default drag behaviors on body
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => e.preventDefault());
})();
