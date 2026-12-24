function doGet() {
  return jsonOut({ ok: true, service: 'StudyGrid PDF Uploader' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut({ ok: false, error: 'Empty request body' });
    }
    var data = JSON.parse(e.postData.contents);

    if (data.action === 'delete') {
      if (data.fileId) {
        DriveApp.getFileById(data.fileId).setTrashed(true);
      }
      return jsonOut({ ok: true });
    }

    if (!data.base64 || !data.fileName) {
      return jsonOut({ ok: false, error: 'Missing file data or filename' });
    }

    var rootFolder = getOrCreateSubFolder(DriveApp.getRootFolder(), 'StudyGrid PDFs');
    var teamFolder = getOrCreateSubFolder(rootFolder, sanitizeName(data.teamCode || 'TEAM'));
    var subjFolder = getOrCreateSubFolder(teamFolder, sanitizeName(data.subjectCode || 'GENERAL'));

    var bytes = Utilities.base64Decode(data.base64);
    var safeName = String(data.fileName).replace(/[\\/:*?"<>|]/g, '_');
    var blob = Utilities.newBlob(bytes, 'application/pdf', safeName);
    var file = subjFolder.createFile(blob);

    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    var fileId = file.getId();

    return jsonOut({
      ok: true,
      fileId: fileId,
      fileName: file.getName(),
      fileSize: file.getSize(),
      previewUrl: 'https://drive.google.com/file/d/' + fileId + '/preview',
      viewUrl: 'https://drive.google.com/file/d/' + fileId + '/view',
      downloadUrl: 'https://drive.google.com/uc?export=download&id=' + fileId
    });
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function getOrCreateSubFolder(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function sanitizeName(str) {
  return String(str).replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'Folder';
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
