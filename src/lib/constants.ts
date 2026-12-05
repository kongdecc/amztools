
export const DEFAULT_SITE_SETTINGS = {
  siteName: '跨境工具魔方 AmzToolBox',
  siteDescription: '本站不需要注册，所有工具免费使用。',
  aboutContent: '本站不需要注册，所有工具免费使用。',
  copyrightText: '© 2025 跨境工具魔方 AmzToolBox. All rights reserved.',
  privacyPolicy: `特别说明
本站内容无需登录即可访问与使用，我们不主动收集任何可识别个人信息。

服务器仅保留最小化技术日志，用于安全与性能维护，且设有自动清理周期；
若接入第三方统计或广告，仅收集匿名数据并严格遵循其隐私政策，您可在浏览器中关闭相关追踪功能或清除 Cookies；
若您在本站主动提交留言，我们仅保存昵称与留言内容，支持按您的请求删除相关信息。`
}

export const DEFAULT_NAV_ITEMS = [
  { id: 'functionality', label: '功能分类', order: 0, children: [] },
  { id: 'about', label: '关于', href: '/about', order: 1, isExternal: false, active: true },
  { id: 'blog', label: '博客', href: '/blog', order: 2, isExternal: false, active: true },
  { id: 'suggest', label: '提需求', href: '/suggest', order: 3, isExternal: false, active: true },
  { id: 'reward', label: '打赏支持', href: '/reward', order: 4, isExternal: false, active: true }
]

function isFunctionalityNavItem(item: any) {
  const id = String(item?.id || '').trim().toLowerCase()
  const label = String(item?.label || '').trim()
  const href = String(item?.href || '').trim().toLowerCase()
  return id === 'functionality' || label.includes('功能分类') || href === '/functionality'
}

function isRewardNavItem(item: any) {
  const id = String(item?.id || '').trim().toLowerCase()
  const label = String(item?.label || '').trim()
  const href = String(item?.href || '').trim().toLowerCase()
  return (
    id === 'reward' ||
    href === '/reward' ||
    label.includes('打赏') ||
    label.includes('支持打赏') ||
    label.includes('赞赏')
  )
}

export function ensureNavItems(items: any[]) {
  const list = Array.isArray(items) ? items.filter(Boolean) : []
  const byId: Record<string, any> = {}

  for (const item of list) {
    const raw = item as any
    const id = isFunctionalityNavItem(raw)
      ? 'functionality'
      : isRewardNavItem(raw)
        ? 'reward'
        : String(raw?.id || '').trim()
    if (id) byId[id] = item
  }

  for (const def of DEFAULT_NAV_ITEMS) {
    const existing = byId[def.id]
    if (!existing) {
      byId[def.id] = { ...def }
      continue
    }

    const merged = { ...def, ...existing }

    if (def.id === 'functionality') {
      merged.children = Array.isArray(existing.children) ? existing.children : []
      merged.href = undefined
      merged.isExternal = false
      merged.active = true
    } else if (def.id === 'reward') {
      merged.label = def.label
      merged.href = def.href
      merged.isExternal = false
      merged.active = existing.active === false ? false : true
    } else {
      const href = typeof existing.href === 'string' ? existing.href : ''
      if (!href || href === '/adout' || (!Boolean(existing.isExternal) && !href.startsWith('/'))) {
        merged.href = def.href
      }
      merged.isExternal = existing.isExternal === true
      merged.active = existing.active === false ? false : true
    }

    byId[def.id] = merged
  }

  return Object.values(byId).sort((a: any, b: any) => Number(a.order || 0) - Number(b.order || 0))
}

export const DEFAULT_CATEGORIES = [
  { key: 'advertising', label: '广告工具', enabled: true, order: 1 },
  { key: 'keyword-traffic', label: '关键词与流量', enabled: true, order: 2 },
  { key: 'listing-operation', label: 'Listing 运营', enabled: true, order: 3 },
  { key: 'shipping-logistics', label: '发货与物流', enabled: true, order: 4 },
  { key: 'fees-inventory', label: '费用与库存', enabled: true, order: 5 },
  { key: 'image-media', label: '图片与媒体', enabled: true, order: 6 },
  { key: 'text-data', label: '文本与数据', enabled: true, order: 7 },
  { key: 'other', label: '其他工具', enabled: true, order: 8 }
]

