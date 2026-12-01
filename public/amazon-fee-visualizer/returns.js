const RETURN_STANDARD_RATES = {
  apparel: {
    small: [1.65,1.65,1.75,1.75,1.85,1.85,1.95,1.95],
    large: [2.04,2.12,2.19,2.27,2.62,2.62,2.98,2.98,3.33,3.33,3.69,3.69,3.89],
  },
  other: {
    small: [1.78,1.84,1.90,1.96,2.02,2.08,2.14,2.21],
    large: [2.36,2.70,3.05,3.39,3.70,4.01,4.32,4.63,4.66,4.68,4.71,4.73,5.00],
  },
};
const RETURN_BULKY_RATES = [[6.74,1,.32],[26.33,1,.38],[40.12,51,.75],[52.45,71,.75],[157.35,151,.19]];
const RETURN_THRESHOLDS = {
  printer:6, amazon:11.3, explore:4.8, automotive:9.1, baby:9.3, bags:12.8,
  power:7.1, beauty:5.5, business:6, appliances:12.6, computers:11.4,
  electronics:11.2, accessories:8.8, other:4.8, eyewear:12.1, art:5.6,
  largeAppliances:11.9, furniture:9.6, gifts:4.8, grocery:2.9, home:8.1,
  jewelry:10.8, garden:7.7, mowers:9.5, mattresses:9.3, media:5.1, music:9.2,
  office:4.4, pet:10.2, sports:8.7, tires:8.7, tools:8.7, toys:4.7,
  consoles:10.7, games:6.5, watch:12,
};

function returnChargeableUnits(shipped, returned, threshold, exempt) {
  if (shipped < 25) return 0;
  const allowed = Math.floor(shipped * threshold / 100 + 1e-9);
  return Math.max(0, returned - allowed - exempt);
}

function returnsRate(m, apparel, isNew) {
  if (m.section === 'bulky') {
    const group = isNew ? [0,0,0,0,1,2,3,3,3,4][m.index] : Math.max(0, m.index - 1);
    const [base, first, increment] = RETURN_BULKY_RATES[group];
    return roundFee(base + Math.max(0, Math.ceil(m.ship - first - 1e-9)) * increment);
  }
  const base = RETURN_STANDARD_RATES[apparel ? 'apparel' : 'other'][m.section][m.index];
  if (m.section !== 'large' || m.index !== 12) return base;
  return roundFee(base + Math.ceil((m.ship - 3) * (apparel ? 2 : 4) - 1e-9) * (apparel ? .10 : .05));
}

function returnsRateTable() {
  const {apparel, other} = RETURN_STANDARD_RATES;
  const rows = [
    ...FBA_SMALL_LABELS.map((range,i) => ['小号标准尺寸',range,fbaMoney(apparel.small[i]),fbaMoney(other.small[i])]),
    ...FBA_LARGE_LABELS.slice(0,-1).map((range,i) => ['大号标准尺寸',range,fbaMoney(apparel.large[i]),fbaMoney(other.large[i])]),
    ['大号标准尺寸','>3～20 磅', '$3.89 + 超出首重 3 磅每半磅 $0.10', '$5.00 + 超出首重 3 磅每 4 盎司 $0.05'],
  ];
  const groups = ['四个大件分段','小型超大件','中型超大件','大型、长型及轻型特殊超大件','重型特殊超大件'];
  RETURN_BULKY_RATES.forEach(([base, first, increment], index) => {
    const fee = `${fbaMoney(base)} + 超出首重 ${first} 磅每磅 ${fbaMoney(increment)}`;
    rows.push([groups[index], ['≤50 磅','≤50 磅','≤70 磅','≤150 磅','>150 磅'][index], fee, fee]);
  });
  return feeTable(['2027 尺寸分段','发货重量','服装和鞋靴 / 件','其他商品 / 超阈值退货件'], rows);
}

