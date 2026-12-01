// https://sellercentral.amazon.com/gp/help/external/GG5KW835AHDJCH8W
const SIZE_2027_DATE = '2027-01-15';
const SIZE_2027_TIERS = [
  ['小号大件', 50, 28, 24, 20, 130],
  ['中号大件', 50, 37, 28, 20, 130],
  ['大号大件', 50, 52, 28, 28, 130],
  ['超大号大件', 50, 59, 33, 33, 130],
  ['小型超大件', 50, 72, Infinity, Infinity, 130],
  ['中型超大件', 70, 78, Infinity, Infinity, 130],
  ['大型超大件', 150, 96, Infinity, Infinity, 130],
  ['长型超大件', 150, 108, Infinity, Infinity, 165],
  ['轻型特殊超大件', 150, Infinity, Infinity, Infinity, Infinity],
  ['重型特殊超大件', Infinity, Infinity, Infinity, Infinity, Infinity],
];

function measureForDate(dimensions, actual, date, dimOverride = NaN) {
  const m = fbaMeasure(dimensions, actual, dimOverride);
  if (date < SIZE_2027_DATE || m.section !== 'bulky') return m;

  const weight = Math.max(actual, m.bulkyDim);
  const index = SIZE_2027_TIERS.findIndex(([, maxWeight, L, M, S, lengthGirth]) =>
    weight <= maxWeight && m.L <= L && m.M <= M && m.S <= S && m.lengthGirth <= lengthGirth);
  return {
    ...m,
    index,
    ship: index === 9 ? actual : weight,
    special: false,
    ambiguous: false,
    flat: index >= 4 && m.S < 4 && m.M >= 25,
    overhang: index >= 4 && m.M > 43,
  };
}

function sizeTierName(m, date) {
  if (m.section === 'small') return '小号标准尺寸';
  if (m.section === 'large') return '大号标准尺寸';
  return date >= SIZE_2027_DATE ? SIZE_2027_TIERS[m.index][0] : FBA_BULKY_LABELS[m.index];
}

function sizeInputFields(prefix) {
  return `<div class="field"><label for="${prefix}-weight">带包装商品重量 · 磅</label><input id="${prefix}-weight" type="number" min="0" step="any" placeholder="例如 1.8"></div>
    ${[1, 2, 3].map(n => `<div class="field"><label for="${prefix}-d${n}">包装尺寸 ${n} · 英寸</label><input id="${prefix}-d${n}" type="number" min="0" step="any" placeholder="英寸"></div>`).join('')}`;
}

function sizeRulesTable() {
  const rows = [
    ['小号标准尺寸', '16 盎司', 15, 12, .75, '—'],
    ['大号标准尺寸', 20, 18, 14, 8, '—'],
    ...SIZE_2027_TIERS,
  ];
  return feeTable(
    ['2027 尺寸分段', '发货重量上限', '最长边 · 英寸', '次长边 · 英寸', '最短边 · 英寸', '长度加围长 · 英寸'],
    rows.map(([name, weight, ...dimensions], index) => [
      name,
      index === rows.length - 1 ? '>150 磅' : typeof weight === 'number' ? `${weight} 磅` : weight,
      ...dimensions.map(limit => limit === Infinity ? '—' : limit),
    ]),
  );
}

function sizeHTML() {
  const fields = feeField('size-date','适用日期',{type:'date',value:localTodayISO()}) + sizeInputFields('size');
  return `<h3>商品尺寸与发货重量</h3><p class="card-intro muted">按包装后的三个边长和商品重量匹配尺寸分段。2027 年 1 月 15 日起，大件拆为四档，超大件改为六档。</p>
    ${feeForm('size',fields,'计算尺寸分段')}
    <details open><summary>2027 年 1 月 15 日起尺寸分段表</summary>${sizeRulesTable()}
    <p>从小到大匹配第一个满足重量、边长和长度加围长要求的分段。轻型特殊超大件由重量不超过 150 磅、且超出长型超大件尺寸上限的商品匹配。</p></details>
    <details><summary>截至 2027 年 1 月 14 日的大件和超大件规则</summary>
    ${feeTable(['尺寸分段','发货重量','最长 × 次长 × 最短边','长度加围长'],[
      ['小号大件','≤50 磅','37 × 28 × 20 英寸','≤130 英寸'],
      ['大号大件','≤50 磅','59 × 33 × 33 英寸','≤130 英寸'],
      ['超大件','≤50 磅、>50～70 磅、>70～150 磅、>150 磅','超出大号大件尺寸或重量限制时，按重量分档','—'],
    ])}<p>小号标准与大号标准的重量和尺寸上限沿用上表中的标准尺寸规则。</p></details>
    <details><summary>体积与发货重量</summary><p>围长 = 2 ×（次长边 + 最短边）。体积 = 包装后三边长度相乘，立方英尺 = 立方英寸 ÷ 1,728。体积重量 = 长 × 宽 × 高 ÷ 139，计算大件和超大件时，次长边与最短边至少按 2 英寸。</p><p>小号标准尺寸和重型特殊超大件按商品重量计费，其他分段取商品重量与体积重量的较大值。</p></details>`;
}

function initSize() {
  document.querySelector('#size-form > .grid').insertAdjacentHTML('beforebegin',unitControlsHTML('size'));
  initUnitControls('size',[1,2,3].map(n => `size-d${n}`),['size-weight'],() =>
    document.getElementById('size-results').classList.remove('visible'));
  initFeeForm('size',values => {
    const dimensions = [values.d1,values.d2,values.d3].map(n => unitLength('size',n));
    const weight = unitWeight('size',values.weight);
    if (![weight,...dimensions].every(n => n > 0)) return {error:'包装尺寸和商品重量都须大于 0。'};
    const m = measureForDate(dimensions,weight,values.date);
    const volume = m.L * m.M * m.S;
    const tier = sizeTierName(m,values.date);
    const previous = values.date >= SIZE_2027_DATE ? sizeTierName(fbaMeasure(dimensions,weight),'2027-01-14') : null;
    const comparison = previous ? `旧尺寸分段：${previous}` : '适用 2026 尺寸规则';
    return unitResultLine('size',dimensions,m.ship) + feeResult('尺寸分段',tier,comparison,[
      ['发货重量',`${fmt(m.ship)} 磅`],['体积重量',`${fmt(m.section === 'bulky' ? m.bulkyDim : m.standardDim)} 磅`],
      ['商品重量',`${fmt(weight)} 磅`], ['商品体积',`${fmt(volume / 1728,3)} 立方英尺`], ['围长',`${fmt(m.girth)} 英寸`],
      ['长度加围长',`${fmt(m.lengthGirth)} 英寸`],
    ]);
  });
}
