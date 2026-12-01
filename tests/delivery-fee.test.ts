import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import { calculateDeliveryFee, delivery2027RateTable, deliveryRateTable } from '../src/lib/delivery-fee';
import { FBA_RATES } from '../src/lib/delivery-rates';

const reference = vm.createContext({});
for (const name of ['fba-data','fba','size-2027']) {
  vm.runInContext(readFileSync(`public/amazon-fee-visualizer/${name}.js`, 'utf8'), reference);
}
const plain = (value: any) => JSON.parse(JSON.stringify(value));

test('all 2026 rate cells match the visualizer source', () => {
  assert.deepEqual(FBA_RATES, plain(vm.runInContext('FBA_RATES', reference)));
  for (const [type, category] of [['normal', 'standard'], ['apparel', 'apparel'], ['danger', 'hazmat']]) {
    for (const season of ['peak', 'non_peak']) {
      const table = deliveryRateTable(type, season);
      const rates = FBA_RATES[season === 'peak' ? 'peak' : 'regular'][category];
      for (const [column, band] of ['lt10', 'mid', 'high'].entries()) {
        assert.deepEqual(table.small_standard[band], rates.small.map(row => row[column]));
        assert.deepEqual(table.large_standard[band + '_pre3'], rates.large.slice(0, 12).map(row => row[column]));
        assert.equal(table.large_standard.post3_base[band], rates.large[12][column]);
        const bulky = ['small_oversize_0_50', 'large_oversize_0_50', 'super_oversize_0_50', 'super_oversize_50_70', 'super_oversize_70_150', 'super_oversize_gt_150'];
        bulky.forEach((key, index) => assert.equal(table[key].base[band], rates.bulky[index][column]));
      }
    }
  }
});

test('delivery totals match the visualizer across categories, prices, seasons and size boundaries', () => {
  const shapes = [[10, 5, .5], [18, 14, 8], [20, 1, 1], [37, 10, 2], [37.01, 10, 2], [59, 10, 2], [59.01, 10, 2], [97, 5, 2]];
  const weights = [.125,.25,.5,.75,1,1.25,1.5,2.25,2.75,3,3.01,20,50,50.01,51,51.01,70,70.01,71,71.01,150,150.01,151,151.01];
  for (const dimensions of shapes) for (const weight of weights) {
    reference.dimensions = dimensions;
    reference.actual = weight;
    const m = vm.runInContext('fbaMeasure(dimensions, actual)', reference);
    for (const [type, category] of [['normal','standard'], ['apparel','apparel'], ['danger','hazmat']]) {
      for (const season of ['peak','non_peak']) for (const price of [0,9.99,10,50,50.01]) for (const lithium of [false,true]) {
        const result = calculateDeliveryFee({ length: dimensions[0], width: dimensions[1], height: dimensions[2], actualWeight: weight, weightUnit: 'lb', priceUSD: price, productType: type, season, version: '2026', hasLithium: lithium });
        if (m.ambiguous) { assert.equal(result.fee, 'N/A'); assert.ok(result.error); continue; }
        Object.assign(reference, { period: season === 'peak' ? 'peak' : 'regular', category, price, lithium });
        const expected = vm.runInContext('fulfillmentAddons(fbaCharge(period, category, fbaMeasure(dimensions, actual).section, fbaMeasure(dimensions, actual).index, fbaMeasure(dimensions, actual).ship, fbaPriceIndex(price)).fee, lithium, true)', reference);
        assert.equal(result.totalShippingFee, expected.total, JSON.stringify({ dimensions, weight, type, season, price, lithium }));
        assert.equal(result.fuelUSD, expected.fuel);
        assert.equal(result.shipWeightOz, m.ship * 16);
      }
    }
  }
});

test('metric units and optional surcharge preserve reference calculation', () => {
  const input = { length: 10, width: 5, height: .5, actualWeight: 1, weightUnit: 'lb', priceUSD: 20, productType: 'normal', season: 'peak', version: '2026' };
  const base = calculateDeliveryFee(input);
  const metric = calculateDeliveryFee({ ...input, length: 25.4, width: 12.7, height: 1.27, lengthUnit: 'cm', widthUnit: 'cm', heightUnit: 'cm', actualWeight: 453.59237, weightUnit: 'g' });
  assert.equal(metric.totalShippingFee, base.totalShippingFee);
  assert.equal(calculateDeliveryFee({ ...input, surchargeUSD: 2 }).totalShippingFee, Math.round((base.totalShippingFee + 2) * 100) / 100);
  assert.ok(calculateDeliveryFee({ ...input, length: 0 }).error);
});

