'use client';
import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { addFbaLabelText, isLabelPage, type LabelSettings, type PageLabels, type PageParity, type PageSelection } from '@/lib/fba-label-editor';
import { Upload, ChevronLeft, ChevronRight, Download, Loader2, RotateCcw, FileText } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const createLabels = (): PageLabels => ({
  odd: { text: 'Made in China', fontSize: 10, x: 40, y: 80 },
  even: { text: 'Made in China', fontSize: 10, x: 40, y: 80 },
});

function LabelPagePreview({ pdf, pageNumber, scale, label, enabled, onChange }: {
  pdf: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  label: LabelSettings;
  enabled: boolean;
  onChange: (changes: Partial<LabelSettings>) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ clientX: number; clientY: number; x: number; y: number } | null>(null);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [isRendering, setIsRendering] = useState(true);
  const [renderError, setRenderError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let task: pdfjsLib.RenderTask | undefined;
    const render = async () => {
      setIsRendering(true);
      setRenderError('');
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('无法创建页面画布');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        setPageSize({ width: viewport.width, height: viewport.height });
        task = page.render({ canvasContext: context, canvas, viewport });
        await task.promise;
      } catch (error) {
        if (!cancelled) setRenderError(error instanceof Error ? error.message : '页面预览失败');
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    };
    void render();
    return () => { cancelled = true; task?.cancel(); };
  }, [pdf, pageNumber, scale]);

  const stopDragging = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <div className="overflow-auto bg-gray-100 p-4 text-center">
      {isRendering && <p className="text-sm text-gray-500 mb-2" role="status">正在加载第 {pageNumber} 页…</p>}
      {renderError && <p className="text-sm text-red-600 mb-2" role="alert">{renderError}</p>}
      <div className="inline-block relative bg-white shadow-md text-left align-top" style={{ width: pageSize.width, height: pageSize.height }}>
        <canvas ref={canvasRef} className="block w-full h-full" />
        {enabled && !isRendering && !renderError && label.text && (
          <div
            data-label-overlay="true"
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              dragRef.current = { clientX: event.clientX, clientY: event.clientY, x: label.x, y: label.y };
              setIsDragging(true);
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!drag) return;
              const maxX = Math.max(0, (pageSize.width - event.currentTarget.offsetWidth) / scale);
              const maxY = Math.max(0, (pageSize.height - event.currentTarget.offsetHeight) / scale);
              onChange({
                x: Math.max(0, Math.min(maxX, drag.x + (event.clientX - drag.clientX) / scale)),
                y: Math.max(0, Math.min(maxY, drag.y + (event.clientY - drag.clientY) / scale)),
              });
            }}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onLostPointerCapture={() => { dragRef.current = null; setIsDragging(false); }}
            className={`absolute outline-2 outline-dashed outline-red-600 outline-offset-2 whitespace-nowrap leading-none select-none font-bold text-black font-sans ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{ left: label.x * scale, top: label.y * scale, fontSize: label.fontSize * scale, touchAction: 'none' }}
            title="拖动文字调整此类页面的添加位置"
          >{label.text}</div>
        )}
      </div>
      {pageSize.width > 0 && <p className="text-xs text-gray-500 mt-3">页面尺寸：{Math.round(pageSize.width / scale * 0.3527)} × {Math.round(pageSize.height / scale * 0.3527)} mm</p>}
    </div>
  );
}

const FBALabelEditor = () => {
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [rawPdfBytes, setRawPdfBytes] = useState<ArrayBuffer | null>(null);
  const [pairStart, setPairStart] = useState(1);
  const [currentScale, setCurrentScale] = useState(1.2);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pageSelection, setPageSelection] = useState<PageSelection>('all');
  const [labels, setLabels] = useState<PageLabels>(createLabels);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const totalPages = pdf?.numPages ?? 0;
  const selectedPageCount = pageSelection === 'all' ? totalPages
    : pageSelection === 'odd' ? Math.ceil(totalPages / 2) : Math.floor(totalPages / 2);

  const updateLabel = (parity: PageParity, changes: Partial<LabelSettings>) => {
    setLabels(previous => ({ ...previous, [parity]: { ...previous[parity], ...changes } }));
  };

  const handleReset = () => {
    setPdf(null);
    setRawPdfBytes(null);
    setPairStart(1);
    setCurrentScale(1.2);
    setLabels(createLabels());
    setPageSelection('all');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      const buffer = await file.arrayBuffer();
      const loaded = await pdfjsLib.getDocument({
        data: buffer.slice(0),
        cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
        cMapPacked: true,
      }).promise;
      setRawPdfBytes(buffer);
      setPdf(loaded);
      setPairStart(1);
    } catch (error) {
      alert('加载失败：' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async () => {
    if (!rawPdfBytes || selectedPageCount === 0) return;
    setIsProcessing(true);
    try {
      const bytes = await addFbaLabelText(rawPdfBytes, { labels, pageSelection });
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `FBA_Processed_${Date.now()}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      alert('保存失败：' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3 shadow-sm">
        <div className="p-2 bg-red-50 rounded-lg"><FileText className="w-6 h-6 text-red-600" /></div>
        <div>
          <h1 className="text-xl font-bold text-gray-800">FBA 标签编辑器</h1>
          <p className="text-sm text-gray-500">奇数页与偶数页分别设置文字、字号和位置，双页预览后批量应用</p>
        </div>
      </div>
      <div className="bg-white border-b border-gray-200 p-3 shadow-sm">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-center gap-5">
          <button onClick={() => fileInputRef.current?.click()} disabled={isProcessing} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold text-sm flex items-center gap-2 disabled:opacity-50"><Upload size={18} />上传 PDF</button>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="application/pdf" className="hidden" disabled={isProcessing} />
          <div className="flex flex-col gap-1">
            <label htmlFor="fba-page-selection" className="text-xs font-bold text-gray-500">添加范围</label>
            <select id="fba-page-selection" value={pageSelection} onChange={(event) => setPageSelection(event.target.value as PageSelection)} disabled={isProcessing} className="border border-gray-300 rounded px-2 py-1 text-sm bg-white">
              <option value="all">全部页（奇偶页分别应用各自设置）</option>
              <option value="odd">仅奇数页（1、3、5…）</option>
              <option value="even">仅偶数页（2、4、6…）</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="fba-zoom" className="text-xs font-bold text-gray-500">视图缩放：{Math.round(currentScale * 100)}%</label>
            <input id="fba-zoom" type="range" min="0.5" max="2" step="0.1" value={currentScale} onChange={(event) => setCurrentScale(Number(event.target.value))} className="w-32 accent-blue-600" />
          </div>
          <button onClick={handleDownload} disabled={!rawPdfBytes || isProcessing || selectedPageCount === 0} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 px-6 rounded-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}下载 PDF
          </button>
        </div>
        {pdf && (
          <div className="text-xs text-gray-500 mt-3 flex flex-wrap items-center justify-center gap-4">
            <span role="status">{selectedPageCount === 0 ? '当前文件没有偶数页，请选择其他添加范围' : `添加范围共 ${selectedPageCount} 页，页码从 1 开始`}</span>
            <button onClick={handleReset} disabled={isProcessing} className="text-red-600 border border-gray-200 px-3 py-1 rounded-md flex items-center gap-1 disabled:opacity-50"><RotateCcw size={12} />重置</button>
            <div className="flex items-center border border-gray-200 rounded-md overflow-hidden">
              <button onClick={() => setPairStart(page => Math.max(1, page - 2))} disabled={pairStart <= 1} aria-label="上一组页面" className="px-2 py-1 disabled:opacity-30"><ChevronLeft size={14} /></button>
              <span className="px-3">第 {pairStart}{pairStart < totalPages ? `–${pairStart + 1}` : ''} 页 / 共 {totalPages} 页</span>
              <button onClick={() => setPairStart(page => page + 2)} disabled={pairStart + 1 >= totalPages} aria-label="下一组页面" className="px-2 py-1 disabled:opacity-30"><ChevronRight size={14} /></button>
            </div>
          </div>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-auto p-4 bg-gray-100">
        {!pdf ? (
          <div className="mt-20 text-center text-gray-400"><div className="text-6xl mb-4">📄</div><p className="text-xl">请上传 FBA 标签文件</p></div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 max-w-[1800px] mx-auto">
            {(['odd', 'even'] as const).map((parity, index) => {
              const pageNumber = pairStart + index;
              const exists = pageNumber <= totalPages;
              const enabled = isLabelPage(pageNumber, pageSelection);
              const title = parity === 'odd' ? '奇数页' : '偶数页';
              return (
                <section key={parity} aria-label={`${title}编辑与预览`} className="min-w-0 bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                  <div className="p-4 border-b border-gray-200">
                    <h2 className="font-bold text-gray-800">{title}{exists ? ` · 第 ${pageNumber} 页` : ''}</h2>
                    <p className="text-xs text-gray-500 mt-1">{enabled ? `此设置应用到${parity === 'odd' ? '第 1、3、5… 页' : '第 2、4、6… 页'}，拖动文字调整位置` : '当前添加范围未包含此类页面'}</p>
                    <div className="flex flex-wrap items-end gap-3 mt-3">
                      <div className="flex-1 min-w-40">
                        <label htmlFor={`fba-${parity}-text`} className="block text-xs text-gray-500 mb-1">{title}文字</label>
                        <input id={`fba-${parity}-text`} type="text" value={labels[parity].text} onChange={(event) => updateLabel(parity, { text: event.target.value })} disabled={!exists || !enabled || isProcessing} placeholder="输入文字…" className="w-full border border-gray-300 rounded px-2 py-1 text-sm disabled:bg-gray-100" />
                      </div>
                      <div>
                        <label htmlFor={`fba-${parity}-font-size`} className="block text-xs text-gray-500 mb-1">字号</label>
                        <input id={`fba-${parity}-font-size`} type="number" min="1" max="200" value={labels[parity].fontSize} onChange={(event) => updateLabel(parity, { fontSize: Math.max(1, Math.min(200, Number(event.target.value) || 1)) })} disabled={!exists || !enabled || isProcessing} className="w-20 border border-gray-300 rounded px-2 py-1 text-sm disabled:bg-gray-100" />
                      </div>
                    </div>
                  </div>
                  {exists ? <LabelPagePreview pdf={pdf} pageNumber={pageNumber} scale={currentScale} label={labels[parity]} enabled={enabled} onChange={(changes) => updateLabel(parity, changes)} />
                    : <div className="p-16 text-center text-sm text-gray-400">此页组没有{title}</div>}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FBALabelEditor;
