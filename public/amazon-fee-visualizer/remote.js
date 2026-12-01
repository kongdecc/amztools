// https://sellercentral.amazon.ca/gp/help/external/GZPT8XN3YNMRXFEZ
// Each rate card contains small standard, large standard, and grouped bulky/oversize rates.
const REMOTE_RATES = {
  CAD: {
    regular: [[8.21,8.38,8.55,8.69,8.83,8.97,9.11,9.29],[9.46,9.82,10.26,10.63,12.05,12.75,12.98,13.63,13.84,14.29,14.44,15.08,15.61],[20.08,37.43,71.76,78.64],[.11,.80,.80,.80,1.17]],
    peak: [[8.70,8.88,9.05,9.21,9.36,9.51,9.67,9.87],[10.08,10.47,10.95,11.36,12.82,13.56,13.83,14.52,14.79,15.32,15.57,16.30,16.95],[21.84,39.64,75.32,83.89],[.11,.80,.80,.80,1.17]],
    regular2027: [[8.95,9.13,9.30,9.44,9.58,9.72,9.87,10.05],[10.22,10.59,11.03,11.41,12.85,13.56,13.79,14.45,14.67,15.12,15.28,15.93,16.46],[21.00,38.61,73.46,80.44],[.11,.81,.81,.81,1.19]],
  },
  MXN: {
    regular: [[136.84,140.64,142.62,145.34,147.14,149.28,151.01,152.84],[154.67,159.10,167.48,176.08,188.25,191.47,194.34,199.72,201.09,203.02,204.09,211.86,224.01],[344.07,840.18,899.76,1321.30],[1.01,6.90,6.90,6.90,9.57]],
    peak: [[142.95,146.92,149.07,151.96,153.93,156.24,158.14,160.14],[162.14,166.91,175.63,184.57,197.08,200.64,203.85,209.57,211.45,213.72,215.47,223.91,237.08],[362.07,864.63,943.39,1385.99],[1.01,6.90,6.90,6.90,9.57]],
    regular2027: [[138.89,142.75,144.76,147.52,149.35,151.52,153.28,155.13],[156.99,161.49,169.99,178.72,191.07,194.34,197.26,202.72,204.11,206.07,207.15,215.04,227.37],[349.23,852.78,913.26,1341.12],[1.03,7,7,7,9.71]],
  },
  BRL: {
    regular: [[37,37,40.98,40.98,43.37,43.37,55.62,55.62],[41.80,46.43,49.12,52.29,61.09,61.09,64.55,64.55,68.66,68.66,84.78,84.78,129.58],[280.69,280.69,864.48,864.48],[0,0,0,0,0]],
    regular2027: [[37.56,37.56,41.59,41.59,44.02,44.02,56.45,56.45],[42.43,47.13,49.86,53.07,62.01,62.01,65.52,65.52,69.69,69.69,86.05,86.05,131.52],[284.90,284.90,877.45,877.45],[0,0,0,0,0]],
  },
};

function remotePeriod(currency, date) {
  if (currency === 'BRL' && date >= SIZE_2027_DATE && date <= '2027-12-31') return 'regular2027';
  return fbaPeriod(date);
}

function remoteRateCard(currency, period) {
  return REMOTE_RATES[currency][currency === 'BRL' && period === 'peak' ? 'regular' : period];
}

function remoteUnitRate(currency, period, m) {
  const [small, large, bulky, increments] = remoteRateCard(currency, period);
  if (m.section === 'small') return small[m.index];
  if (m.section === 'large') {
    const units = m.index === 12 ? Math.max(0, Math.ceil((m.ship - 3) * 4 - 1e-9)) : 0;
    return roundFee(large[m.index] + units * increments[0]);
  }
  const group = period === 'regular2027' ? [0,0,0,0,1,2,3,3,3][m.index] : [0,0,1,2,3][m.index];
  if (group === undefined || m.ambiguous) return null;
  return roundFee(bulky[group] + Math.max(0, Math.ceil(m.ship - [1,1,51,71][group] - 1e-9)) * increments[group + 1]);
}