test('2027 delivery rate table matches all price bands and weight increments in the visualizer', () => {
  for (const [type, category] of [['normal','standard'], ['apparel','apparel'], ['danger','hazmat']]) {
    const table = delivery2027RateTable(type, 'non_peak')!;
    reference.category = category;
    const expected = vm.runInContext('FBA_RATES_2027[category]', reference);
    const increments = vm.runInContext('FBA_BULKY_INCREMENTS.regular2027', reference);
    const tiers = vm.runInContext('SIZE_2027_TIERS', reference);
    assert.equal(table.bulky.length, 10);
    for (const [column, band] of (['lt10','mid','high'] as const).entries()) {
      assert.deepEqual(table.small_standard[band], plain(expected.small.map((row: number[]) => row[column])));
      assert.deepEqual(table.large_standard[`${band}_pre3`], plain(expected.large.slice(0,12).map((row: number[]) => row[column])));
      assert.equal(table.large_standard.post3_base[band], expected.large[12][column]);
      table.bulky.forEach((row, index) => {
        assert.equal(row.tier, tiers[index][0]);
        assert.equal(row.limit, tiers[index][1]);
        assert.equal(row.base[band], expected.bulky[index][column]);
        assert.deepEqual([row.start,row.increment], plain(increments[index]));
      });
    }
  }
  assert.equal(delivery2027RateTable('normal', 'peak'), null);
});

test('2027 shipment estimates use new size tiers, price exclusions and handling conditions', () => {
  const small = { length:13.8, width:9, height:.7, actualWeight:.18, weightUnit:'lb', priceUSD:9, productType:'normal', season:'non_peak', version:'2027' };
  assert.equal(calculateDeliveryFee(small).fee, 2.72);
  assert.equal(calculateDeliveryFee({...small, categorySelect:'Computers'}).fee, 3.78);
  assert.equal(calculateDeliveryFee({...small, deliveryFeeCategory:'Media'}).lowPriceExcluded, true);
  assert.equal(calculateDeliveryFee({...small, categorySelect:'Computers', deliveryFeeCategory:'eligible'}).fee, 2.72);
  assert.equal(calculateDeliveryFee({...small, categorySelect:'Computers', priceUSD:50}).fee, 3.78);

  for (const [length, width, height, actualWeight] of [[35,5,3,4], [55,15,4,40], [65,20,7,62], [70,44,3,50], [112,50,4,100], [20,12,10,151]]) {
    const result = calculateDeliveryFee({...small,length,width,height,actualWeight,hasLithium:true});
    Object.assign(reference,{dimensions:[length,width,height],actualWeight});
    const expected = vm.runInContext(`
      (() => {
        const measured = measureForDate(dimensions, actualWeight, '2027-01-15');
        const fee = fbaCharge('regular2027', 'standard', measured.section, measured.index, measured.ship, 0).fee;
        return {fee, measured, tier:sizeTierName(measured,'2027-01-15'), addons:fulfillmentAddons(fee,true,true)};
      })()
    `, reference);
    assert.equal(result.tier, expected.tier);
    assert.equal(result.fee, expected.fee);
    assert.equal(result.totalShippingFee, expected.addons.total);
    assert.equal(result.surchargeSuggest, false);
    assert.equal(result.handling.includes('扁平'), !!expected.measured.flat);
    assert.equal(result.handling.includes('外伸'), !!expected.measured.overhang);
  }
});

test('automatic delivery ends at the end of the published rate window and preserves the prior holiday rates', () => {
  const input = { length:13.8, width:9, height:.7, actualWeight:.18, weightUnit:'lb', priceUSD:9, productType:'normal', autoSeason:true };
  assert.equal(calculateDeliveryFee(input,new Date(2026,3,16)).fuelUSD, 0);
  assert.ok(calculateDeliveryFee(input,new Date(2026,3,17)).fuelUSD > 0);
  assert.equal(calculateDeliveryFee(input,new Date(2027,0,14)).fee, 2.68);
  assert.equal(calculateDeliveryFee(input,new Date(2027,0,15)).fee, 2.72);
  assert.equal(calculateDeliveryFee(input,new Date(2027,9,14)).fee, 2.72);
  assert.equal(calculateDeliveryFee(input,new Date(2027,9,15)).fee, 'N/A');
  assert.equal(calculateDeliveryFee(input,new Date(2028,0,15)).rateUnavailable, true);
});
