const { ipcMain, dialog, shell } = require('electron');
const { processImage } = require('./compressor');
const path = require('path');
const fs = require('fs');

const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'tiff', 'bmp', 'svg', 'ico'];

let cancelFlag = false;

function sendComplete(mainWindow, data) {
  mainWindow.webContents.send('compress:complete', data);
}

function registerHandlers(mainWindow) {
  ipcMain.handle('select-files', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '图片文件', extensions: ALLOWED_EXTENSIONS }]
    });

    if (result.canceled) return [];

    return result.filePaths.map((filePath) => ({
      path: filePath,
      name: path.basename(filePath),
      size: fs.statSync(filePath).size
    }));
  });

  ipcMain.handle('select-output-dir', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory']
    });
    if (result.canceled) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('get-file-info', async (_event, filePath) => {
    try {
      const stat = fs.statSync(filePath);
      return { size: stat.size, exists: true };
    } catch {
      return { size: 0, exists: false };
    }
  });

  ipcMain.handle('save-as', async (_event, sourcePath) => {
    const ext = path.extname(sourcePath);
    const baseName = path.basename(sourcePath);
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '保存压缩后的图片',
      defaultPath: baseName,
      filters: [
        { name: '图片文件', extensions: [ext.slice(1)] },
        { name: '所有文件', extensions: ['*'] }
      ]
    });

    if (result.canceled) return null;
    fs.copyFileSync(sourcePath, result.filePath);
    return result.filePath;
  });

  ipcMain.handle('open-folder', async (_event, filePath) => {
    shell.showItemInFolder(filePath);
  });

  ipcMain.handle('compress-images', async (event, items, settings) => {
    cancelFlag = false;

    const results = [];
    let totalSaved = 0;
    const total = items.length;

    for (let i = 0; i < items.length; i++) {
      if (cancelFlag) {
        sendComplete(mainWindow, { cancelled: true, processed: i, total, results });
        return { cancelled: true, processed: i, total, results };
      }

      const item = items[i];
      try {
        const result = await processImage(item.path, settings);
        totalSaved += result.saved || 0;
        results.push({ ...item, ...result, status: result.skipped ? 'skipped' : 'done' });

        mainWindow.webContents.send('compress:progress', {
          current: i + 1,
          total,
          filename: item.name,
          fileId: item.fileId,
          originalSize: result.originalSize,
          compressedSize: result.compressedSize,
          outputPath: result.outputPath,
          saved: result.saved,
          savedPercent: result.savedPercent,
          runningTotalSaved: totalSaved
        });
      } catch (err) {
        results.push({ ...item, status: 'error', error: err.message });

        mainWindow.webContents.send('compress:error', {
          fileId: item.fileId,
          filename: item.name,
          message: err.message
        });

        if (settings.stopOnError) {
          sendComplete(mainWindow, { cancelled: false, processed: i + 1, total, results, totalSaved });
          return { stoppedOnError: true, processed: i + 1, total, results, totalSaved };
        }
      }
    }

    sendComplete(mainWindow, { cancelled: false, processed: total, total, results, totalSaved });
    return { processed: total, total, results, totalSaved };
  });

  ipcMain.on('cancel-compression', () => {
    cancelFlag = true;
  });
}

module.exports = { registerHandlers };