function returnsHTML() {
  const categories = [['custom','手动输入'], ...Object.entries(RETURN_THRESHOLDS).map(
    ([key, threshold]) => [key,`${REFERRAL_RATES[key]?.[0] ?? 'Amazon Explore'} · ${threshold}%`],
  )];
  const fields = feeField('returns-date', '商品发货日期', {type:'date', value:localTodayISO()})
    + feeField('returns-type', '商品类别', {options:[['apparel','服装和鞋靴'],['other','其他商品']]})
    + feeField('returns-returned', '退回件数 · 件', {step:1})
    + feeField('returns-exempt', '确认可豁免的计费退货 · 件', {step:1, value:0})
    + `<div class="grid full-width" id="returns-threshold-fields">
    ${feeField('returns-shipped','发货当月已发货 · 件',{min:1, step:1})}
    ${feeField('returns-category','费用分类 · 参考阈值',{options:categories})}
    ${feeField('returns-threshold','卖家平台适用退货率阈值 · %')}</div>`
    + sizeInputFields('returns');
  return `<h3>FBA 退货处理费</h3><p class="card-intro muted">按发货日期选择尺寸规则，再按计费退货件数估算处理费。</p>
    ${feeForm('returns',fields)}<details open><summary>生效日期、计费与豁免</summary>
    <p>服装和鞋靴逐件收费，2027 年 1 月 15 日起使用新尺寸分段。其他商品自 2027 年 2 月 1 日起使用新分段，且只对超过分类退货率阈值的退货件收费。发货月及其后两个月的退货归入发货月。</p>
    <p>其他商品当月发货少于 25 件时豁免。计算时将发货件数乘以阈值后向下取整，作为未超出阈值的件数。符合新品入仓优惠的退货也可能豁免。参考阈值可能按季度调整，可按卖家平台 FBA 退货页面的实际阈值修改。</p></details>
    <details><summary>2027 退货处理每件费率</summary>${returnsRateTable()}</details>
    <details><summary>其他商品的分类退货率阈值</summary><p>以下为当前参考阈值。计算器允许将其改成账单适用的阈值。</p>
      ${feeTable(['费用分类','退货率阈值'],categories.slice(1).map(([key]) => [REFERRAL_RATES[key]?.[0] ?? 'Amazon Explore',`${RETURN_THRESHOLDS[key]}%`]))}</details>`;
}

function initReturns() {
  document.querySelector('#returns-form > .grid').insertAdjacentHTML('beforebegin', unitControlsHTML('returns'));
  initUnitControls('returns', [1,2,3].map(n => `returns-d${n}`), ['returns-weight'], () =>
    document.getElementById('returns-results').classList.remove('visible'));
  const type = document.getElementById('returns-type');
  const thresholds = document.getElementById('returns-threshold-fields');
  document.getElementById('returns-category').addEventListener('change', event => {
    document.getElementById('returns-threshold').value = RETURN_THRESHOLDS[event.target.value] ?? '';
  });
  const update = () => {
    thresholds.hidden = type.value === 'apparel';
    thresholds.querySelectorAll('input').forEach(input => input.disabled = thresholds.hidden);
  };
  type.addEventListener('input',update);
  update();
  initFeeForm('returns', values => {
    const apparel = values.type === 'apparel';
    const isNew = values.date >= (apparel ? SIZE_2027_DATE : '2027-02-01');
    const dimensions = [values.d1,values.d2,values.d3].map(n => unitLength('returns',n));
    const weight = unitWeight('returns',values.weight);
    if (![weight,...dimensions].every(n => n > 0)) return {error:'商品重量和三个包装尺寸均须大于 0。'};
    if (values.exempt > values.returned || !apparel && (values.returned > values.shipped || values.threshold > 100)) {
      return {error:'请检查退货件数、豁免件数和退货率阈值。'};
    }
    const rulesDate = isNew ? SIZE_2027_DATE : '2027-01-14';
    const m = measureForDate(dimensions, weight, rulesDate);
    if (m.ambiguous) return {error:'此商品的体积重量超过 150 磅，请在卖家平台确认旧版适用费率。'};
    const qty = apparel ? Math.max(0, values.returned - values.exempt) :
      returnChargeableUnits(values.shipped, values.returned, values.threshold, values.exempt);
    const rate = returnsRate(m, apparel, isNew);
    return unitResultLine('returns',dimensions,m.ship) + feeResult('预计 FBA 退货处理费',fbaMoney(roundFee(qty * rate)),sizeTierName(m,rulesDate),[
      ['预计收费件数',`${qty} 件`],['每件费用',fbaMoney(rate)],
    ]);
  });
}
