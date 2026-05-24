const settingsManager = (() => {
  const defaults = {
    format: 'jpeg',
    quality: 85,
    width: null,
    height: null,
    keepRatio: true,
    outputDir: '',
    suffix: '_compressed',
    conflict: 'overwrite',
    stopOnError: false
  };

  let settings = { ...defaults };

  const elements = {
    format: document.getElementById('format'),
    quality: document.getElementById('quality'),
    qualityValue: document.getElementById('qualityValue'),
    width: document.getElementById('width'),
    height: document.getElementById('height'),
    keepRatio: document.getElementById('keepRatio'),
    outputDir: document.getElementById('outputDir'),
    suffix: document.getElementById('suffix'),
    conflict: document.getElementById('conflict'),
    stopOnError: document.getElementById('stopOnError'),
    advancedToggle: document.getElementById('advancedToggle'),
    advancedPanel: document.getElementById('advancedPanel'),
    browseDirBtn: document.getElementById('browseDirBtn')
  };

  function loadFromStorage() {
    try {
      const stored = localStorage.getItem('image-compressor-settings');
      if (stored) {
        settings = { ...defaults, ...JSON.parse(stored) };
      }
    } catch {
      // ignore
    }
  }

  function saveToStorage() {
    try {
      localStorage.setItem('image-compressor-settings', JSON.stringify(settings));
    } catch {
      // ignore
    }
  }

  function syncUI() {
    elements.format.value = settings.format;
    elements.quality.value = settings.quality;
    elements.qualityValue.textContent = settings.quality;
    elements.width.value = settings.width || '';
    elements.height.value = settings.height || '';
    elements.keepRatio.checked = settings.keepRatio;
    elements.outputDir.value = settings.outputDir;
    elements.suffix.value = settings.suffix;
    elements.conflict.value = settings.conflict;
    elements.stopOnError.checked = settings.stopOnError;
  }

  function getSettings() {
    return {
      format: settings.format,
      quality: Number(settings.quality),
      width: settings.width ? Number(settings.width) : null,
      height: settings.height ? Number(settings.height) : null,
      fit: settings.keepRatio ? 'inside' : 'fill',
      outputDir: settings.outputDir || null,
      suffix: settings.suffix || '_compressed',
      conflictStrategy: settings.conflict,
      stopOnError: settings.stopOnError
    };
  }

  elements.format.addEventListener('change', () => {
    settings.format = elements.format.value;
    saveToStorage();
  });

  elements.quality.addEventListener('input', () => {
    settings.quality = elements.quality.value;
    elements.qualityValue.textContent = elements.quality.value;
    saveToStorage();
  });

  elements.width.addEventListener('input', () => {
    settings.width = elements.width.value || null;
    saveToStorage();
  });

  elements.height.addEventListener('input', () => {
    settings.height = elements.height.value || null;
    saveToStorage();
  });

  elements.keepRatio.addEventListener('change', () => {
    settings.keepRatio = elements.keepRatio.checked;
    saveToStorage();
  });

  elements.outputDir.addEventListener('input', () => {
    settings.outputDir = elements.outputDir.value;
    saveToStorage();
  });

  elements.suffix.addEventListener('input', () => {
    settings.suffix = elements.suffix.value;
    saveToStorage();
  });

  elements.conflict.addEventListener('change', () => {
    settings.conflict = elements.conflict.value;
    saveToStorage();
  });

  elements.stopOnError.addEventListener('change', () => {
    settings.stopOnError = elements.stopOnError.checked;
    saveToStorage();
  });

  elements.advancedToggle.addEventListener('click', () => {
    const panel = elements.advancedPanel;
    const toggle = elements.advancedToggle;
    if (panel.style.display === 'none') {
      panel.style.display = '';
      toggle.textContent = '高级设置 ▴';
    } else {
      panel.style.display = 'none';
      toggle.textContent = '高级设置 ▾';
    }
  });

  elements.browseDirBtn.addEventListener('click', async () => {
    const dir = await window.electronAPI.selectOutputDir();
    if (dir) {
      elements.outputDir.value = dir;
      settings.outputDir = dir;
      saveToStorage();
    }
  });

  loadFromStorage();
  syncUI();

  return { getSettings };
})();
