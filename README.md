# Image Size Compressor

Image Size Compressor is a browser-only web app for compressing one or more images to a target file size. All processing happens locally in the browser, so selected images are not uploaded to a server.

## Features

- Drag or click to upload multiple image files
- Select which uploaded images should be compressed
- Choose JPEG, WebP, or PNG output
- Set the target size with a slider and preset buttons
- Tune quality range, maximum dimensions, and target tolerance
- Keep original dimensions, or allow resizing to reach smaller targets
- Review uploaded and compressed images with thumbnail strips
- Compare compressed results with a before/after slider
- Hover to zoom into comparison details
- View output size, reduction, target delta, and attempt count
- Download all compressed images as a ZIP file under a `compressed/` folder
- Persist compression settings between browser sessions
- Restore compression controls to factory defaults
- Monitor retained app memory and browser heap usage
- Clear generated result memory while keeping uploaded originals available

## Usage

Open `index.html` directly in a browser, or start a local static server in the project directory:

```bash
python3 -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

## How It Works

JPEG and WebP use an iterative quality search to approach the requested target size. If the lowest allowed quality still exceeds the target and dimension locking is off, the app continues by resizing the image.

PNG cannot be quality-tuned through browser Canvas in the same way, so PNG compression mainly relies on resizing to approach the target size.

## Privacy

Images stay in the browser. The app does not include any server upload flow.

---

# 图片大小压缩器

图片大小压缩器是一个纯浏览器运行的图片压缩网页应用，可以把一张或多张图片压缩到目标文件大小。所有处理都在本地浏览器中完成，选择的图片不会上传到服务器。

## 功能

- 支持拖拽或点击上传多张图片
- 可选择需要压缩的已上传图片
- 支持输出 JPEG、WebP 或 PNG
- 可通过滑块和预设按钮设置目标大小
- 可调整质量范围、最大尺寸和目标误差
- 可保留原始尺寸，也可允许缩放以达到更小目标
- 使用缩略图查看已上传图片和压缩结果
- 使用前后对比滑块检查压缩效果
- 鼠标悬停可放大查看细节
- 显示输出大小、压缩比例、目标差值和尝试次数
- 可将所有压缩图片打包下载为 ZIP，并放在 `compressed/` 文件夹下
- 压缩设置会在浏览器会话之间保留
- 可一键恢复出厂默认设置
- 可查看应用保留内存和浏览器 JS 堆内存
- 可清除已生成结果占用的内存，同时保留已上传原图

## 使用方法

可以直接用浏览器打开 `index.html`，也可以在项目目录中启动本地静态服务器：

```bash
python3 -m http.server 8000
```

然后访问：

```text
http://localhost:8000
```

## 工作方式

JPEG 和 WebP 会通过迭代质量搜索尽量接近目标大小。如果最低允许质量仍然超过目标，并且没有锁定原始尺寸，应用会继续缩放图片。

PNG 无法像 JPEG 和 WebP 一样通过浏览器 Canvas 调整质量，因此 PNG 主要依赖缩放来接近目标大小。

## 隐私

图片只保留在浏览器中。应用没有任何上传到服务器的流程。
