import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const modules = ['fee-form','fba-data','fba','size-2027','lowstock','inbound','remote','returns','awd','promotions','referral','extra','storage'];
const context = vm.createContext({});
for (const name of modules) {
  vm.runInContext(readFileSync(`public/amazon-fee-visualizer/${name}.js`, 'utf8'), context, {filename:`${name}.js`});
}
const evaluate = (expression: string) => vm.runInContext(expression, context);

test('2027 FBA switches by shipment date, including price exclusions and weight increments', () => {
  assert.equal(evaluate("fbaPeriod('2027-01-14')"), 'peak');
  assert.equal(evaluate("fbaPeriod('2027-01-15')"), 'regular2027');
  assert.equal(evaluate("fbaPeriod('2027-10-15')"), undefined);
  assert.equal(evaluate("fbaPriceIndex(9.99,'regular2027','computers')"), 1);
  assert.equal(evaluate("fbaPriceIndex(9.99,'peak','computers')"), 0);
  assert.equal(evaluate("fbaPriceIndex(50,'regular2027')"), 1);
  assert.equal(evaluate("fbaCharge('regular2027','standard','small',1,0.18,0).fee"), 2.72);
  assert.equal(evaluate("fbaCharge('regular2027','standard','bulky',5,65.47,2).fee"), 36.55);
});

test('2027 size classification and inbound placement use the new bulky tiers', () => {
  assert.equal(evaluate("sizeTierName(measureForDate([35,5,3],10,'2027-01-14'),'2027-01-14')"), '小号大件 · ≤50 磅');
  assert.equal(evaluate("sizeTierName(measureForDate([35,5,3],10,'2027-01-15'),'2027-01-15')"), '中号大件');
  assert.equal(evaluate("measureForDate([28,24,2],10,'2027-01-15').index"), 0);
  assert.equal(evaluate("measureForDate([28.01,24,2],10,'2027-01-15').index"), 1);
  assert.equal(evaluate("measureForDate([37,25,3],10,'2027-01-15').flat"), false);
  assert.equal(evaluate("measureForDate([70,44,3],50,'2027-01-15').flat"), true);
  assert.equal(evaluate("measureForDate([70,44,3],50,'2027-01-15').overhang"), true);
  assert.equal(evaluate("placementEstimate('one',measureForDate([30,3,2],4,'2027-01-15'),100,'2027-01-15').high"), 160);
  assert.equal(evaluate("placementEstimate('optimized',measureForDate([30,3,2],4,'2027-01-15'),100,'2027-01-15').high"), 0);
});

test('2027 low inventory requires both shipment windows below 28 days', () => {
  const estimate = (after: number) => evaluate(`lowstockEstimate({date:'2027-02-01',inventory:360,before:560,after:${after},qty:20,exempt:'no'},[9,5,1],.42)`);
  assert.equal(estimate(420).total, 7.20);
  assert.equal(estimate(360).total, 0);
  assert.equal(estimate(0).total, 0);
  assert.equal(evaluate("lowstockEstimate({date:'2027-01-31',long:14,short:10,qty:1},[9,5,1],.42).rate"), .70);
});

test('remote and returns rates match published fee examples', () => {
  assert.equal(evaluate("remoteUnitRate('CAD','regular2027',measureForDate([5,4,.5],.12,'2027-01-15'))"), 8.95);
  assert.equal(evaluate("remoteUnitRate('BRL','peak',fbaMeasure([5,4,.5],.12))"), 37);
  assert.equal(evaluate("remoteUnitRate('MXN','regular2027',measureForDate([4,3,2],151,'2027-01-15'))"), null);
  assert.equal(evaluate("returnsRate(measureForDate([13.8,9,.7],.18,'2027-02-01'),false,true)"), 1.84);
  assert.equal(evaluate("returnChargeableUnits(1000,120,10,0)"), 20);
  assert.equal(evaluate("returnChargeableUnits(24,18,10,0)"), 0);
});

test('AWD, promotions and referral calculations match published examples', () => {
  const box = evaluate("awdTransport('2027-02-01','box',1309,13)");
  assert.equal(box.base + box.fuel, 12.92);
  const pallet = evaluate("awdTransport('2027-02-01','pallet',1309,322.6)");
  assert.equal(pallet.base + pallet.fuel, 96.82);
  assert.equal(evaluate("awdInboundRate('2027-01-31','pallet')"), 1.05);
  assert.equal(evaluate("awdInboundRate('2027-02-01','pallet')"), .93);
  assert.equal(evaluate("promoEstimate('deal',{event:'regular',days:14,sales:4200}).variable"), 42);
  assert.equal(evaluate("promoEstimate('coupon',{sales:100500}).variable"), 2000);
  assert.equal(evaluate("promoEstimate('buyxy',{sales:4200,date:'2027-01-14'}).upfront"), 0);
  assert.equal(evaluate("promoEstimate('buyxy',{sales:4200,date:'2027-01-15'}).variable"), 84);
  assert.equal(evaluate("referralFee('printer','2026-11-04',500).fee"), 60);
  assert.equal(evaluate("referralFee('printer','2026-11-05',500).fee"), 39);
  assert.equal(evaluate("referralFee('watch','2027-01-15',7000).fee"), 405);
});

test('oversize handling uses the inline rate card and allows explicit overrides', () => {
  const fees = evaluate("extra2027Estimate(measureForDate([70,44,3],50,'2027-01-15'))");
  assert.equal(fees.flat, 10.48);
  assert.equal(fees.overhang, 3.45);
  const override = evaluate("extra2027Estimate(measureForDate([70,44,3],50,'2027-01-15'),0,4)");
  assert.equal(override.flat, 0);
  assert.equal(override.overhang, 4);
  const normal = evaluate("extra2027Estimate(measureForDate([37,25,3],10,'2027-01-15'))");
  assert.equal(normal.flat, 0);
  assert.equal(normal.overhang, 0);
});
