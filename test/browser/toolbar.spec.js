import { test, expect } from "@playwright/test"

function visit(page, placement) {
  return page.goto(placement === undefined ? "/" : `/?toolbar=${encodeURIComponent(JSON.stringify(placement))}`)
}

function neighbors(page) {
  return page.locator("lexxy-toolbar > :has(> button[name='variable'])").evaluate((dropdown) => {
    const nameOf = (item) => item && (item.name || item.querySelector("button").name)
    return [ nameOf(dropdown.previousElementSibling), nameOf(dropdown.nextElementSibling) ]
  })
}

test("the button is last on the left side of the toolbar by default", async ({ page }) => {
  await visit(page)

  expect(await neighbors(page)).toEqual([ "divider", "undo" ])

  const divider = await page.locator("button[name='divider']").boundingBox()
  const variable = await page.locator("button[name='variable']").boundingBox()
  const undo = await page.locator("button[name='undo']").boundingBox()
  expect(variable.x - (divider.x + divider.width)).toBeLessThan(20)
  expect(undo.x - (variable.x + variable.width)).toBeGreaterThan(100)
})

test("the button can go before or after another button", async ({ page }) => {
  await visit(page, { before: "bold" })
  expect(await neighbors(page)).toEqual([ "file", "bold" ])

  await visit(page, { after: "link" })
  expect(await neighbors(page)).toEqual([ "link", "quote" ])
})

test("the button goes at the end when the named button is missing", async ({ page }) => {
  await visit(page, { before: "nope" })

  expect((await neighbors(page))[1]).toBeNull()
})

test("the button can be removed while the prompt still works", async ({ page }) => {
  await visit(page, false)
  await page.locator("lexxy-editor [contenteditable='true']").pressSequentially("{{")

  await expect(page.locator(".lexxy-prompt-menu--visible")).toBeVisible()
  await expect(page.locator("button[name='variable']")).toHaveCount(0)
})

test("the menu opens under the button", async ({ page }) => {
  await visit(page)
  await page.locator("button[name='variable']").click()

  const button = await page.locator("button[name='variable']").boundingBox()
  const menu = await page.locator(".lexxy-variables-menu").boundingBox()
  expect(Math.abs(menu.x - button.x)).toBeLessThan(2)
})

for (const placement of [ { before: "undo" }, { after: "redo" } ]) {
  test(`the menu stays inside a narrow editor with ${JSON.stringify(placement)}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 })
    await visit(page, placement)
    await page.locator("button[name='variable']").click()

    const menu = await page.locator(".lexxy-variables-menu").boundingBox()
    const editor = await page.locator("lexxy-editor").boundingBox()
    expect(menu.x).toBeGreaterThanOrEqual(editor.x)
    expect(menu.x + menu.width).toBeLessThanOrEqual(editor.x + editor.width)
  })
}

for (const placement of [ { before: "undo" }, { before: "bold" }, { after: "table" } ]) {
  test(`the toolbar keeps its order when a narrow editor reconnects with ${JSON.stringify(placement)}`, async ({ page }) => {
    await visit(page, placement)
    const order = await toolbarOrder(page)

    await page.setViewportSize({ width: 360, height: 700 })
    await expect(page.locator("lexxy-toolbar")).toHaveAttribute("overflowing")
    await page.locator("lexxy-editor").evaluate((editor) => {
      const parent = editor.parentNode
      editor.remove()
      parent.prepend(editor)
    })
    await expect(page.locator("button[name='variable']")).toBeVisible()
    await page.setViewportSize({ width: 1280, height: 700 })

    await expect.poll(() => toolbarOrder(page)).toEqual(order)
    await page.locator("button[name='variable']").click()
    await expect(page.locator(".lexxy-variables-menu")).toBeVisible()
  })
}

function toolbarOrder(page) {
  return page.locator("lexxy-toolbar").evaluate((toolbar) => {
    return Array.from(toolbar.children, (item) => item.name || item.querySelector("button").name)
  })
}
