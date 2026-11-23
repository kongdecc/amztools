export default function VisitorCount() {
  return (
    <div
      data-site-visitor-counter=""
      className="mt-2 text-center text-xs text-gray-400"
      title="按匿名浏览器标识去重统计，每 30 分钟更新；更换设备或清除浏览器数据可能重复计数"
    >
      累计访问人数：<span data-visitor-total="">—</span> 人
    </div>
  )
}
