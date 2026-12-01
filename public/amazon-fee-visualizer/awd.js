const AWD_RATE_DATE = '2027-02-01';
const AWD_AGED_DATE = '2027-03-01';
const AWD_PALLET_END = '2027-12-31';
const AWD_STORAGE_RATES = {
  west: [[.57,.51,.46],[1.43,1.28,1.14]],
  other: [[.48,.43,.38],[1.20,1.08,.96]],
};
const AWD_DISTANCE_RATES = {
  box: [[150,300,600,1000,1400,1800,Infinity],[.50,.58,.63,.76,.95,1.13,1.26],[.51,.59,.64,.77,.96,1.15,1.28]],
  pallet: [[250,500,1000,1500,2000,Infinity],[.11,.15,.21,.27,.32,.42],[.12,.16,.23,.29,.35,.45]],
};

function awdInboundRate(date, template) {
  const isNew = date >= AWD_RATE_DATE;
  const base = isNew ? 1.55 : 1.40;
  if (template === 'none' || date > AWD_PALLET_END) return base;
  return isNew ? (template === 'box' ? 1.16 : .93) : 1.05;
}

function awdTransport(date, method, miles, weight) {
  const isNew = date >= AWD_RATE_DATE;
  const [limits, legacyRates, newRates] = AWD_DISTANCE_RATES[method];
  const index = limits.findIndex(limit => Math.ceil(miles) <= limit);
  const rate = (isNew ? newRates : legacyRates)[index];
  const base = roundFee(weight * rate);
  const fuel = isNew ? roundFee(base * .035) : 0;
  return {rate, base, fuel};
}

function awdTemplateField(prefix) {
  return feeField(`${prefix}-template`,'西海岸托盘装运资格',{options:[
    ['none','标准货件'],['box','合格不打托货件 · 箱子模板'],['pallet','合格单 SKU 托盘 · 托盘模板'],
  ]});
}

function awdTransportFields(prefix) {
  return feeField(`${prefix}-method`,'装载方式',{options:[['box','箱子装载 · 小包裹'],['pallet','托盘装载 · 汽运零担']]})
    + feeField(`${prefix}-miles`,'运输距离 · 英里')
    + feeField(`${prefix}-weight`,'计费发货重量 · 磅',{min:.000001});
}

function awdPalletRules() {
  return `<details><summary>西海岸托盘折扣资格</summary><p>适用于送达指定西海岸站点的合格货件，截止 2027 年 12 月 31 日。每箱仅含一个 SKU、任一边不超过 25 英寸且重量不超过 50 磅。托盘为 40 × 48 × 60 英寸，含托盘重量低于 1,450 磅。</p>
    <p>不打托货件至少 70% 的体积须来自可托盘装运 SKU，每个此类 SKU 在货件中至少占 39 立方英尺。预建托盘每托盘仅含一个 SKU。以发送至亚马逊时平台的路由与资格结果为准。</p></details>`;
}

function awdHTML(id) {
  const date = feeField(`${id}-date`,id === 'awd-west' ? '货件送达日期' : '计费日期',{type:'date',value:localTodayISO()});
  const boxes = label => feeField(`${id}-boxes`,label,{step:1,value:0});
  if (id === 'awd') {
    const fields = date
      + feeField('awd-region','仓储区域',{options:[['west','西海岸（含托盘区）'],['other','东海岸、东南部或中南部']]})
      + feeField('awd-plan','AWD 费率类型',{options:[['0','基础费率'],['1','智能仓储'],['2','亚马逊管理']]})
      + feeField('awd-volume','当月平均仓储体积 · 立方英尺',{value:0})
      + feeField('awd-aged','其中超 365 天的平均体积 · 立方英尺',{value:0})
      + boxes('入库箱数 · 箱') + awdTemplateField(id)
      + feeField('awd-outbound','出库箱数 · 箱',{step:1,value:0})
      + feeField('awd-shipped','转至 FBA 的运输体积 · 立方英尺',{value:0});
    return `<h3>AWD 仓储、处理与运输费</h3><p class="card-intro muted">按仓储区域、费率类型、库存库龄、出入库箱数及补货体积估算。</p>${feeForm(id,fields)}
      <details><summary>费率生效日期及计划资格</summary>
      <p>2027 年 2 月 1 日起，标准进出库处理费从 $1.40 调至 $1.55/箱，运输费统一为 $1.58/立方英尺并加收 3.5% 燃油和物流附加费。此前亚马逊管理运输费为 $1.26/立方英尺。</p>
      <p>2027 年 3 月 1 日起，库龄超过 365 天的体积适用超龄档。西海岸基础费率为 $0.57 / $1.43，其他列示区域为 $0.48 / $1.20，单位为每立方英尺每月。智能仓储与亚马逊管理适用对应折扣。</p>
      <p>智能仓储通常要求过去 90 天 AWD 自动补货比例至少 70%，且过去 30 或 90 天的较大历史供货天数达到平台要求。请按 AWD 控制面板的资格选择费率类型。</p></details>
      ${awdPalletRules()}${feeSource('GAYG62Q3MPE6STFS','亚马逊 AWD 官方费率')}`;
  }
  if (id === 'awd-west') {
    return `<h3>AWD 西海岸托盘装运折扣</h3><p class="card-intro muted">查询符合西海岸站点资格的货件入库处理费。</p>
      ${feeForm(id,date + awdTemplateField(id) + boxes('货件总箱数 · 箱'))}
      ${feeTable(['到仓日期','标准费率 / 箱','合格不打托 / 箱','合格单 SKU 托盘 / 箱'],[
        ['2026-01-15 至 2027-01-31','$1.40','$1.05','$1.05'],
        ['2027-02-01 至 2027-12-31','$1.55','$1.16','$0.93'],
      ])}${awdPalletRules()}${feeSource('GAYG62Q3MPE6STFS','亚马逊 AWD 入库处理费及西海岸折扣')}`;
  }
  if (id === 'awd-mcd') {
    return `<h3>AWD 多渠道分拨运输费</h3><p class="card-intro muted">按运输方式、距离和计费重量估算发往非亚马逊渠道的配送费用。距离向上取整到整英里。</p>
      ${feeForm(id,date + awdTransportFields(id))}
      ${Object.entries(AWD_DISTANCE_RATES).map(([method,[limits,legacy,rates]]) => `<h4 class="table-title">${method === 'box' ? '箱子装载' : '托盘装载'}</h4>
      ${feeTable(['距离 · 英里','旧费率 / 磅','2027-02-01 起 / 磅'],limits.map((limit,i) =>
        [limit === Infinity ? `${limits[i-1]+1}+` : `${i ? limits[i-1]+1 : 0}～${limit}`,fbaMoney(legacy[i]),fbaMoney(rates[i])]))}`).join('')}
      <p class="hint">自 2027 年 2 月 1 日起，运输费另加 3.5% 燃油和物流附加费。</p>
      ${feeSource('G97KWBDL5HWJZZPK','亚马逊多渠道分拨费率')}`;
  }
  return `<h3>AWD 移除和弃置费用</h3><p class="card-intro muted">移除含按箱收取的出库处理费及出库运输费。弃置按箱收费。</p>
    ${feeForm(id,date + feeField(`${id}-type`,'服务类型',{options:[['remove','移除'],['dispose','弃置']]}) + boxes('箱数 · 箱')
      + `<div id="awd-removal-transport" class="grid full-width">${awdTransportFields(id)}</div>`)}
    <details><summary>生效日期与费用构成</summary><p>服务自 2026 年 12 月 15 日上线。移除按出库处理费及多渠道分拨运输费计价，自 2027 年 2 月 1 日起合并列账。弃置在 2027 年 2 月 28 日及以前免费，3 月 1 日起每箱 $4.80。</p></details>
    ${feeSource('GAYG62Q3MPE6STFS','亚马逊 AWD 费用与服务规则')}`;
}

