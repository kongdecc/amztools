import { FBA_BULKY_INCREMENTS, SIZE_2027_DATE, SIZE_2027_TIERS, measureForDate, sizeTierName, fbaCharge, fbaRateCard, fbaPriceIndex, fulfillmentAddons } from './delivery-rates';
import { getDeliverySeason } from './delivery-season';

export const DELIVERY_LOW_PRICE_EXCLUSIONS = {
  Automotive: '汽车和户外动力设备',
  'Small Appliances': '小型电器',
  'Musical Instruments': '乐器和影音制作',
  Media: '媒介类商品（图书、DVD、音乐、软件和视频）',
  Computers: '电脑',
};

export const DELIVERY_2027_UNAVAILABLE = '此时段的 FBA 配送费率尚未录入。可切换至已公布的费率时段，或在利润计算中填写已知配送费。';
export { SIZE_2027_TIERS };

function rateCategory(productType: string) {
  return productType === 'danger' ? 'hazmat' : productType === 'apparel' ? 'apparel' : 'standard';
}

export function calculateDeliveryFee(inputs: any, date = new Date()) {
  const length = (value: any, unit: string) => (parseFloat(value) || 0) / (unit === 'cm' ? 2.54 : 1);
  const dimensions = [length(inputs.length, inputs.lengthUnit), length(inputs.width, inputs.widthUnit), length(inputs.height, inputs.heightUnit)];
  const actual = (parseFloat(inputs.actualWeight) || 0) * ({ lb: 1, oz: 1 / 16, g: 1 / 453.59237, kg: 1000 / 453.59237 }[inputs.weightUnit as string] ?? 1 / 16);
  const settings = inputs.autoSeason ? getDeliverySeason(date) : inputs;
  const is2027 = settings.version === '2027';
  const rateUnavailable = is2027 && (settings.season === 'peak' || !!inputs.autoSeason && date >= new Date(2027, 9, 15));
  const sizeDate = is2027 ? SIZE_2027_DATE : '2026-01-15';
  const measurement = measureForDate(dimensions, actual, sizeDate);
  const period = is2027 ? 'regular2027' : settings.season === 'peak' ? 'peak' : 'regular';
  const valid = [actual, ...dimensions].every(value => Number.isFinite(value) && value > 0) && !measurement.ambiguous && !rateUnavailable;
  const price = parseFloat(inputs.priceUSD) || 0;
  const feeCategory = inputs.deliveryFeeCategory && inputs.deliveryFeeCategory !== 'auto'
    ? inputs.deliveryFeeCategory : inputs.categorySelect;
  const excludedCategory = Object.hasOwn(DELIVERY_LOW_PRICE_EXCLUSIONS, feeCategory);
  const priceIndex = fbaPriceIndex(price, period, excludedCategory ? feeCategory : 'eligible');
  const charge = valid ? fbaCharge(period, rateCategory(inputs.productType), measurement.section, measurement.index, measurement.ship, priceIndex) : { fee: 0 };
  const fuelApplies = valid && (!inputs.autoSeason || date >= new Date(2026, 3, 17));
  const addons = fulfillmentAddons(charge.fee, valid && !!inputs.hasLithium, fuelApplies);
  const surcharge = parseFloat(inputs.surchargeUSD) || 0;
  const handling = [measurement.flat && '扁平商品处理费', measurement.overhang && '外伸商品处理费'].filter(Boolean).join('、');
  return {
    tier: !is2027 && measurement.section === 'bulky' ? (['小号大件','大号大件'][measurement.index] ?? '超大件')
      : sizeTierName(measurement, sizeDate),
    shipWeightOz: measurement.ship * 16,
    fee: valid ? charge.fee : 'N/A',
    lithiumUSD: addons.lithium,
    fuelUSD: addons.fuel,
    totalShippingFee: rateUnavailable ? 0 : Math.round((addons.total + surcharge) * 100) / 100,
    surchargeSuggest: measurement.special,
    handling,
    lowPriceExcluded: is2027 && price < 10 && excludedCategory,
    rateUnavailable,
    error: rateUnavailable ? DELIVERY_2027_UNAVAILABLE
      : measurement.ambiguous ? '体积重量超过 150 磅、实际重量未超过 150 磅，请以卖家平台核对。' : !valid ? '请填写大于 0 的包装尺寸和商品重量。' : '',
  };
}

const bands = (row: number[]) => ({ lt10: row[0], mid: row[1], high: row[2] });

function standardRateTable(rates: { small: number[][]; large: number[][] }) {
  const columns = (rows: number[][]) => ({ lt10: rows.map(row => row[0]), mid: rows.map(row => row[1]), high: rows.map(row => row[2]) });
  const large = columns(rates.large.slice(0, 12));
  return {
    small_standard: { steps: [2,4,6,8,10,12,14,16], ...columns(rates.small) },
    large_standard: { pre3_steps_oz: [4,8,12,16,20,24,28,32,36,40,44,48], lt10_pre3: large.lt10, mid_pre3: large.mid, high_pre3: large.high, post3_base: bands(rates.large[12]), post3_increment_per_4oz: .08, post3_increment_per_half_lb: .16 },
  };
}

export function deliveryRateTable(productType: string, season: string) {
  const rates = fbaRateCard(season === 'peak' ? 'peak' : 'regular', rateCategory(productType));
  return {
    ...standardRateTable(rates),
    small_oversize_0_50: { base: bands(rates.bulky[0]), per_lb: .38 },
    large_oversize_0_50: { base: bands(rates.bulky[1]), per_lb: .38 },
    super_oversize_0_50: { base: bands(rates.bulky[2]), per_lb: .38 },
    super_oversize_50_70: { base: bands(rates.bulky[3]), start_lb: 51, per_lb: .75 },
    super_oversize_70_150: { base: bands(rates.bulky[4]), start_lb: 71, per_lb: .75 },
    super_oversize_gt_150: { base: bands(rates.bulky[5]), start_lb: 151, per_lb: .19 },
  };
}

export function delivery2027RateTable(productType: string, season: string) {
  if (season === 'peak') return null;
  const rates = fbaRateCard('regular2027', rateCategory(productType));
  return {
    ...standardRateTable(rates),
    bulky: SIZE_2027_TIERS.map(([tier, limit], index) => {
      const [start, increment] = FBA_BULKY_INCREMENTS.regular2027[index];
      return {tier, limit, start, increment, base: bands(rates.bulky[index])};
    }),
  };
}
