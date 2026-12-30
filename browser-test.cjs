const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const fs = require("node:fs");
const base = "http://127.0.0.1:8000/";
const screenshotDir = "touchstone4-test-screenshots";
fs.mkdirSync(screenshotDir, {recursive: true});

(async () => {
  const browser = await chromium.launch({headless: true});
  const context = await browser.newContext({viewport: {width: 1365,height: 900}, deviceScaleFactor: 2});
  const page = await context.newPage();
  const jsErrors = [];
  page.on("pageerror", error => jsErrors.push(error.message));

  await page.goto(base+"products.html");
  await page.locator('[data-product="honey-oat-bread"]').click();
  await page.locator('[data-product="country-white-bread"]').click();
  assert.match(await page.locator("#favorites-status").innerText(),/2 favorites saved/);
  assert.deepEqual(await page.locator("#favorites-list li").allTextContents(),["Honey Oat Bread","Country White Bread"]);
  assert.equal(await page.locator('[data-product="honey-oat-bread"]').getAttribute("aria-pressed"),"true");
  await page.locator("#favorites-panel").screenshot({path:screenshotDir+"/screenshot-1.png"});
  await page.reload();
  assert.equal(await page.locator("#favorites-list li").count(),2);
  await page.locator('[data-product="honey-oat-bread"]').click();
  assert.match(await page.locator("#favorites-status").innerText(),/1 favorite saved/);
  await page.locator('[data-product="honey-oat-bread"]').click();
  assert.equal(await page.locator("#favorites-list li").count(),2);
  await page.locator("#favorites-preorder").click();
  await page.waitForURL("**/contact.html?favorites=1#form-heading");
  assert.match(await page.locator("#item-details").inputValue(),/Honey Oat Bread/);
  assert.match(await page.locator("#item-details").inputValue(),/Country White Bread/);
  assert.equal(await page.locator("#type-preorder").isChecked(),true);
  await page.locator("#type-event").check();
  await page.reload();
  assert.equal(await page.locator("#type-event").isChecked(),true);
  assert.equal(await page.locator("#contact-favorites-list li").count(),2);
  assert.match(await page.locator("#item-details").inputValue(),/Honey Oat Bread/);
  await page.locator("#contact-favorites").screenshot({path:screenshotDir+"/screenshot-3.png"});
  await page.locator("#name").fill("");
  await page.locator("#email").fill("bad-email");
  await page.locator("#item-details").fill("short");
  const oldURL = page.url();
  await page.getByRole("button",{name:"Send Request",exact:true}).click();
  assert.equal(page.url(),oldURL);
  assert.equal(await page.locator("#name-error").innerText(),"Enter your name.");
  assert.match(await page.locator("#email-error").innerText(),/valid email/);
  assert.match(await page.locator("#details-error").innerText(),/10/);
  assert.equal(await page.locator("#email").inputValue(),"bad-email");
  await page.locator("fieldset").first().screenshot({path:screenshotDir+"/screenshot-2.png"});
  await page.locator("#name").fill("Demo Customer");
  assert.equal(await page.locator("#name-error").isVisible(),false);
  await page.locator("#email").fill("demo@example.com");
  await page.locator("#item-details").fill("Two loaves for pickup next week.");
  await page.getByRole("button",{name:"Send Request",exact:true}).click();
  assert.match(await page.locator("#form-feedback").innerText(),/All fields passed validation/);
  assert.equal(await page.locator("#email-error").isVisible(),false);

  for (const width of [390,1365]) {
    await page.setViewportSize({width,height:900});
    for (const file of ["index.html","products.html","about.html","contact.html"]) {
      const response = await page.goto(base+file);
      assert.equal(response.status(),200,file);
      await page.waitForLoadState("load");
      assert.equal(await page.locator("nav a").count(),4,file);
      assert.equal(await page.locator("h1").count(),1,file);
      assert.equal(await page.locator("img").evaluateAll(imgs=>imgs.every(i=>i.complete && i.naturalWidth>0)),true,file);
      const dimensions = await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      assert.ok(dimensions.scroll<=dimensions.width+1, file+" overflows at "+width+": "+JSON.stringify(dimensions));
    }
  }
  await page.goto(base+"products.html");
  await page.locator("#clear-favorites").click();
  assert.match(await page.locator("#favorites-status").innerText(),/No favorites saved yet/);
  await page.reload();
  assert.equal(await page.locator("#favorites-list li").count(),0);
  assert.deepEqual(jsErrors,[]);
  console.log("Browser tests passed: favorites, restore, cross-page prefill, saved request type, validation, correction, all pages at 390px and 1365px, and no uncaught JS errors.");
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
