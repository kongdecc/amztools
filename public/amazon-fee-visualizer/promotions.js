const PROMO_RULES = {
  deal: {name:'秒杀 / Z 划算', intro:'非旺季每次促销按天计预付费。旺季费率随活动而异。', billing:'自 2027 年 2 月起，预付费用和可变费用在促销结束后次月 10 日之后收取。'},
  discount: {name:'价格折扣', intro:'旺季活动期间的价格折扣收费，普通时段免费。', billing:'自 2027 年 2 月起，预付费用和可变费用在折扣结束后次月 10 日之后收取。'},
  coupon: {name:'优惠券', intro:'每张优惠券预付 $5，按兑换后销售额的 2.5% 计可变费，最高 $2,000。', billing:'自 2027 年 2 月起，预付费用在创建后的首个账单周期收取。可变费用按上月已兑换销售额，在每月 10 日之后收取。'},
  buyxy: {name:'买 X 赠 Y', intro:'自 2027 年 1 月 15 日起，每次促销预付 $5，按折后销售额的 2% 计可变费，最高 $2,000。', billing:'自 2027 年 2 月起，预付费用在创建后的首个账单周期收取。可变费用按上月折后销售额，在每月 10 日之后收取。'},
};

function promoEstimate(id, values) {
  if (values.exempt === 'yes' || id === 'buyxy' && values.date < SIZE_2027_DATE) return {upfront:0, variable:0};
  let upfront = 0, percent = 0, cap = 0;
  if (id === 'coupon' || id === 'buyxy') {
    [upfront, percent, cap] = [5, id === 'coupon' ? 2.5 : 2, 2000];
  } else if (values.event === '2026') {
    [upfront, percent, cap] = [100, 1.5, 5000];
  } else if (values.event === 'custom') {
    [upfront, percent, cap] = [values.upfront, values.percent, values.cap];
  } else if (id === 'deal') {
    [upfront, percent, cap] = [70 * values.days, 1, 2000];
  }
  return {upfront:roundFee(upfront), variable:roundFee(Math.min(cap, values.sales * percent / 100))};
}

function promoRulesTable(id) {
  const peak = ['2026 Prime 会员日示例','$100 / 次','折后销售额的 1.5%，最高 $5,000'];
  const rows = {
    deal: [['非旺季','$70 / 天','折后销售额的 1%，最高 $2,000'], peak],
    discount: [['非旺季','$0','$0'], peak],
    coupon: [['每张优惠券','$5','兑换后销售额的 2.5%，最高 $2,000']],
    buyxy: [['2027-01-15 起创建并上线的活动','$5 / 次','折后销售额的 2%，最高 $2,000']],
  };
  return feeTable(['适用活动','预付费用','可变费用'],rows[id]);
}

function promoHTML(id) {
  const rule = PROMO_RULES[id];
  const seasonal = id === 'deal' || id === 'discount';
  const fields = feeField(`${id}-sales`,'该活动折后销售额 · 美元')
    + feeField(`${id}-exempt`,'符合免收条件', {options:[['no','否'],['yes','是']]})
    + (id === 'buyxy' ? feeField('buyxy-date','促销创建日期',{type:'date',value:localTodayISO()}) : '')
    + (seasonal ? feeField(`${id}-event`,'活动费率', {options:[['regular','非旺季'],['2026','2026 旺季示例 · Prime 会员日'],['custom','其他旺季活动 · 输入平台费率']]}) : '')
    + (id === 'deal' ? `<div id="deal-days-fields">${feeField('deal-days','收费天数 · 天',{min:1,step:1,value:1})}</div>` : '')
    + (seasonal ? `<div id="${id}-custom" class="grid full-width">
      ${feeField(`${id}-upfront`,'固定预付费 · 美元')}
      ${feeField(`${id}-percent`,'可变费率 · %')}
      ${feeField(`${id}-cap`,'可变费上限 · 美元')}</div>` : '');
  return `<h3>${rule.name}费用</h3><p class="card-intro muted">${rule.intro}</p>${feeForm(id,fields)}
    <details open><summary>费用构成与结算</summary>${promoRulesTable(id)}<p>${rule.billing}</p>
    ${seasonal ? '<p>不同旺季活动可能费率不同，可选“其他旺季活动”后填入该活动适用的费率与上限。</p>' : ''}
    <p>开始前取消通常免收费用。活动开始后即使销售额为零，也可能产生预付费。</p>
    ${id === 'coupon' ? '<p>优惠券选择当天开始可能立即收取预付费。活动期间全部商品信息停用可获豁免。</p>' : ''}
    ${id === 'buyxy' ? '<p>2027 年 1 月 15 日之前创建的促销免收这两项费用。活动期间全部商品信息停用也可获豁免。</p>' : ''}
    <p>各促销类型分别计费。2027 年 2 月新账期实行前，原应在 2027 年 1 月收取的促销费用移至 2 月首个账期。</p></details>`;
}

function initPromo(id) {
  const event = document.getElementById(`${id}-event`);
  const update = () => {
    for (const [container, shown] of [[document.getElementById(`${id}-custom`),event?.value === 'custom'], [document.getElementById('deal-days-fields'),event?.value === 'regular']]) {
      if (!container) continue;
      container.hidden = !shown;
      container.querySelectorAll('input').forEach(input => input.disabled = !shown);
    }
  };
  event?.addEventListener('input',update);
  update();
  initFeeForm(id, values => {
    if (values.percent > 100) return {error:'可变费率须介于 0% 和 100%。'};
    const {upfront,variable} = promoEstimate(id,values);
    return feeResult('预计活动费用', fbaMoney(upfront + variable), '按单次活动估算', [
      ['预付费用',fbaMoney(upfront)],['可变费用',fbaMoney(variable)],
    ]);
  });
}
