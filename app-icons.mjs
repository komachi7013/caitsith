import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
for (const width of [192, 512]) {
  const page = await browser.newPage({ viewport: { width, height: width } });
  await page.setContent(
    "<style>body{margin:0}svg{width:100%;height:100%}</style>" +
      readFileSync("public/cat.svg", "utf8"),
  );
  await page.screenshot({ path: "public/cat-" + width + ".png" });
}
await browser.close();
