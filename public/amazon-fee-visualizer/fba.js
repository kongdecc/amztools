const FBA_SMALL_LABELS=['≤2 盎司','>2–4 盎司','>4–6 盎司','>6–8 盎司','>8–10 盎司','>10–12 盎司','>12–14 盎司','>14–16 盎司'];
const FBA_LARGE_LABELS=['≤4 盎司','>4–8 盎司','>8–12 盎司','>12–16 盎司','>1–1.25 磅','>1.25–1.5 磅','>1.5–1.75 磅','>1.75–2 磅','>2–2.25 磅','>2.25–2.5 磅','>2.5–2.75 磅','>2.75–3 磅','>3–20 磅'];
const FBA_BULKY_LABELS=['小号大件 · ≤50 磅','大号大件 · ≤50 磅','超大件 · ≤50 磅','超大件 · >50–70 磅','超大件 · >70–150 磅','超大件 · >150 磅'];
function fbaHTML(){return `<h3>美国站 FBA 配送费</h3><p class="card-intro muted">按发货日期、商品类别、平均售价和包装后尺寸重量查询适用费率。</p>
<div class="grid"><div class="field"><label for="fba-category">商品类别</label><select id="fba-category"><option value="standard">非服装、非危险品</option><option value="apparel">服装</option><option value="hazmat">危险品</option></select></div><div class="field" id="fba-fee-category-field"><label for="fba-fee-category">销售佣金分类 · 低价资格</label><select id="fba-fee-category"><option value="eligible">其他符合低价资格的分类</option><option value="automotive">汽车和户外动力设备</option><option value="appliances">小型电器</option><option value="music">乐器和影音制作</option><option value="media">媒介商品 · 图书、DVD、音乐、软件和视频</option><option value="computers">电脑</option></select></div><div class="field"><label for="fba-price">商品平均售价 · 美元</label><input id="fba-price" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 19.99"></div><div class="field"><label for="fba-date">商品发货日期</label><input id="fba-date" type="date" min="2026-01-15" max="2027-10-14"></div><div class="field"><label for="fba-weight">商品重量 · 磅</label><input id="fba-weight" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 1.8"></div><div class="field"><label for="fba-d1">包装尺寸 1 · 英寸</label><input id="fba-d1" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 13"></div><div class="field"><label for="fba-d2">包装尺寸 2 · 英寸</label><input id="fba-d2" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 9"></div><div class="field"><label for="fba-d3">包装尺寸 3 · 英寸</label><input id="fba-d3" type="number" min="0" step="any" inputmode="decimal" placeholder="例如 0.85"></div><div class="field"><label class="check-option"><input id="fba-lithium" type="checkbox">锂电池或含/随附锂电池 · 每件加 $0.11</label></div><div class="field"><label for="fba-dim-override">已知体积重量 · 磅（可选）</label><input id="fba-dim-override" type="number" min="0" step="any" inputmode="decimal" placeholder="卖家平台测量值优先"></div></div>
<div class="actions"><button class="primary" id="fba-calculate">计算配送费</button></div><div id="fba-error" class="error" role="alert"></div><div id="fba-results" class="results" aria-live="polite"></div>
<h4 class="table-title">FBA 配送费率表</h4><div id="fba-table"></div>
<details><summary>售价、尺寸与附加费规则</summary><p>自 2027 年 1 月 15 日起，售价低于 $10 的汽车和户外动力设备、小型电器、乐器和影音制作、媒介商品及电脑，按 $10～$50 档计费。其他符合资格的商品仍适用低价费率。</p><p>自 2026 年 4 月 17 日起，美国 FBA 配送费另加 3.5% 燃油和物流附加费。锂电池及含或随附锂电池商品加收每件 $0.11。</p><p>小号标准尺寸和重型特殊超大件按商品重量计费，其余按商品重量与体积重量取较大值。SIPP 包装费用及尺寸处理费可在对应板块查询。</p></details>
<p class="hint"><a href="https://sellercentral.amazon.com/help/hub/reference/external/GABBX6GZPA8MSZGW" target="_blank" rel="noopener">亚马逊 2027 美国配送费用变更</a> · <a href="https://sellercentral.amazon.com/help/hub/reference/external/GMUTB89XM7AATPR3" target="_blank" rel="noopener">低价商品费率及资格</a></p>`;}

