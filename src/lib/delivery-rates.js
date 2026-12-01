// Synced from public/amazon-fee-visualizer/{fba-data,fba,size-2027}.js.
// 2026 美国站 FBA 配送费。每行依次为售价 < $10、$10–$50、> $50。
// 数据依据 README.md 所列的四张“2026 年美国亚马逊物流配送费用变更”截图。
const FBA_RATES = {
  regular: {
    standard: {
      small: [
        [2.43,3.32,3.58],[2.49,3.42,3.68],[2.56,3.45,3.71],[2.66,3.54,3.80],
        [2.77,3.68,3.94],[2.82,3.78,4.04],[2.92,3.91,4.17],[2.95,3.96,4.22]
      ],
      large: [
        [2.91,3.73,3.99],[3.13,3.95,4.21],[3.38,4.20,4.46],[3.78,4.60,4.86],
        [4.22,5.04,5.30],[4.60,5.42,5.68],[4.75,5.57,5.83],[5.00,5.82,6.08],
        [5.10,5.92,6.18],[5.28,6.10,6.36],[5.44,6.26,6.52],[5.85,6.67,6.93],
        [6.15,6.97,7.23]
      ],
      bulky: [[6.78,7.55,7.55],[8.58,9.35,9.35],[25.56,26.33,26.33],[36.55,37.32,37.32],[50.55,51.32,51.32],[194.18,194.95,194.95]]
    },
    apparel: {
      small: [[2.62,3.51,3.77],[2.64,3.54,3.80],[2.68,3.59,3.85],[2.81,3.69,3.95],[3.00,3.91,4.17],[3.10,4.09,4.35],[3.20,4.20,4.46],[3.30,4.25,4.51]],
      large: [[3.48,4.30,4.56],[3.68,4.50,4.76],[3.90,4.72,4.98],[4.35,5.17,5.43],[5.05,5.87,6.13],[5.22,6.04,6.30],[5.32,6.14,6.40],[5.43,6.25,6.51],[5.78,6.60,6.86],[5.90,6.72,6.98],[5.95,6.77,7.03],[6.08,6.90,7.16],[6.15,6.97,7.23]],
      bulky: [[6.78,7.55,7.55],[8.58,9.35,9.35],[25.56,26.33,26.33],[36.55,37.32,37.32],[50.55,51.32,51.32],[194.18,194.95,194.95]]
    },
    hazmat: {
      small: [[3.40,4.29,4.55],[3.43,4.36,4.62],[3.48,4.37,4.63],[3.55,4.43,4.69],[3.64,4.55,4.81],[3.65,4.61,4.87],[3.73,4.72,4.98],[3.77,4.78,5.04]],
      large: [[3.73,4.55,4.81],[3.94,4.76,5.02],[4.17,4.99,5.25],[4.37,5.19,5.45],[4.82,5.64,5.90],[5.20,6.02,6.28],[5.35,6.17,6.43],[5.49,6.31,6.57],[5.56,6.38,6.64],[5.74,6.56,6.82],[5.90,6.72,6.98],[6.31,7.13,7.39],[6.61,7.43,7.69]],
      bulky: [[7.50,8.27,8.27],[9.30,10.07,10.07],[27.67,28.44,28.44],[39.76,40.53,40.53],[57.68,58.45,58.45],[218.76,219.53,219.53]]
    }
  },
  peak: {
    standard: {
      small: [[2.62,3.51,3.77],[2.68,3.61,3.87],[2.76,3.65,3.91],[2.86,3.74,4.00],[2.98,3.89,4.15],[3.03,3.99,4.25],[3.14,4.13,4.39],[3.17,4.18,4.44]],
      large: [[3.15,3.97,4.23],[3.39,4.21,4.47],[3.66,4.48,4.74],[4.07,4.89,5.15],[4.52,5.34,5.60],[4.91,5.73,5.99],[5.07,5.89,6.15],[5.33,6.15,6.41],[5.47,6.29,6.55],[5.67,6.49,6.75],[5.84,6.66,6.92],[6.26,7.08,7.34],[6.69,7.51,7.77]],
      bulky: [[7.82,8.59,8.59],[9.62,10.39,10.39],[28.29,29.06,29.06],[39.36,40.13,40.13],[54.97,55.74,55.74],[202.69,203.46,203.46]]
    },
    apparel: {
      small: [[2.85,3.74,4.00],[2.87,3.77,4.03],[2.93,3.84,4.10],[3.06,3.94,4.20],[3.27,4.18,4.44],[3.37,4.36,4.62],[3.49,4.49,4.75],[3.59,4.54,4.80]],
      large: [[3.79,4.61,4.87],[4.00,4.82,5.08],[4.23,5.05,5.31],[4.69,5.51,5.77],[5.42,6.24,6.50],[5.59,6.41,6.67],[5.71,6.53,6.79],[5.82,6.64,6.90],[6.22,7.04,7.30],[6.34,7.16,7.42],[6.41,7.23,7.49],[6.54,7.36,7.62],[6.82,7.64,7.90]],
      bulky: [[7.82,8.59,8.59],[9.62,10.39,10.39],[28.29,29.06,29.06],[39.36,40.13,40.13],[54.97,55.74,55.74],[202.69,203.46,203.46]]
    },
    hazmat: {
      small: [[3.74,4.63,4.89],[3.80,4.73,4.99],[3.88,4.77,5.03],[3.98,4.86,5.12],[4.10,5.01,5.27],[4.14,5.10,5.36],[4.25,5.24,5.50],[4.32,5.33,5.59]],
      large: [[4.32,5.14,5.40],[4.56,5.38,5.64],[4.82,5.64,5.90],[5.04,5.86,6.12],[5.51,6.33,6.59],[5.91,6.73,6.99],[6.08,6.90,7.16],[6.24,7.06,7.32],[6.33,7.15,7.41],[6.53,7.35,7.61],[6.70,7.52,7.78],[7.12,7.94,8.20],[7.51,8.33,8.59]],
      bulky: [[9.06,9.83,9.83],[10.86,11.63,11.63],[31.71,32.48,32.48],[43.86,44.63,44.63],[64.04,64.81,64.81],[230.84,231.61,231.61]]
    }
  }
};
const FBA_SMALL_LIMITS_OZ=[2,4,6,8,10,12,14,16];
const FBA_LARGE_LIMITS_LB=[.25,.5,.75,1,1.25,1.5,1.75,2,2.25,2.5,2.75,3,20];

