const EXTRA_RATES = [[50,17],[70,21],[150,25]];

function extraHTML() {
  const fields = feeField('extra-date','商品发货日期',{type:'date',value:localTodayISO()})
    + feeField('extra-qty','商品数量 · 件',{min:1,step:1,value:1})
    + sizeInputFields('extra')
    + feeField('extra-override','已知体积重量 · 磅（可选）',{optional:true})
    + `<div class="grid full-width" id="extra-new-rates">
      ${feeField('extra-flat','卖家平台扁平处理费 · 美元/件',{optional:true})}
      ${feeField('extra-overhang','卖家平台外伸处理费 · 美元/件',{optional:true})}</div>`;
  return `<h3>超大件与特大号处理费</h3><p class="card-intro muted">按发货日期判断适用的尺寸处理费及触发条件。</p>
    ${feeForm('extra',fields,'检查处理费')}
    <details><summary>尺寸处理条件</summary><p>截至 2027 年 1 月 14 日，最长边超过 96 英寸或长度加围长超过 130 英寸且发货重量不超过 150 磅的超大件，根据重量分别加收 $17、$21 或 $25。</p>
    <p>2027 年 1 月 15 日起取消特大号处理费。超大件最短边小于 4 英寸且次长边至少 25 英寸时适用扁平商品处理费，次长边超过 43 英寸时适用外伸商品处理费。两项均触发时可合计，按卖家平台对应尺寸费率填写金额。</p></details>
    ${feeSource('G7BWWPF848CW9DGH','亚马逊 2027 超大件处理费率表')}
    ${feeSource('GGCGMQHGX95C5CB8','亚马逊旧特大号处理费率表')}`;
}

function initExtra() {
  const date = document.getElementById('extra-date');
  const fields = document.getElementById('extra-new-rates');
  const update = () => {
    fields.hidden = date.value < SIZE_2027_DATE;
    fields.querySelectorAll('input').forEach(input => input.disabled = fields.hidden);
  };
  date.addEventListener('input',update);
  update();
  document.querySelector('#extra-form > .grid').insertAdjacentHTML('beforebegin',unitControlsHTML('extra'));
  initUnitControls('extra',[1,2,3].map(n => `extra-d${n}`),['extra-weight','extra-override'],() =>
    document.getElementById('extra-results').classList.remove('visible'));
  initFeeForm('extra', values => {
    const {date,qty} = values;
    const dimensions = [values.d1,values.d2,values.d3].map(n => unitLength('extra',n));
    const weight = unitWeight('extra',values.weight);
    const override = unitWeight('extra',values.override);
    if (![weight,...dimensions].every(n => n > 0) || override <= 0) return {error:'请填写大于 0 的重量和包装尺寸。'};
    const m = measureForDate(dimensions,weight,date,override);
    const tier = sizeTierName(m,date);
    if (date < SIZE_2027_DATE) {
      const rate = m.special ? EXTRA_RATES.find(([limit]) => m.ship <= limit)[1] : 0;
      return unitResultLine('extra',dimensions,m.ship) + feeResult('预计特大号处理费',fbaMoney(rate * qty),tier,[['每件费率',fbaMoney(rate)]]);
    }
    const flat = m.flat ? values.flat : 0;
    const overhang = m.overhang ? values.overhang : 0;
    const triggered = [m.flat && '扁平商品处理费',m.overhang && '外伸商品处理费'].filter(Boolean);
    const known = Number.isFinite(flat) && Number.isFinite(overhang);
    return unitResultLine('extra',dimensions,m.ship) + feeResult('预计超大件处理费',
      known ? fbaMoney(roundFee((flat + overhang) * qty)) : '待填写适用费率',
      `${tier} · ${triggered.length ? triggered.join('、') : '未触发尺寸处理费'}`,[
        ['扁平处理费 / 件',Number.isFinite(flat) ? fbaMoney(flat) : '待填写'],
        ['外伸处理费 / 件',Number.isFinite(overhang) ? fbaMoney(overhang) : '待填写'],
      ]);
  });
}