function initFba() {
  document.getElementById('fba-date').value = localTodayISO();
  document.querySelector('#content .grid').insertAdjacentHTML('beforebegin', unitControlsHTML('fba'));
  initUnitControls('fba', ['fba-d1','fba-d2','fba-d3'], ['fba-weight','fba-dim-override'], () =>
    document.getElementById('fba-results').classList.remove('visible'));
  document.getElementById('fba-calculate').addEventListener('click', calculateFba);
  document.querySelectorAll('#content input,#content select').forEach(control => control.addEventListener('input', () => {
    document.getElementById('fba-results').classList.remove('visible');
    renderFbaTable();
  }));
  renderFbaTable();
}

const FBA_PERIODS = [
  ['regular', '2026-01-15', '2026-10-14', '2026 非旺季'],
  ['peak', '2026-10-15', '2027-01-14', '2026 假日旺季'],
  ['regular2027', '2027-01-15', '2027-10-14', '2027 非旺季'],
];

function fbaPeriod(date) {
  return FBA_PERIODS.find(([, start, end]) => date >= start && date <= end)?.[0];
}

function fbaPriceIndex(price, period, feeCategory = 'eligible') {
  return price < 10 ? (period === 'regular2027' && feeCategory !== 'eligible' ? 1 : 0) : price <= 50 ? 1 : 2;
}
function fbaNumber(id){const input=document.getElementById(id);if(input.value.trim()==='')return NaN;const value=Number(input.value);return id.startsWith('fba-d')&&id!=='fba-dim-override'?unitLength('fba',value):id==='fba-weight'||id==='fba-dim-override'?unitWeight('fba',value):value;}
function fbaMeasure(dimensions,actual,dimOverride=NaN){const [L,M,S]=[...dimensions].sort((a,b)=>b-a),girth=2*(M+S),lengthGirth=L+girth,standardDim=Number.isFinite(dimOverride)?dimOverride:L*M*S/139,bulkyDim=Number.isFinite(dimOverride)?dimOverride:L*Math.max(M,2)*Math.max(S,2)/139,standardWeight=Math.max(actual,standardDim),bulkyWeight=Math.max(actual,bulkyDim);let section,index,ship;
 if(actual*16<=16&&L<=15&&M<=12&&S<=.75){section='small';ship=actual;index=FBA_SMALL_LIMITS_OZ.findIndex(x=>actual*16<=x+1e-9);}
 else if(standardWeight<=20&&L<=18&&M<=14&&S<=8){section='large';ship=standardWeight;index=FBA_LARGE_LIMITS_LB.findIndex(x=>ship<=x+1e-9);}
 else if(bulkyWeight<=50&&L<=37&&M<=28&&S<=20&&lengthGirth<=130){section='bulky';ship=bulkyWeight;index=0;}
 else if(bulkyWeight<=50&&L<=59&&M<=33&&S<=33&&lengthGirth<=130){section='bulky';ship=bulkyWeight;index=1;}
 else{section='bulky';ship=actual>150?actual:bulkyWeight;index=actual>150?5:ship>70?4:ship>50?3:2;}
 return{L,M,S,girth,lengthGirth,standardDim,bulkyDim,ship,section,index,special:section==='bulky'&&index>=2&&ship<=150&&(L>96||lengthGirth>130),ambiguous:actual<=150&&ship>150};}