function remoteTable(currency, period) {
  if (!period) return '<p class="hint">请选择有已公布费率的发货日期。</p>';
  const [small, large, bulky, increments] = remoteRateCard(currency, period);
  const money = n => `${n.toFixed(2)} ${currency}`;
  const rule = (base, increment, first, step) => money(base) + (increment ? ` + 超首重 ${first} 磅每 ${step}加 ${money(increment)}` : '');
  const bulkyLabels = period === 'regular2027'
    ? ['四个大件分段','小型超大件','中型超大件','大型、长型及轻型特殊超大件']
    : ['小号及大号大件','超大件 · ≤50 磅','超大件 · >50～70 磅','超大件 · >70～150 磅'];
  const rows = [
    ...small.map((rate,i) => ['小号标准尺寸',FBA_SMALL_LABELS[i],money(rate)]),
    ...large.map((rate,i) => ['大号标准尺寸',FBA_LARGE_LABELS[i],rule(rate,i === 12 ? increments[0] : 0,3,'4 盎司')]),
    ...bulky.map((rate,i) => [bulkyLabels[i],`不超过 ${[50,50,70,150][i]} 磅`,rule(rate,increments[i+1],[1,1,51,71][i],'磅')]),
  ];
  return feeTable(['尺寸分段','发货重量','每件基础费及重量增量'], rows);
}

function remoteHTML() {
  const fields = feeField('remote-date', '商品发货日期',{type:'date',value:localTodayISO()})
    + feeField('remote-market','目的站点',{options:[['CAD','加拿大 · CAD'],['MXN','墨西哥 · MXN'],['BRL','巴西 · BRL']]})
    + sizeInputFields('remote');
  return `<h3>FBA 远程配送费用</h3><p class="card-intro muted">估算从美国配送至加拿大、墨西哥或巴西的每件费用，结果以目的站点当地货币显示。</p>
    ${feeForm('remote',fields)}
    <details><summary>目的站点费率表</summary><div id="remote-table"></div></details>
    <details open><summary>时段、计费与适用范围</summary>
    <p>费用在向买家发货时按件收取。加拿大和墨西哥在 2026 年 10 月 15 日至 2027 年 1 月 14 日使用旺季费率，巴西继续使用常规费率。2027 年 1 月 15 日起三站点采用新尺寸分段。</p>
    <p>小号标准尺寸使用商品重量，其余已列分段取商品重量和体积重量的较大值。超过首重的重量按对应计费单位向上取整。自 2026 年 4 月 17 日起，配送费另加 3.5% 燃油和物流附加费。</p>
    <p>各站点费率分别以 CAD、MXN 或 BRL 计价。当前表覆盖已列出的尺寸和重量范围，重型特殊超大件超出表内范围。商品能否参加远程配送还取决于商品资格。</p></details>`;
}

function initRemote() {
  const form = document.getElementById('remote-form');
  const updateTable = () => {
    const currency = document.getElementById('remote-market').value;
    const period = remotePeriod(currency,document.getElementById('remote-date').value);
    document.getElementById('remote-table').innerHTML = remoteTable(currency,period);
  };
  document.getElementById('remote-date').addEventListener('input',updateTable);
  document.getElementById('remote-market').addEventListener('input',updateTable);
  updateTable();
  form.querySelector('.grid').insertAdjacentHTML('beforebegin', unitControlsHTML('remote'));
  initUnitControls('remote', [1,2,3].map(n => `remote-d${n}`), ['remote-weight'], () =>
    document.getElementById('remote-results').classList.remove('visible'));
  initFeeForm('remote', values => {
    const period = remotePeriod(values.market,values.date);
    const dimensions = [values.d1,values.d2,values.d3].map(n => unitLength('remote',n));
    const weight = unitWeight('remote',values.weight);
    if (!period || ![weight,...dimensions].every(n => n > 0)) return {error:'请输入有效尺寸和重量，并选择目的站点已有费率的发货日期。加拿大和墨西哥截至 2027-10-14，巴西截至 2027-12-31。'};
    const m = measureForDate(dimensions,weight,values.date);
    const base = remoteUnitRate(values.market,period,m);
    if (base === null) return {error:'当前尺寸和重量超出已公布的远程配送费率表。'};
    const fuel = values.date >= '2026-04-17' ? roundFee(base * .035) : 0;
    const money = value => `${value.toFixed(2)} ${values.market}`;
    return unitResultLine('remote', dimensions,m.ship) + feeResult('预计每件远程配送费',money(base + fuel),sizeTierName(m,values.date),[
      ['表内费率',money(base)], ['燃油和物流附加费',money(fuel)],
    ]);
  });
}