function initAwd(id) {
  if (id === 'awd-removal') {
    const type = document.getElementById('awd-removal-type');
    const fields = document.getElementById('awd-removal-transport');
    const update = () => {
      fields.hidden = type.value === 'dispose';
      fields.querySelectorAll('input,select').forEach(control => control.disabled = fields.hidden);
    };
    type.addEventListener('input', update);
    update();
  }
  initFeeForm(id, values => {
    const {date,boxes} = values;
    if (id === 'awd-west') {
      if (!boxes || date < '2026-01-15') return {error:'请输入箱数，并选择 2026 年 1 月 15 日或之后的日期。'};
      const rate = awdInboundRate(date,values.template);
      const base = awdInboundRate(date,'none');
      return feeResult('预计入库处理费',fbaMoney(roundFee(boxes * rate)),`${boxes} 箱`,[
        ['每箱费率',fbaMoney(rate)],['折扣金额',fbaMoney(roundFee(boxes * (base - rate)))],
      ]);
    }
    if (id === 'awd') {
      if (values.aged > values.volume) return {error:'超龄体积不可超过总仓储体积。'};
      const [regularRates, agedRates] = AWD_STORAGE_RATES[values.region];
      const aged = date >= AWD_AGED_DATE ? values.aged : 0;
      const isNew = date >= AWD_RATE_DATE;
      const storage = roundFee((values.volume - aged) * regularRates[values.plan] + aged * agedRates[values.plan]);
      const inbound = roundFee(boxes * awdInboundRate(date,values.template));
      const outbound = roundFee(values.outbound * (isNew ? 1.55 : 1.40));
      const transport = roundFee(values.shipped * (isNew ? 1.58 : values.plan === '2' ? 1.26 : 1.40));
      const fuel = isNew ? roundFee(transport * .035) : 0;
      return feeResult('预计 AWD 费用',fbaMoney(storage + inbound + outbound + transport + fuel),date,[
        ['仓储',fbaMoney(storage)],['入库处理',fbaMoney(inbound)],['出库处理',fbaMoney(outbound)],['运输',fbaMoney(transport)],['燃油和物流附加费',fbaMoney(fuel)],
      ]);
    }

    if (id === 'awd-removal') {
      if (date < '2026-12-15' || !boxes) return {error:'请输入箱数，并选择 2026 年 12 月 15 日或之后的日期。'};
      if (values.type === 'dispose') {
        const rate = date >= AWD_AGED_DATE ? 4.80 : 0;
        return feeResult('预计 AWD 弃置费用',fbaMoney(roundFee(boxes * rate)),`${boxes} 箱 × ${fbaMoney(rate)}`);
      }
    }
    const {rate,base,fuel} = awdTransport(date,values.method,values.miles,values.weight);
    const processing = id === 'awd-removal' ? roundFee(boxes * (date >= AWD_RATE_DATE ? 1.55 : 1.40)) : 0;
    return feeResult(id === 'awd-removal' ? '预计 AWD 移除费用' : '预计多渠道分拨运输费',
      fbaMoney(processing + base + fuel),`${fmt(values.weight)} 磅 × ${fbaMoney(rate)}/磅`,[
        ...(id === 'awd-removal' ? [['出库处理',fbaMoney(processing)]] : []),
        ['基础运输费',fbaMoney(base)],['燃油和物流附加费',fbaMoney(fuel)],
      ]);
  });
}
