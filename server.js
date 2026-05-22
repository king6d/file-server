const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const name = Buffer.from(file.originalname, 'latin1').toString('utf8');
    cb(null, name);
  }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

app.get('/', (req, res) => {
  fs.readdir(UPLOADS_DIR, (err, files) => {
    if (err) return res.status(500).send('读取文件列表失败');
    const fileList = files.map(name => {
      const full = path.join(UPLOADS_DIR, name);
      const stat = fs.statSync(full);
      return { name, size: formatSize(stat.size), mtime: stat.mtime.toLocaleString('zh-CN') };
    });
    res.render('index', { files: fileList });
  });
});

app.get('/upload', (req, res) => {
  res.render('upload', { msg: null });
});

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.render('upload', { msg: '请选择一个文件' });
  res.render('upload', { msg: `上传成功：${req.file.originalname}` });
});

app.get('/download/:filename', (req, res) => {
  const filePath = path.join(UPLOADS_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).send('文件不存在');
  res.download(filePath);
});

app.post('/delete/:filename', (req, res) => {
  const filePath = path.join(UPLOADS_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).send('文件不存在');
  fs.unlinkSync(filePath);
  res.redirect('/');
});

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`文件服务器已启动: http://localhost:${PORT}`);
  console.log(`上传限制: 100MB / 文件`);

  if (process.env.LOCAL_TUNNEL) {
    const localtunnel = require('localtunnel');
    localtunnel({ port: PORT, subdomain: 'wljfile' }).then(tunnel => {
      console.log(`外网地址: ${tunnel.url}`);
    }).catch(() => {});
  }
});