// 美国站 2027 非旺季配送费，2027-01-15 至 2027-10-14。列为 < $10、$10–$50、> $50。
// https://sellercentral.amazon.com/help/hub/reference/external/GABBX6GZPA8MSZGW
const FBA_RATES_2027 = {
  standard: {
    small: [[2.64,3.75,4.31],[2.72,3.78,4.34],[2.8,3.92,4.47],[2.83,3.97,4.53],[2.87,4.06,4.62],[2.92,4.16,4.73],[2.96,4.3,4.85],[2.99,4.32,4.88]],
    large: [[2.91,3.79,4.35],[3.13,4.01,4.57],[3.38,4.26,4.83],[3.78,4.67,5.23],[4.22,5.19,5.75],[4.6,5.57,6.14],[4.75,5.72,6.29],[5,5.98,6.54],[5.1,6.08,6.64],[5.28,6.26,6.83],[5.44,6.42,6.99],[5.85,6.85,7.41],[6.15,7.16,7.73]],
    bulky: [[6.73,7.51,7.51],[6.88,7.66,7.66],[9.09,9.88,9.88],[9.31,10.09,10.09],[13.44,14.22,14.22],[27.36,28.15,28.15],[37.97,38.75,38.75],[62.97,63.75,63.75],[71.09,71.87,71.87],[190.5,191.28,191.28]],
  },
  apparel: {
    small: [[2.83,3.92,4.54],[2.85,3.95,4.57],[2.9,4.01,4.62],[3.03,4.11,4.72],[3.17,4.25,4.74],[3.27,4.43,4.92],[3.38,4.55,5.03],[3.48,4.6,5.08]],
    large: [[3.53,4.36,4.93],[3.74,4.57,5.13],[3.96,4.79,5.35],[4.42,5.25,5.81],[5.13,5.96,6.52],[5.3,6.13,6.69],[5.4,6.23,6.8],[5.51,6.34,6.91],[5.87,6.7,7.26],[5.99,6.82,7.38],[6.04,6.87,7.44],[6.17,7,7.57],[6.24,7.07,7.64]],
    bulky: null,
  },
  hazmat: {
    small: [[3.57,4.59,5.15],[3.62,4.61,5.17],[3.69,4.75,5.32],[3.71,4.8,5.37],[3.74,4.88,5.45],[3.75,4.97,5.54],[3.79,5.01,5.57],[3.83,5.04,5.6]],
    large: [[3.73,4.62,5.18],[3.94,4.83,5.4],[4.17,5.06,5.63],[4.37,5.27,5.83],[4.82,5.79,6.36],[5.2,6.18,6.74],[5.35,6.33,6.9],[5.49,6.47,7.04],[5.56,6.55,7.11],[5.74,6.73,7.29],[5.9,6.89,7.45],[6.31,7.32,7.88],[6.61,7.63,8.2]],
    bulky: [[7.46,8.24,8.24],[7.61,8.39,8.39],[9.83,10.61,10.61],[10.04,10.82,10.82],[15.58,16.36,16.36],[30.62,31.4,31.4],[45.21,45.99,45.99],[70.21,70.99,70.99],[78.33,79.11,79.11],[215.44,216.23,216.23]],
  },
};
FBA_RATES_2027.apparel.bulky = FBA_RATES_2027.standard.bulky;
const FBA_BULKY_LABELS=['小号大件 · ≤50 磅','大号大件 · ≤50 磅','超大件 · ≤50 磅','超大件 · >50–70 磅','超大件 · >70–150 磅','超大件 · >150 磅'];
function fbaPriceIndex(price, period, feeCategory = 'eligible') {
  return price < 10 ? (period === 'regular2027' && feeCategory !== 'eligible' ? 1 : 0) : price <= 50 ? 1 : 2;
}
function fbaMeasure(dimensions,actual,dimOverride=NaN){const [L,M,S]=[...dimensions].sort((a,b)=>b-a),girth=2*(M+S),lengthGirth=L+girth,standardDim=Number.isFinite(dimOverride)?dimOverride:L*M*S/139,bulkyDim=Number.isFinite(dimOverride)?dimOverride:L*Math.max(M,2)*Math.max(S,2)/139,standardWeight=Math.max(actual,standardDim),bulkyWeight=Math.max(actual,bulkyDim);let section,index,ship;
 if(actual*16<=16&&L<=15&&M<=12&&S<=.75){section='small';ship=actual;index=FBA_SMALL_LIMITS_OZ.findIndex(x=>actual*16<=x+1e-9);}
 else if(standardWeight<=20&&L<=18&&M<=14&&S<=8){section='large';ship=standardWeight;index=FBA_LARGE_LIMITS_LB.findIndex(x=>ship<=x+1e-9);}
 else if(bulkyWeight<=50&&L<=37&&M<=28&&S<=20&&lengthGirth<=130){section='bulky';ship=bulkyWeight;index=0;}
 else if(bulkyWeight<=50&&L<=59&&M<=33&&S<=33&&lengthGirth<=130){section='bulky';ship=bulkyWeight;index=1;}
 else{section='bulky';ship=actual>150?actual:bulkyWeight;index=actual>150?5:ship>70?4:ship>50?3:2;}
 return{L,M,S,girth,lengthGirth,standardDim,bulkyDim,ship,section,index,special:section==='bulky'&&index>=2&&ship<=150&&(L>96||lengthGirth>130),ambiguous:actual<=150&&ship>150};}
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
// https://sellercentral.amazon.com/gp/help/external/GG5KW835AHDJCH8W
const SIZE_2027_DATE = '2027-01-15';
/** @type {[string, number, number, number, number, number][]} */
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
  if (date < SIZE_2027_DATE || m.section !== 'bulky') return { ...m, flat: false, overhang: false };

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
export { FBA_RATES, FBA_BULKY_INCREMENTS, SIZE_2027_DATE, SIZE_2027_TIERS, fbaMeasure, measureForDate, sizeTierName, fbaCharge, fbaRateCard, fbaPriceIndex, fulfillmentAddons };
