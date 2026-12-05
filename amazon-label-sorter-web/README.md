# Amazon 箱唛按 SKU 归集工具（网页版）

纯前端静态网页：把多个仓库混排的 Amazon FBA / AWD 标签 PDF，按 SKU 跨仓归集成独立 PDF，并打包 ZIP 下载。

## 隐私设计

- PDF 只在用户浏览器本地读取、识别和生成，不上传服务器。
- 项目中不包含任何测试 PDF、客户名、公司名或货件资料。
- “去掉公司名”会修改 PDF 文字指令，而不是用白色方块遮挡；遇到不支持的编码会停止生成并提示。

## 本地运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
```

构建结果位于 `dist/`。

## 部署到 Vercel

1. 将本文件夹单独推送到 GitHub 仓库（不要把上一级目录的测试 PDF 一起提交）。
2. 在 Vercel 选择 **Add New → Project**，导入该仓库。
3. Framework Preset 选择 **Vite**；Build Command 使用 `npm run build`；Output Directory 使用 `dist`。
4. 点击 Deploy。项目无需环境变量、数据库或后端服务。

## 当前支持

- 多 PDF、多仓库、跨文件按 SKU 归集
- FBA `Single SKU` 模板
- FBA `Mixed SKUs` 混装模板（统一归入 Mixed SKUs 分组）
- AWD `SKU:` 模板
- SEND 100 × 100 mm 成对模板：仅处理奇数页 FBA 箱唛，偶数页货代面单原样保留，紧随对应箱唛输出。按 SKU 归集时整对移动；不归集时保持源文件全部页序。无 SKU 箱唛按源文件保序，下载包包含货代配对明细。
- SEND 完整原版支持按真实 SKU 归集（兼容同一 SKU 跨字体拆分）、去除多段及换行公司名，并兼容“中国”与街道同处一个文字指令的地址精简。
- 可选删除 `FBA:` / `AWD:` 后面及发货地址中的公司名，兼容 `Tj` / `TJ` 编码模板
- 可选精简发货地址，删除姓名及详细地址，仅保留“发货地：中国”
- 可选不按 SKU 归集，按上传源 PDF 分别输出并保持原页序，同时应用其他处理选项
- 可选添加 `Made in China`，会避开因顶部提示下移的 FBA 箱号文字
- 可选按实际标签内容裁剪，并输出 FBA 100 × 100 mm、AWD 100 × 150 mm 热敏纸 PDF；保留原始文字和条码的矢量质量
- 生成每个 SKU 的 PDF、`分组明细.csv` 和使用说明，统一打包 ZIP

加密 PDF、纯扫描图片 PDF 或未知的新模板可能无法识别；请在识别预览中核对页数和 SKU。