function fbaRowLabel(section,index){return section==='small'?FBA_SMALL_LABELS[index]:section==='large'?FBA_LARGE_LABELS[index]:FBA_BULKY_LABELS[index];}
const FBA_BULKY_INCREMENTS = {
  legacy: [[1,.38],[1,.38],[1,.38],[51,.75],[71,.75],[151,.19]],
  regular2027: [[1,.39],[1,.39],[1,.39],[1,.39],[1,.28],[51,.56],[51,.68],[1,.30],[1,.30],[151,.19]],
};

function fbaIncrement(period, category, section, index) {
  if (section === 'large' && index === 12) return category === 'apparel' ? [3,.16,2,'半磅'] : [3,.08,4,'4 盎司'];
  if (section !== 'bulky') return null;
  const [first, rate] = FBA_BULKY_INCREMENTS[period === 'regular2027' ? period : 'legacy'][index];
  return [first, rate, 1, '磅'];
}

function fbaCharge(period, category, section, index, weight, priceIndex) {
  const base = fbaRateCard(period, category)[section][index][priceIndex];
  const increment = fbaIncrement(period, category, section, index);
  if (!increment) return {base, extra:0, formula:'固定费率', fee:base};
  const [first, rate, unitsPerPound, unit] = increment;
  const units = Math.max(0, Math.ceil((weight - first) * unitsPerPound - 1e-9));
  const extra = Math.round(units * rate * 100) / 100;
  return {base, extra, formula:`超出首重 ${first} 磅的 ${units} 个${unit}计费单位 × ${fbaMoney(rate)}`, fee: Math.round((base + extra) * 100) / 100};
}

