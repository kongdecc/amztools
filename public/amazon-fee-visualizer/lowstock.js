const LOWSTOCK_DATE = '2027-02-01';
const LOWSTOCK_RATES = [
  ['小号标准尺寸 · ≤16 盎司', .89, .63, .32],
  ['大号标准尺寸 · ≤3 磅', .97, .70, .36],
  ['大号标准尺寸 · >3～20 磅', 1.11, .87, .47],
  ['小号或中号大件', 1.85, 1.02, .51],
  ['大号或超大号大件', 2.09, 1.15, .57],
  ['小型、中型或大型超大件', 2.90, 1.30, .81],
  ['长型或特殊超大件', 3.50, 1.57, .97],
];

function lowstockRateRows(isNew) {
  if (isNew) return LOWSTOCK_RATES;
  return LOWSTOCK_RATES.slice(0, 5).map(([name, ...rates], index) =>
    [index === 3 ? '小号大件' : index === 4 ? '大号大件' : name, ...rates]);
}

function lowstockHTML() {
  const fields = feeField('lowstock-date', '库存评估日期', {type:'date', value:localTodayISO()})
    + `<div id="lowstock-history" class="grid full-width">
      ${feeField('lowstock-long', '过去 90 天历史供货天数')}
      ${feeField('lowstock-short', '过去 30 天历史供货天数')}</div>
    <div id="lowstock-windows" class="grid full-width">
      ${feeField('lowstock-inventory', '评估日可售 FBA 库存 · 件', {step:1})}
      ${feeField('lowstock-before', '评估前 28 天实际发货 · 件', {step:1})}
      ${feeField('lowstock-after', '评估后 28 天实际发货 · 件', {step:1})}</div>`
    + feeField('lowstock-qty', '计费周发货数量 · 件', {step:1, value:1})
    + feeField('lowstock-exempt', '是否符合豁免', {options:[['no','否'],['yes','是']]})
    + sizeInputFields('lowstock');
  return `<h3>低库存水平费用</h3><p class="card-intro muted">自 2027 年 2 月 1 日起，按库存评估日前后各 28 天的实际发货量计算。</p>
    ${feeForm('lowstock', fields)}
    <h4 class="table-title">每件费率</h4><div id="lowstock-table"></div>
    <details open><summary>计费和豁免条件</summary><p>新规则按 FNSKU 评估。供货天数为评估日可售 FBA 库存 ÷ 对应 28 天日均发货量。两个周期均低于 28 天时按较大值匹配，费用仅适用于评估后第一周的发货件数，约四周后单独入账。</p>
    <p>新专业卖家首件库存收货后 365 天内可豁免。符合 FBA 新品入仓优惠的父商品在首件入库后 120 天内前 200 件可豁免。过去 90 天有至少 70% 库存通过 AWD 自动补货的合格 SKU、过去 7 天发货少于 20 件的商品及食品也可豁免。</p>
    <p>2027 年 1 月 31 日及以前，使用过去 90 天与过去 30 天的历史供货天数，并沿用原尺寸分段。</p>
    <p>示例：评估日有 360 件可售库存，前 28 天发货 560 件，后 28 天发货 420 件，两个周期分别可供货 18 天和 24 天，按 24 天匹配 21 至不足 28 天档。若后 28 天发货 360 件，后周期可供货 28 天，则该周免收。</p></details>`;
}

function lowstockEstimate(values, dimensions, weight) {
  const {date, inventory, before, after, long, short, qty, exempt} = values;
  const isNew = date >= LOWSTOCK_DATE;
  const m = measureForDate(dimensions, weight, isNew ? date : '2027-01-14');
  const rows = lowstockRateRows(isNew);
  const tier = m.section === 'small' ? 0 : m.section === 'large' ? (m.ship <= 3 ? 1 : 2)
    : isNew ? (m.index < 4 ? 3 + Math.floor(m.index / 2) : m.index < 7 ? 5 : 6) : 3 + m.index;
  const daysBefore = isNew ? (before ? inventory * 28 / before : Infinity) : long;
  const daysAfter = isNew ? (after ? inventory * 28 / after : Infinity) : short;
  const days = Math.max(daysBefore, daysAfter);
  const column = days < 14 ? 1 : days < 21 ? 2 : 3;
  const rate = exempt === 'yes' || days >= 28 ? 0 : rows[tier]?.[column] ?? 0;
  return {m, daysBefore, daysAfter, rate, total:roundFee(rate * qty), tier:rows[tier]?.[0]};
}

function initLowstock() {
  const date = document.getElementById('lowstock-date');
  const form = document.getElementById('lowstock-form');
  form.querySelector('.grid').insertAdjacentHTML('beforebegin', unitControlsHTML('lowstock'));
  initUnitControls('lowstock', [1,2,3].map(n => `lowstock-d${n}`), ['lowstock-weight'], () =>
    document.getElementById('lowstock-results').classList.remove('visible'));
  const update = () => {
    const isNew = date.value >= LOWSTOCK_DATE;
    for (const [id, active] of [['lowstock-history', !isNew], ['lowstock-windows', isNew]]) {
      const fields = document.getElementById(id);
      fields.hidden = !active;
      fields.querySelectorAll('input').forEach(input => input.disabled = !active);
    }
    document.getElementById('lowstock-table').innerHTML = feeTable(
      ['商品尺寸 / 重量', '0 ≤ 天数 < 14', '14 ≤ 天数 < 21', '21 ≤ 天数 < 28'],
      lowstockRateRows(isNew).map(([name,...rates]) => [name,...rates.map(fbaMoney)]),
    );
  };
  date.addEventListener('input', update);
  update();
  initFeeForm('lowstock', values => {
    const dimensions = [values.d1,values.d2,values.d3].map(n => unitLength('lowstock',n));
    const weight = unitWeight('lowstock',values.weight);
    if (![weight,...dimensions].every(n => n > 0)) return {error:'商品重量和三个包装尺寸均须大于 0。'};
    const {m, daysBefore, daysAfter, rate, total, tier} = lowstockEstimate(values, dimensions, weight);
    const dayLabel = n => Number.isFinite(n) ? `${fmt(n)} 天` : '该周期无发货';
    return unitResultLine('lowstock', dimensions, m.ship) + feeResult('预计低库存水平费用', fbaMoney(total), tier ?? '该尺寸在此日期的收费范围之外', [
      ['第一周期供货天数',dayLabel(daysBefore)], ['第二周期供货天数',dayLabel(daysAfter)], ['每件费用',fbaMoney(rate)],
    ]);
  });
}
