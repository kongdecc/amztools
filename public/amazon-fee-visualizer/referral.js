// Standard US referral fee rates, with total-price and marginal brackets.
const REFERRAL_RATES = {
  home: ['家居及厨房用品',15],
  printer: ['3D 打印机',[[200,12],[Infinity,5]],.30,'marginal'],
  amazon: ['亚马逊设备配件',45],
  automotive: ['汽车和户外动力设备',12],
  baby: ['母婴用品',[[10,8],[Infinity,15]]],
  bags: ['背包、手提包和箱包',15],
  power: ['基础设备电动工具',12],
  beauty: ['美妆、健康和个人护理',[[10,8],[Infinity,15]]],
  business: ['商业、工业与科学品',12],
  apparel: ['服装和配饰',[[15,5],[20,10],[Infinity,17]]],
  appliances: ['小型电器',[[300,15],[Infinity,8]],.30,'marginal'],
  computers: ['电脑',8],
  electronics: ['消费类电子产品',8],
  accessories: ['电子产品配件',[[100,15],[Infinity,8]],.30,'marginal'],
  eyewear: ['眼镜',15],
  art: ['艺术品',[[100,20],[1000,15],[5000,10],[Infinity,5]],0,'marginal'],
  shoes: ['鞋靴',15],
  largeAppliances: ['全尺寸电器',8],
  furniture: ['家具',[[200,15],[Infinity,10]],.30,'marginal'],
  gifts: ['礼品卡',20,0],
  grocery: ['食品杂货',[[15,8],[Infinity,15]],0],
  jewelry: ['珠宝首饰',[[250,20],[Infinity,5]],.30,'marginal'],
  garden: ['草坪和花园',15],
  mowers: ['割草机和除雪机',[[500,15],[Infinity,8]]],
  mattresses: ['床垫',15],
  media: ['媒介商品 · 图书、DVD、音乐、软件和视频',15,0],
  local: ['卖家自配送服务（Amazon Local Selling）',20],
  music: ['乐器和影音制作',15],
  office: ['办公用品',15],
  pet: ['宠物用品',15],
  petDiet: ['宠物用品 · 处方饮食',22],
  sports: ['运动户外',15],
  tires: ['轮胎',10],
  tools: ['工具和家居装修',15],
  toys: ['玩具和游戏',15],
  consoles: ['视频游戏机',8,0],
  games: ['视频游戏和游戏配件',15,0],
  watch: ['手表',[[1500,16],[Infinity,3]],.30,'marginal'],
  other: ['其他',15],
};

function referralFee(key, date, total) {
  const [name, rule, minimum = .30, kind] = REFERRAL_RATES[key === 'printer' && date < '2026-11-05' ? 'business' : key];
  let percentFee;
  if (typeof rule === 'number') {
    percentFee = total * rule / 100;
  } else if (kind !== 'marginal') {
    percentFee = total * rule.find(([cap]) => total <= cap)[1] / 100;
  } else {
    let previous = 0;
    percentFee = 0;
    for (const [cap,rate] of rule) {
      percentFee += Math.max(0,Math.min(total,cap) - previous) * rate / 100;
      previous = cap;
    }
  }
  return {name, minimum, percentFee:roundFee(percentFee), fee:roundFee(Math.max(minimum,percentFee))};
}

function referralRateTable() {
  const rows = Object.values(REFERRAL_RATES).map(([name, rule, minimum = .30, kind]) => {
    const rate = typeof rule === 'number' ? `${rule}%` : rule.map(([upper, percent], index) => {
      const lower = index ? rule[index - 1][0] : 0;
      const range = upper === Infinity ? `超过 ${fbaMoney(lower)}`
        : index ? `超过 ${fbaMoney(lower)} 至 ${fbaMoney(upper)}` : `不超过 ${fbaMoney(upper)}`;
      return `${range}${kind === 'marginal' ? '的部分' : ''}按 ${percent}%`;
    }).join('；');
    return [name, rate, minimum ? fbaMoney(minimum) : '无'];
  });
  return feeTable(['费用分类','标准销售佣金率','每件最低佣金'],rows);
}

function referralHTML() {
  const fields = feeField('referral-category','亚马逊费用分类',{options:Object.entries(REFERRAL_RATES).map(([key,[name]]) => [key,name])})
    + feeField('referral-date','商品发货日期',{type:'date',value:localTodayISO()})
    + feeField('referral-price','商品价格 · 美元')
    + feeField('referral-shipping','向买家收取的运费 · 美元',{value:0})
    + feeField('referral-gift','向买家收取的礼品包装费 · 美元',{value:0});
  return `<h3>销售佣金</h3><p class="card-intro muted">按每件商品的总销售价格和亚马逊费用分类估算标准销售佣金。</p>
    ${feeForm('referral',fields)}
    <details><summary>分类、最低佣金与 3D 打印机变更</summary>
    <p>总销售价格包含商品价格、买家支付的运费和礼品包装费，排除亚马逊税务计算服务计算的税费。百分比佣金和分类最低佣金取较高值。</p>
    <p>2026 年 11 月 5 日起，3D 打印机前 $200 按 12%，超出部分按 5%。例如总售价 $500 时，标准佣金为 $24 + $15 = $39。此前按商业、工业与科学品的 12% 计费。</p>
    <p>表中“部分”表示每个金额区间分别计费。按总价分档的分类则以总价所在档的费率计算全部金额。实际费用分类可在费用预览报告确认。</p></details>
    <details><summary>各分类标准佣金费率表</summary>${referralRateTable()}</details>`;
}

function initReferral() {
  initFeeForm('referral', values => {
    const total = roundFee(values.price + values.shipping + values.gift);
    const result = referralFee(values.category,values.date,total);
    return feeResult('预计每件销售佣金', fbaMoney(result.fee), result.name, [
      ['总销售价格',fbaMoney(total)],['百分比佣金',fbaMoney(result.percentFee)],['最低佣金',fbaMoney(result.minimum)],
    ]);
  });
}
