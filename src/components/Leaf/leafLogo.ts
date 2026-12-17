/**
 * 绿叶 Leaf 标识：一片带叶柄、略微弯曲的叶子（不追求标准对称），叶面一侧略亮、主脉随叶身弯曲、几条细侧脉；
 * 白色叶脉的画法与首页背景飘叶（LeafField.drawLeaf）一致，颜色更饱满以突出主角。
 *
 * 同一图形还以静态形式写在 index.html（加载界面 .lb-main）与 public/assets/favicon.svg 中，修改时请同步。
 */
export function leafLogoSvg(): string {
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g class="lm-leaf">
    <path d="M17 47.5 Q13.5 52.5 8 56.5" fill="none" stroke="#14a457" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M17 47.5 C7.5 38 11 17.5 30 10 C40 6.2 50 8.5 57.5 13.5 C52.5 16 50.5 22 46 29 C39 40 28.5 50.5 17 47.5Z" fill="#1bb964"/>
    <path d="M17 47.5 C7.5 38 11 17.5 30 10 C40 6.2 50 8.5 57.5 13.5 C42 14 26.5 28 17 47.5Z" fill="#ffffff" fill-opacity=".13"/>
    <path class="lm-vein" d="M17.5 47 C24 31 37 16.5 56 13.5" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.7" stroke-linecap="round"/>
    <path class="lm-vein" d="M22.5 36 Q18.5 29.5 20 22 M29.5 26.5 Q27 20 29.5 14 M38.5 19.5 Q38 14.5 41 10.5 M25.5 32.5 Q33 35 39.5 31.5 M34 22.5 Q41 25 47.5 21.5" fill="none" stroke="#ffffff" stroke-opacity=".42" stroke-width="1" stroke-linecap="round"/>
  </g>
</svg>`
}
