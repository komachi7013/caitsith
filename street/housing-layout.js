import { MathUtils } from "three";
// The market and service court moved together to leave a continuous route
// through the residential block, keeping the original 203 interior in place.
export const extension = 14;
export const stairs = {
  x: 2.095,
  foot: 11.8,
  head: 6.9,
  run: 0.245,
  rise: 0.125,
  count: 20,
};
export function onSteps(z) {
  return MathUtils.clamp((stairs.foot - z) / stairs.run, 0, stairs.count);
}
export function stepHeight(z) {
  return Math.ceil(onSteps(z)) * stairs.rise;
}
export function homeRoute(p) {
  const step = (z, text, x = stairs.x) => ({ x, z, text });
  if (p.y < 2.43) {
    if (p.x < 1.28 && p.z < 12.36)
      return step(12.93, "通りに戻り、外階段の下へ", 0.24);
    if (p.z > 12.42 || p.x < 1.35)
      return step(12.35, "住宅街を進み、右手の朝凪荘の外階段へ");
    return step(6.4, "青い手すりの間を歩いて2階へ");
  }
  if (p.z > -0.9) return step(-1.95, "201・202号室の前を通り、奥の仕切りへ");
  if (p.z > -3.18) return step(-4.16, "白い縁の仕切りを跳び越えてベランダへ");
  if (p.z > -4.36 || p.z < -5.71)
    return step(-5.08, "明かりの漏れる203号室の窓へ");
  return step(-5.08, "開いた窓から203号室に忍び込む", 3.98);
}
