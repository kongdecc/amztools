const PLACEMENT_STANDARD={small:[{limit:.5,one:[.14,.32]},{limit:1,one:[.16,.32]}],large:[{limit:.75,one:[.20,.40]},{limit:1.5,one:[.24,.50]},{limit:3,one:[.34,.60]},{limit:5,one:[.38,.76]},{limit:7,one:[.40,.98]},{limit:10,one:[.42,1.20]},{limit:15,one:[.44,1.50]},{limit:20,one:[.55,1.90]}]};
const PLACEMENT_BULKY={small:[{limit:5,one:[1.10,1.60],partial:[.55,1.10]},{limit:12,one:[1.75,2.40],partial:[.65,1.75]},{limit:28,one:[2.74,3.50],partial:[.81,2.19]},{limit:42,one:[3.95,4.95],partial:[1.05,2.83]},{limit:50,one:[4.80,5.95],partial:[1.23,3.32]}],large:[{limit:5,one:[1.30,1.80],partial:[.55,1.25]},{limit:12,one:[2.10,2.90],partial:[.65,1.80]},{limit:28,one:[3.40,4.10],partial:[.81,2.30]},{limit:42,one:[4.70,5.60],partial:[1.05,2.95]},{limit:50,one:[5.50,6.50],partial:[1.23,3.50]}]};
const DEFECT_RATES={small:[{limit:1,fee:.32}],large:[{limit:.75,fee:.38},{limit:1.5,fee:.46},{limit:3,fee:.59},{limit:5,fee:.74},{limit:7,fee:.94},{limit:10,fee:1.14},{limit:15,fee:1.44},{limit:20,fee:1.74}],smallBulky:[{limit:5,fee:1.38},{limit:12,fee:2.06},{limit:28,fee:3.16},{limit:42,fee:4.48},{limit:50,fee:5.25}],largeBulky:[{limit:5,fee:1.43},{limit:12,fee:2.23},{limit:28,fee:3.54},{limit:42,fee:4.94},{limit:50,fee:5.72}]};
function inboundFields(prefix,extra=''){return `<div class="grid">${extra}<div class="field"><label for="${prefix}-qty">商品数量 · 件</label><input id="${prefix}-qty" type="number" min="1" step="1" value="1"></div><div class="field"><label for="${prefix}-weight">商品重量 · 磅</label><input id="${prefix}-weight" type="number" min="0" step="any" placeholder="例如 1.8"></div>${[1,2,3].map(n=>`<div class="field"><label for="${prefix}-d${n}">包装尺寸 ${n} · 英寸</label><input id="${prefix}-d${n}" type="number" min="0" step="any" placeholder="英寸"></div>`).join('')}<div class="field"><label for="${prefix}-override">已知体积重量 · 磅（可选）</label><input id="${prefix}-override" type="number" min="0" step="any" placeholder="卖家平台测量值优先"></div></div><div class="actions"><button class="primary" id="${prefix}-calculate">计算费用</button></div><div id="${prefix}-error" class="error" role="alert"></div><div id="${prefix}-results" class="results" aria-live="polite"></div>`;}
function placementHTML(){const extra=feeField('placement-date','入库计划日期',{type:'date',value:localTodayISO()})+`<div class="field"><label for="placement-plan">入库配置选项</label><select id="placement-plan"><option value="one">单点入仓</option><option value="partial">部分货件拆分（2～3 地点）</option><option value="optimized">亚马逊优化的货件拆分</option></select></div>`;return `<h3>入库配置服务费</h3><p class="card-intro muted">根据尺寸、发货重量和入库配置选项查看每件费率区间。实际费率还取决于入库地点与地区。</p>${inboundFields('placement',extra)}<h4 class="table-title">标准尺寸费率</h4><div id="placement-standard-table"></div><h4 class="table-title">大件费率</h4><div id="placement-bulky-table"></div><details open><summary>费用说明</summary><p>单点入仓使用“单点入仓”列；部分货件拆分仅适用于大件商品。标准尺寸及大件均可在符合条件时使用优化拆分，发往五个及以上入库地点，且每种商品至少有五个内容和数量配置相同的箱子或托盘。</p><p>2027 年 1 月 15 日起，标准尺寸原中部入库点并入东部，只保留东部和西部两个区域。大件可根据尺寸分入小号／中号或大号／超大号。</p><p>费率为每件商品的区间，实际值取决于目的地和地区；通常在运营中心收到货件后约 45 天收取。当前表不适用于超大件。</p><p>计算示例：若某批大号标准尺寸商品符合单点入仓每件 $0.36 的费率，100 件合计 $36。只有通过系统审核并允许发往五个及以上地点的优化拆分计划可免收配置费。</p></details>`;}
function defectHTML(){const extra=`<div class="field"><label for="defect-date">货件创建日期</label><input id="defect-date" type="date"></div><div class="field"><label for="defect-type">缺陷类型</label><select id="defect-type"><option value="wrong">按错误路线发送</option><option value="deleted">已删除或已丢弃货件</option></select></div>`;return `<h3>入库缺陷处理费</h3><p class="card-intro muted">按货件创建日期、缺陷类型、尺寸分段和商品数量估算入库缺陷处理费。</p>${inboundFields('defect',extra)}<h4 class="table-title">2026 年 1 月 15 日起费率</h4><div id="defect-table"></div><details open><summary>费用说明</summary><p>自 2026 年 1 月 15 日起，按错误路线发送、已删除或已丢弃的货件统一按同一费率逐件收费。该日期之前的小号标准及大号标准使用旧的两列费率。</p><p>入库缺陷处理费与入库配置服务费分开计算。大件仍按原小号／大号大件的尺寸和重量判断。当前费率表覆盖标准尺寸、大件两类。</p><p>常规送达期限为国内货件创建后 45 天、国际货件 75 天，多目的地货件首批送达后 30 天。2026 年 8 月 1 日至 11 月 30 日创建的国际多目的地计划，首批后 45 天内到齐可免删除或丢弃缺陷费，自动关闭延至 90 天。</p><p>常见缺陷包括货件送到计划之外的接收地点、删除或放弃已创建的部分货件，以及超过规定期限仍未送达。对于已记账的费用，可在收到货件问题通知后 90 天内通过货件问题记录申请调查。</p></details>`;}
function inboundRead(prefix,id){const el=document.getElementById(`${prefix}-${id}`);if(el.value.trim()==='')return NaN;const value=Number(el.value);return id==='weight'||id==='override'?unitWeight(prefix,value):id.startsWith('d')?unitLength(prefix,value):value;}
function inboundMeasure(prefix){const qty=inboundRead(prefix,'qty'),weight=inboundRead(prefix,'weight'),dimensions=[1,2,3].map(n=>inboundRead(prefix,'d'+n)),override=inboundRead(prefix,'override');return{qty,weight,dimensions,override,m:fbaMeasure(dimensions,weight,override)};}
function inboundValid(input){return Number.isInteger(input.qty)&&input.qty>0&&[input.weight,...input.dimensions].every(x=>Number.isFinite(x)&&x>0)&&(!Number.isFinite(input.override)||input.override>0);}
function placementEstimate(plan, m, qty, date) {
  const standard = m.section === 'small' || m.section === 'large';
  const isNew = date >= SIZE_2027_DATE;
  if (!standard && m.index > (isNew ? 3 : 1)) return {error:'此商品属于超大件，费率表未列出对应费率。'};
  if (plan === 'optimized') return {low:0, high:0, label:'免收（以资格审核为准）'};
  if (standard && plan === 'partial') return {error:'部分货件拆分只适用于大件商品。'};
  const isSmallBulky = m.index < (isNew ? 2 : 1);
  const rows = standard ? PLACEMENT_STANDARD[m.section] : PLACEMENT_BULKY[isSmallBulky ? 'small' : 'large'];
  const row = rows.find(x => m.ship <= x.limit + 1e-9);
  if (!row) return {error:'此重量超出入库配置服务费率表。'};
  const [low, high] = row[plan];
  return {low:roundFee(low * qty), high:roundFee(high * qty), label:sizeTierName(m,date)};
}