function fbaRateCard(period, category) {
  return (period === 'regular2027' ? FBA_RATES_2027 : FBA_RATES[period])[category];
}
function fbaMoney(value){return '$'+value.toFixed(2);}
function fulfillmentAddons(baseFee,hasLithium,fuelApplies){const lithium=hasLithium?.11:0,fuel=fuelApplies?Math.round((baseFee+lithium)*.035*100)/100:0;return{lithium,fuel,total:Math.round((baseFee+lithium+fuel)*100)/100};}
function renderFbaTable(match = '') {
  const date = document.getElementById('fba-date').value;
  const period = fbaPeriod(date);
  const category = document.getElementById('fba-category').value;
  document.getElementById('fba-fee-category-field').hidden = period !== 'regular2027';
  const container = document.getElementById('fba-table');
  if (!period) {
    container.innerHTML = '<p class="hint">费率查询支持 2026-01-15 至 2027-10-14，请选择该范围内的日期。</p>';
    return;
  }

  const [, start, end, label] = FBA_PERIODS.find(([key]) => key === period);
  const rows = Object.entries(fbaRateCard(period, category)).flatMap(([section, rates]) => rates.map((prices, index) => {
    const isNewBulky = period === 'regular2027' && section === 'bulky';
    const tier = sizeTierName({section,index}, date);
    const weight = isNewBulky ? (index === 9 ? '>150 磅' : `≤${SIZE_2027_TIERS[index][1]} 磅`)
      : section === 'bulky' ? tier.split(' · ')[1] : fbaRowLabel(section, index);
    const increment = fbaIncrement(period, category, section, index);
    const rule = increment ? ` · 超首重 ${increment[0]} 磅，每 ${increment[3]}加 ${fbaMoney(increment[1])}` : '';
    const cells = [section === 'bulky' && !isNewBulky ? tier.split(' · ')[0] : tier, weight + rule, ...prices.map(fbaMoney)];
    return `<tr class="${match === `${section}-${index}` ? 'matched' : ''}">${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`;
  }));
  container.innerHTML = `<p class="hint">${label} · ${start} 至 ${end} · 每件表内费用</p><div class="table-wrap"><table class="rate-table"><thead><tr><th>尺寸分段</th><th>发货重量 / 加收规则</th><th>低于 $10（符合低价资格）</th><th>$10–$50</th><th>高于 $50</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

function calculateFba() {
  const error = document.getElementById('fba-error');
  const out = document.getElementById('fba-results');
  out.classList.remove('visible');
  const date = document.getElementById('fba-date').value;
  const period = fbaPeriod(date);
  const category = document.getElementById('fba-category').value;
  const feeCategory = document.getElementById('fba-fee-category').value;
  const price = fbaNumber('fba-price');
  const actual = fbaNumber('fba-weight');
  const dimensions = ['fba-d1','fba-d2','fba-d3'].map(fbaNumber);
  const override = fbaNumber('fba-dim-override');
  if (!period || !Number.isFinite(price) || price < 0 || ![actual,...dimensions].every(x => Number.isFinite(x) && x > 0) || override <= 0) {
    error.textContent = '请选择支持范围内的发货日期，并填写售价、重量和三个包装尺寸。';
    return;
  }
  const m = measureForDate(dimensions, actual, date, override);
  if (m.ambiguous) {
    error.textContent = '旧费率下，体积重量超过 150 磅且商品重量不超过 150 磅时，请以卖家平台适用费率为准。';
    return;
  }
  error.textContent = '';

  const column = fbaPriceIndex(price, period, feeCategory);
  const rate = fbaCharge(period, category, m.section, m.index, m.ship, column);
  const hasLithium = document.getElementById('fba-lithium').checked;
  const {lithium, fuel, total} = fulfillmentAddons(rate.fee, hasLithium, date >= '2026-04-17');
  const tier = sizeTierName(m, date);
  const referenceDate = period === 'regular2027' ? '2026-10-14' : '2027-01-15';
  const referencePeriod = fbaPeriod(referenceDate);
  const reference = measureForDate(dimensions, actual, referenceDate, override);
  const referenceRate = reference.ambiguous ? null : fbaCharge(referencePeriod, category, reference.section, reference.index, reference.ship, fbaPriceIndex(price, referencePeriod, feeCategory));
  const delta = referenceRate && rate.fee - referenceRate.fee;
  const comparison = referenceRate ? `<p>${referencePeriod === 'regular2027' ? '2027 非旺季' : '2026 非旺季'}对照：${sizeTierName(reference, referenceDate)}，表内配送费 ${fbaMoney(referenceRate.fee)}。当前费率相差 ${delta >= 0 ? '+' : '−'}${fbaMoney(Math.abs(delta))}。</p>` : '';
  const columnLabel = price < 10 && column === 1 ? '低价资格排除，按 $10～$50 档' : ['低于 $10','$10～$50（含边界）','高于 $50'][column];
  const handling = m.flat || m.overhang ? `可能另收${[m.flat && '扁平商品',m.overhang && '外伸商品'].filter(Boolean).join('及')}处理费。` : m.special ? '可能另收特大号处理费。' : '';
  out.innerHTML = `${unitResultLine('fba', dimensions, m.ship)}
    <div class="feature"><div><span class="label">预计 FBA 配送费</span><strong>${fbaMoney(total)}</strong><p>${date} · ${tier}</p></div>
    <div><span class="label">表内配送费</span><strong>${fbaMoney(rate.fee)}</strong><p>${columnLabel}</p></div></div>
    <div class="metrics"><div class="metric"><span>表格基础费</span><b>${fbaMoney(rate.base)}</b></div>
    <div class="metric"><span>重量增量费</span><b>${fbaMoney(rate.extra)}</b></div>
    <div class="metric"><span>锂电池附加费</span><b>${fbaMoney(lithium)}</b></div>
    <div class="metric"><span>燃油和物流附加费</span><b>${fbaMoney(fuel)}</b></div>
    <div class="metric"><span>发货重量</span><b>${fmt(m.ship)} 磅</b></div></div>
    <div class="trace"><p>${rate.formula}。</p>${comparison}${handling ? `<p>${handling}</p>` : ''}</div>`;
  out.classList.add('visible');
  renderFbaTable(`${m.section}-${m.index}`);
}
