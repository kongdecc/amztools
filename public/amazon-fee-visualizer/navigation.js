const tabs = {
  size: ['尺寸与发货重量', sizeHTML, initSize, '2027 尺寸分段', '按日期确认包装尺寸分段、体积和发货重量。'],
  referral: ['销售佣金', referralHTML, initReferral, '按费用分类', '按买家支付的总销售价格估算佣金。'],
  fba: ['美国 FBA 配送费（含低价）', fbaHTML, initFba, '2026 / 2027 费率', '按发货日期查询配送费并比较新旧费率。'],
  remote: ['FBA 远程配送费', remoteHTML, initRemote, '加拿大 / 墨西哥 / 巴西', '查询从美国发往三个站点的当地货币费率。'],
  sipp: ['SIPP 自有包装配送费', sippHTML, initSipp, '2026 费率', '查询 2026 自有包装配送费折扣和包装费。'],
  mcf: ['多渠道配送费（MCF）', mcfHTML, initMcf, '2026 费率', '查询 2026 多渠道配送订单费用。'],
  storage: ['月度库存仓储费', storageHTML, initStorage, '截至 2027-01-31', '查询统一月度仓储费实施前的费率。'],
  aged: ['超龄库存附加费', agedHTML, initAged, '截至 2027-01-31', '按库龄估算历史超龄库存附加费。'],
  lowstock: ['低库存水平费用', lowstockHTML, initLowstock, '2027-02-01 更新', '按库存评估日期选择适用的供货天数规则。'],
  placement: ['入库配置服务费', placementHTML, () => initInbound('placement'), '2027-01-15 更新', '按入库配置与商品尺寸查询每件费率区间。'],
  defect: ['入库缺陷处理费', defectHTML, () => initInbound('defect'), '货件缺陷规则', '查询错送、删除或弃置货件的处理费。'],
  returns: ['FBA 退货处理费', returnsHTML, initReturns, '2027 规则', '按发货时间、尺寸和计费退货件数估算。'],
  removal: ['FBA 移除订单费用', () => handlingHTML('removal'), () => initHandling('removal'), '逐件费率', '估算从 FBA 移除库存的费用。'],
  disposal: ['FBA 弃置订单费用', () => handlingHTML('disposal'), () => initHandling('disposal'), '逐件费率', '估算 FBA 弃置库存的费用。'],
  refund: ['退款管理费用', refundHTML, initRefund, '退款规则', '估算销售佣金退款时扣除的管理费用。'],
  extra: ['超大件与特大号处理费', extraHTML, initExtra, '2027-01-15 更新', '检查特大号、扁平或外伸商品的计费条件。'],
  awd: ['AWD 仓储、处理与运输', () => awdHTML('awd'), () => initAwd('awd'), '2027 费率', '估算 AWD 仓储、处理及补货运输费用。'],
  'awd-west': ['AWD 西海岸托盘装运', () => awdHTML('awd-west'), () => initAwd('awd-west'), '2027 折扣', '查看西海岸托盘装运的处理费折扣。'],
  'awd-mcd': ['AWD 多渠道分拨（MCD）', () => awdHTML('awd-mcd'), () => initAwd('awd-mcd'), '2027-02-01 更新', '按距离、运输方式和重量估算 AWD 分拨运输费。'],
  'awd-removal': ['AWD 移除和弃置', () => awdHTML('awd-removal'), () => initAwd('awd-removal'), '按箱计费', '查询 AWD 退回卖家或弃置库存的费用。'],
  deal: ['秒杀 / Z 划算', () => promoHTML('deal'), () => initPromo('deal'), '促销账期', '估算限时促销的预付和可变费用。'],
  discount: ['价格折扣', () => promoHTML('discount'), () => initPromo('discount'), '促销账期', '按活动费率估算价格折扣费用。'],
  coupon: ['优惠券', () => promoHTML('coupon'), () => initPromo('coupon'), '促销账期', '按已兑换销售额估算优惠券费用。'],
  buyxy: ['买 X 赠 Y', () => promoHTML('buyxy'), () => initPromo('buyxy'), '2027-01-15 起', '按折后销售额查询买赠促销费用。'],
};
const groups = [
  ['基础规则与佣金',['size','referral']],
  ['配送与包装',['fba','remote','sipp','mcf']],
  ['库存与仓储',['storage','aged','lowstock']],
  ['入库',['placement','defect']],
  ['售后与处理',['returns','removal','disposal','refund','extra']],
  ['智能卫星仓（AWD）',['awd','awd-west','awd-mcd','awd-removal']],
  ['促销',['deal','discount','coupon','buyxy']],
];

function fmt(n,d=2) {
  return Number(n.toFixed(d)).toLocaleString('en-US',{maximumFractionDigits:d});
}

let selected = 'size';
const search = document.getElementById('search');
const nav = document.getElementById('nav');
const content = document.getElementById('content');

function renderNav() {
  const query = search.value.trim().toLowerCase();
  nav.innerHTML = groups.map(([title, ids]) => {
    const matches = ids.filter(id => (tabs[id][0] + title).toLowerCase().includes(query));
    return matches.length ? `<div class="nav-group">${title}</div>${matches.map(id => {
      const active = id === selected;
      return `<button type="button" class="nav-item${active ? ' active' : ''}" data-id="${id}" ${active ? 'aria-current="true"' : ''}>${tabs[id][0]}</button>`;
    }).join('')}` : '';
  }).join('') || '<div class="empty">没有匹配的模块</div>';
}

function render() {
  const [, html, init, status, subtitle] = tabs[selected];
  document.getElementById('sectionTitle').textContent = groups.find(([, ids]) => ids.includes(selected))[0];
  document.getElementById('sectionSubtitle').textContent = subtitle;
  document.getElementById('sectionStatus').textContent = status;
  content.innerHTML = html();
  if (selected === 'storage' || selected === 'aged') {
    content.insertAdjacentHTML('afterbegin', '<div class="notice">自 2027 年 2 月 1 日起改收统一月度仓储费。新费率和计算示例见本板块下方。</div>');
    content.insertAdjacentHTML('beforeend', unifiedStorageRulesHTML());
  }
  renderNav();
  init();
  content.querySelectorAll('input,select').forEach(control => control.addEventListener('input', () => {
    content.querySelectorAll('.error').forEach(error => error.textContent = '');
  }));
  const actions = content.querySelector('.actions');
  if (actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'reset-button';
    button.textContent = '重置';
    button.addEventListener('click', render);
    actions.insertBefore(button, actions.children[1] || null);
  }
}

search.addEventListener('input',renderNav);
document.getElementById('search-clear').addEventListener('click',() => {
  search.value = '';
  renderNav();
  search.focus();
});
nav.addEventListener('click',event => {
  const item = event.target.closest('.nav-item');
  if (!item) return;
  selected = item.dataset.id;
  render();
  nav.querySelector('[aria-current="true"]').focus({preventScroll:true});
});
render();