function defectEstimate(date,type,m,qty){if(date>='2026-01-15'){const key=m.section==='small'?'small':m.section==='large'?'large':m.index===0?'smallBulky':m.index===1?'largeBulky':null;if(!key)return{error:'2026 超大件缺陷处理费没有可用费率。'};const row=DEFECT_RATES[key].find(x=>m.ship<=x.limit+1e-9);if(!row)return{error:'此重量超出当前费率表。'};return{fee:row.fee,total:Math.round(row.fee*qty*100)/100,label:key};}if(m.section==='small')return{fee:type==='wrong'?.04:.02,total:qty*(type==='wrong'?.04:.02),label:'小号标准'};if(m.section==='large'){const rows=[{limit:.75,wrong:.04,deleted:.02},{limit:1.5,wrong:.05,deleted:.02},{limit:3,wrong:.06,deleted:.03},{limit:20,wrong:.07,deleted:.04}],row=rows.find(x=>m.ship<=x.limit+1e-9);return{fee:row[type==='wrong'?'wrong':'deleted'],total:Math.round(qty*row[type==='wrong'?'wrong':'deleted']*100)/100,label:'大号标准'};}return{error:'旧版大件缺陷处理费缺少可用费率。'};}
function inboundTable(container,rows,headers){document.getElementById(container).innerHTML=`<div class="table-wrap"><table class="rate-table"><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;}
function placementTables(){const sRows=Object.entries(PLACEMENT_STANDARD).flatMap(([key,rows])=>rows.map(row=>`<tr><td>${key==='small'?'小号标准':'大号标准'}</td><td>≤${fmt(row.limit)} 磅</td><td>${fbaMoney(row.one[0])}～${fbaMoney(row.one[1])}</td></tr>`));inboundTable('placement-standard-table',sRows,['尺寸','发货重量','单点入仓每件费率']);const bRows=Object.entries(PLACEMENT_BULKY).flatMap(([key,rows])=>rows.map(row=>`<tr><td>${key==='small'?'小号／中号大件':'大号／超大号大件'}</td><td>≤${row.limit} 磅</td><td>${fbaMoney(row.one[0])}～${fbaMoney(row.one[1])}</td><td>${fbaMoney(row.partial[0])}～${fbaMoney(row.partial[1])}</td></tr>`));inboundTable('placement-bulky-table',bRows,['尺寸','发货重量','单点入仓','部分拆分']);}
function defectTable(){const rows=Object.entries(DEFECT_RATES).flatMap(([key,items])=>items.map(row=>`<tr><td>${({small:'小号标准',large:'大号标准',smallBulky:'小号大件',largeBulky:'大号大件'})[key]}</td><td>≤${fmt(row.limit)} 磅</td><td>${fbaMoney(row.fee)}</td></tr>`));inboundTable('defect-table',rows,['尺寸','发货重量','每件处理费']);}
function initInbound(prefix){document.querySelector('#content .grid').insertAdjacentHTML('beforebegin',unitControlsHTML(prefix));initUnitControls(prefix,[1,2,3].map(n=>`${prefix}-d${n}`),[`${prefix}-weight`,`${prefix}-override`],()=>document.getElementById(`${prefix}-results`).classList.remove('visible'));document.getElementById(`${prefix}-calculate`).addEventListener('click',()=>calculateInbound(prefix));document.querySelectorAll('#content input,#content select').forEach(el=>el.addEventListener('input',()=>document.getElementById(`${prefix}-results`).classList.remove('visible')));if(prefix==='placement')placementTables();else{document.getElementById('defect-date').value=localTodayISO();defectTable();}}
function calculateInbound(prefix) {
  const input = inboundMeasure(prefix);
  const error = document.getElementById(`${prefix}-error`);
  const out = document.getElementById(`${prefix}-results`);
  const date = document.getElementById(`${prefix}-date`).value;
  const placement = prefix === 'placement';
  out.classList.remove('visible');
  if (!date || !inboundValid(input)) {
    error.textContent = '请选择日期，填写正整数商品数量、商品重量和三个包装尺寸。';
    return;
  }

  const m = placement ? measureForDate(input.dimensions,input.weight,date,input.override) : input.m;
  const result = placement
    ? placementEstimate(document.getElementById('placement-plan').value,m,input.qty,date)
    : defectEstimate(date,document.getElementById('defect-type').value,m,input.qty);
  if (result.error) {
    error.textContent = result.error;
    return;
  }

  error.textContent = '';
  const title = placement ? '预计入库配置服务费' : '预计入库缺陷处理费';
  const amount = placement && result.low !== result.high
    ? `${fbaMoney(result.low)}～${fbaMoney(result.high)}`
    : fbaMoney(placement ? result.low : result.total);
  const explanation = placement ? result.label : `每件 ${fbaMoney(result.fee)}`;
  out.innerHTML = unitResultLine(prefix,input.dimensions,m.ship) + feeResult(title,amount,`${input.qty} 件 · ${explanation}`);
  out.classList.add('visible');
}