export const BLOCKED_TOOL_KEYS = ['invoice-generator']

export const DEFAULT_TOOLS = [
  { key: 'ad-calc', title: '广告竞价计算', desc: '亚马逊广告策略实时出价计算，支持Fixed/Dynamic策略', status: '启用', views: 0, color: 'blue', order: 1, category: 'advertising' },
  { key: 'cpc-compass', title: 'CPC利润测算', desc: '集成FBA费率、佣金计算，精准推导盈亏平衡CPC及ACOS', status: '启用', views: 0, color: 'blue', order: 2, category: 'advertising' },
  { key: 'amazon-ads-analyzer', title: '亚马逊广告分析工具', desc: '可视化分析亚马逊广告报表，支持多维度KPI分析、散点图趋势和搜索词优化建议', status: '启用', views: 0, color: 'blue', order: 3, category: 'advertising', href: '/amazon-ads-analyzer/index.html', isExternal: true },
  { key: 'amazon-bulk-ads-tool', title: '亚马逊广告批量处理工具', desc: '广告 Bulk 表批量创建、导入、更新和导出，纯前端处理不上传数据', status: '启用', views: 0, color: 'blue', order: 3.5, category: 'advertising', href: '/bulk/index.html', isExternal: true },

  { key: 'sqp-lens', title: 'SQP 搜索查询绩效分析', desc: '批量导入 Amazon SQP 品牌或 ASIN 视图 CSV，分析搜索趋势、漏斗份额与关键词运营机会', status: '启用', views: 0, color: 'emerald', order: 101, category: 'keyword-traffic', href: '/sqp/index.html', isExternal: true },
  { key: 'keyword-combiner', title: '关键词组合工具', desc: '多维度关键词组合，支持去重和多种分隔符', status: '启用', views: 0, color: 'blue', order: 102, category: 'keyword-traffic' },
  { key: 'keyword-strategy', title: '关键词策略工具', desc: '分析关键词分布，制定Listing埋词策略', status: '启用', views: 0, color: 'indigo', order: 103, category: 'keyword-traffic' },
  { key: 'search-term-volatility', title: '搜索词波动分析', desc: '对比分析多份CSV报告，快速识别ABA排名、点击份额和转化份额波动较大的搜索词', status: '启用', views: 0, color: 'purple', order: 104, category: 'keyword-traffic' },
  { key: 'natural-traffic-tool', title: '自然流量分析工具', desc: '分析自然流量与广告流量占比，优化流量结构', status: '启用', views: 0, color: 'blue', order: 105, category: 'keyword-traffic' },
  { key: 'amazon-global', title: '亚马逊批量查询', desc: '关键词排名监控与ASIN全球跟卖侦查，支持多站点一键打开', status: '启用', views: 0, color: 'orange', order: 106, category: 'keyword-traffic' },

  { key: 'listing-check', title: 'Listing自检工具（新规）', desc: '标题/五点/ST/长描述合规与关键词埋入检查，含2026标题与商品亮点新规自检', status: '启用', views: 0, color: 'teal', order: 201, category: 'listing-operation' },
  { key: 'forbidden-words', title: '亚马逊文案违禁词检测', desc: '检测亚马逊文案中的违禁词，支持自定义词库和批量替换', status: '启用', views: 0, color: 'red', order: 202, category: 'listing-operation' },
  { key: 'amazon-category-selection-center', title: 'Amazon类目选品管理中心', desc: '聚合 Amazon Browse Tree Guide 分类树、叶子清单和评估进度，辅助类目筛选与选品管理', status: '启用', views: 0, color: 'indigo', order: 203, category: 'listing-operation', href: '/amazon-category-selection-center.html', isExternal: true },
  { key: 'amazon-promotion-stacking', title: '亚马逊促销叠加计算器', desc: '自动计算促销叠加或互斥，基于2025版《各类促销叠加情况》矩阵表逻辑', status: '启用', views: 0, color: 'blue', order: 204, category: 'listing-operation' },
  { key: 'returns-v2', title: '退货报告分析V2', desc: '上传退货报告，原因/趋势/仓库/评论多维分析', status: '启用', views: 0, color: 'red', order: 205, category: 'listing-operation' },
  { key: 'rating-sales-reverse', title: '亚马逊评分销量反推', desc: 'Listing 补单计算 + 销量反推 (支持自定义留评率)', status: '启用', views: 0, color: 'indigo', order: 206, category: 'listing-operation' },

  { key: 'freight-rate-radar', title: '\u5934\u7a0b\u6bd4\u4ef7\u5de5\u5177', desc: '\u4e0a\u4f20\u8d27\u4ee3 Excel \u62a5\u4ef7\u8868\uff0c\u6309 FBA \u4ed3\u5e93\u3001\u91cd\u91cf\u3001\u7a0e\u522b\u548c\u65f6\u6548\u5feb\u901f\u7b5b\u9009\u6700\u4f4e\u5934\u7a0b\u62a5\u4ef7', status: '\u542f\u7528', views: 0, color: 'teal', order: 301, category: 'shipping-logistics', href: '/freight-rate-radar/index.html', isExternal: true },
  { key: 'freight-invoice-studio', title: '货代发票工作台', desc: '维护产品资料与货代模板，支持字段映射、Excel 预览编辑、导出历史和完整备份恢复', status: '启用', views: 0, color: 'indigo', order: 302, category: 'shipping-logistics', href: '/freight-invoice/index.html', isExternal: true },
  { key: 'amazon-label-sorter', title: 'Amazon 箱唛按 SKU 归集工具', desc: '把多个 FBA / AWD 标签 PDF 按 SKU 跨仓归集，生成独立 PDF 并打包下载，全程在浏览器本地处理', status: '启用', views: 0, color: 'orange', order: 303, category: 'shipping-logistics', href: '/amazon-label-sorter/index.html', isExternal: true },
  { key: 'fba-label-editor', title: 'FBA标签编辑器', desc: '在线编辑FBA标签PDF，支持添加文字（如批量添加Made in China）、手动拖拽调整位置和大小，可选择全部页、奇数页或偶数页', status: '启用', views: 0, color: 'red', order: 304, category: 'shipping-logistics' },
  { key: 'fba-warehouses', title: 'FBA仓库查询', desc: '查询FBA仓库地址、邮编等信息，支持国家、地区筛选和偏远地区查询', status: '启用', views: 0, color: 'indigo', order: 305, category: 'shipping-logistics' },

  { key: 'delivery', title: '美国站配送费计算', desc: '按 2025–2027 费率计算美国站 FBA 配送费', status: '启用', views: 0, color: 'orange', order: 401, category: 'fees-inventory' },
  { key: 'amazon-jp-fba-calculator', title: '亚马逊 JP 站点 FBA 配送费计算器', desc: '根据商品尺寸、重量、售价与冷冻附加费规则，估算日本站 FBA 配送费用', status: '启用', views: 0, color: 'orange', order: 402, category: 'fees-inventory' },
  { key: 'amazon-eu-fba-calculator', title: 'Amazon EU FBA 费用计算器', desc: '欧洲站配送费/仓储费/弃置退仓/多站点对比的一体化计算', status: '启用', views: 0, color: 'orange', order: 403, category: 'fees-inventory' },
  { key: 'amazon-fee-visualizer', title: '亚马逊费用可视化查询', desc: '按费用类型查询亚马逊 FBA 配送费、仓储费及其他费用，支持尺寸、重量与计费条件筛选', status: '启用', views: 0, color: 'blue', order: 404, category: 'fees-inventory', href: '/amazon-fee-visualizer/index.html', isExternal: true },
  { key: 'storage-fee-calc', title: '亚马逊 FBA 全能仓储费计算器', desc: '集成月度仓储费、利用率附加费及超龄库存附加费（含2026新规）', status: '启用', views: 0, color: 'blue', order: 405, category: 'fees-inventory' },
  { key: 'storage-fee-analyzer', title: '仓储费用分析工具', desc: '导入 Amazon 月度仓储费报告，分析多月费用、商品成本、仓库分布，并支持 SKU 映射与本地备份', status: '启用', views: 0, color: 'emerald', order: 405.5, category: 'fees-inventory', href: '/storage-fee-analyzer/index.html', isExternal: true, uploadedAt: '2026-10-27' },
  { key: 'max-reserve-fee', title: '白嫖库容的最高预留费计算工具', desc: '根据销售额预估和库容申请计划，计算出不亏本的最高预留费单价', status: '启用', views: 0, color: 'emerald', order: 406, category: 'fees-inventory' },

  { key: 'unit', title: '单位换算', desc: '长度、重量、体积等多维度单位快速换算', status: '启用', views: 0, color: 'emerald', order: 610, category: 'text-data' },

  { key: 'image-compression', title: '图片压缩与格式转换', desc: '批量压缩、格式转换，本地处理不上传服务器', status: '启用', views: 0, color: 'blue', order: 501, category: 'image-media' },
  { key: 'image-resizer', title: '图片尺寸修改工具', desc: '批量修改图片尺寸、格式转换和压缩，支持JPEG/PNG/GIF', status: '启用', views: 0, color: 'indigo', order: 502, category: 'image-media' },
  { key: 'image-info-viewer', title: '批量图片信息查看器', desc: '批量查看图片尺寸、清晰度、设备、作者、拍摄参数和完整 EXIF 元数据', status: '启用', views: 0, color: 'indigo', order: 503, category: 'image-media' },

  { key: 'word-count', title: '词频统计', desc: '分析英文文本，统计单词出现频率和字符数', status: '启用', views: 0, color: 'sky', order: 601, category: 'text-data' },
  { key: 'editor', title: '可视化编辑器', desc: '所见即所得的HTML编辑器，支持一键复制源码', status: '启用', views: 0, color: 'fuchsia', order: 602, category: 'text-data' },
  { key: 'case', title: '大小写转换', desc: '文本大小写一键转换，支持首字母大写', status: '启用', views: 0, color: 'violet', order: 603, category: 'text-data' },
  { key: 'char-count', title: '字符统计', desc: '统计字符并提供清理复制等操作', status: '启用', views: 0, color: 'rose', order: 604, category: 'text-data' },
  { key: 'text-compare', title: '文本比较工具', desc: '对比两个文本的差异，显示新增、删除和修改内容，支持详细统计分析', status: '启用', views: 0, color: 'green', order: 605, category: 'text-data' },
  { key: 'duplicate-remover', title: '去除重复文本工具', desc: '智能去重，多种模式，支持按行、空格、逗号等分隔符，支持排序和过滤', status: '启用', views: 0, color: 'purple', order: 606, category: 'text-data' },
  { key: 'content-filter', title: '英文文本过滤工具', desc: '智能筛选和删除英文文本中的介词、连词、冠词等无实际意义的词汇', status: '启用', views: 0, color: 'teal', order: 607, category: 'text-data' },
  { key: 'pinyin-converter', title: '汉字转拼音', desc: '支持声调/无声调拼音转换，拼音对照，语音朗读', status: '启用', views: 0, color: 'blue', order: 608, category: 'text-data' },

  { key: 'carton-calc-advanced', title: '外箱装箱计算器', desc: '支持 6 种朝向 + 单层补洞混合摆放，估算更接近实际装箱结果', status: '启用', views: 0, color: 'orange', order: 306, category: 'shipping-logistics' },
  { key: 'partner-equity-calculator', title: '合伙人权益计算器', desc: '支持2人/3人合伙模式，自动计算资金股/人力股比例及股权价值，支持Excel导出和打印', status: '启用', views: 0, color: 'teal', order: 31, category: 'other' },
  { key: 'sales-calc', title: '亚马逊销售额计算', desc: '智能计算亚马逊销售报表总金额，自动匹配历史汇率，支持多文件批量处理', status: '启用', views: 0, color: 'indigo', order: 207, category: 'listing-operation' },
  { key: 'amazon-sales-dashboard', title: '亚马逊销售数据可视化看板', desc: '导入 CSV 或 XLSX 销售报告，分析销售趋势、商品表现、地区结构、月度变化与原始明细', status: '启用', views: 0, color: 'blue', order: 208, category: 'listing-operation', href: '/amazon-sales-dashboard/index.html', isExternal: true },
  { key: 'txt-excel-batch-converter', title: 'TXT 与 Excel 双向批量转换', desc: '支持多个 TXT 批量转 Excel，也支持多个 Excel / XLS / CSV 批量转 TXT，本地处理并支持 ZIP 下载', status: '启用', views: 0, color: 'blue', order: 609, category: 'text-data' },
  { key: 'certification-directory', title: '跨境认证大全', desc: '汇总美国、欧盟、日本、澳洲及全球常见跨境认证，支持按地区、类型和关键词快速检索', status: '启用', views: 0, color: 'teal', order: 32.8, category: 'other' },
  { key: 'image-to-pdf-batch', title: '批量图片转 PDF', desc: '批量导入图片并合并导出 PDF，支持排序、页边距、页面方向和适配方式设置', status: '启用', views: 0, color: 'blue', order: 504, category: 'image-media' },
  { key: 'pdf-image-watermark-redaction', title: 'PDF / 图片 水印与打码工具', desc: '支持 PDF 与图片实时预览、水印叠加、拖拽框选打码、马赛克/模糊/遮挡和导出处理后的文件', status: '启用', views: 0, color: 'violet', order: 505, category: 'image-media' },
  { key: 'image-label-adder', title: '图片/视频标签添加工具', desc: '批量为 JPG / JPEG / PNG 图片及 MP4 / MOV 视频写入 contains-synthetic-performer 标签，视频无需转码，本地处理不上传', status: '启用', views: 0, color: 'blue', order: 506, category: 'image-media', href: '/image-label-adder.html', isExternal: true },
  { key: 'avif-image-converter', title: 'AVIF 图片格式转换工具', desc: '批量将 AVIF 图片转换为 PNG、JPEG 或 WebP，支持质量调节，全部在浏览器本地完成', status: '启用', views: 0, color: 'indigo', order: 507, category: 'image-media', href: '/avif-image-converter.html', isExternal: true },
  { key: 'image-batch-renamer', title: '图片批量重命名工具', desc: '批量导入图片后按关键词随机/顺序命名，支持手动编辑名称并下载重命名 ZIP', status: '启用', views: 0, color: 'indigo', order: 508, category: 'image-media' },

  { key: 'marketing-calendar-2026', title: '2026年电商营销日历', desc: '查看全年重点营销节点、节日大促和选品运营节奏安排', status: '启用', views: 0, color: 'indigo', order: 701, category: 'other', href: '/marketing-calendar.html', isExternal: true },
  { key: 'marketing-calendar-summary-2026', title: '2026年亚马逊全球营销日历', desc: '快速查看亚马逊全球站点营销节点与活动节奏汇总', status: '启用', views: 0, color: 'blue', order: 702, category: 'other', href: '/marketing-calendar-summary.html', isExternal: true },
  { key: 'china-industry-belts-entry', title: '中国产业带', desc: '查看中国产业带分布信息，便于选品、找供应链和货源调研', status: '启用', views: 0, color: 'orange', order: 703, category: 'other', href: '/china-industry-belts.html', isExternal: true },
  { key: 'cpsc-efiling-screening-tool-entry', title: 'CPSC 合规与 eFiling 筛查工具', desc: '根据品类、年龄段、材料和申报场景快速筛查 CPSC 与 eFiling 相关要求，辅助美国站合规判断', status: '启用', views: 0, color: 'red', order: 704, category: 'other', href: '/cpsc_efiling_screening_tool.html', isExternal: true }
]
