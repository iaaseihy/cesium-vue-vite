import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.setDefaultTimeout(240000)
page.on('pageerror', (e) => console.log('PAGE', e.message.slice(0, 500)))
page.on('console', (e) => { if (e.type() === 'error') console.log(e.text().slice(0, 500)) })
await page.goto('http://localhost:4400/bake.html')
await page.waitForFunction(() => window.loaded)
const { report, glbs, atlas, preview } = await page.evaluate(() => window.bake())
await browser.close()
mkdirSync('/tmp/trees/out', { recursive: true })
for (const [id, data] of Object.entries(glbs)) writeFileSync(`/tmp/trees/out/${id}.glb`, Buffer.from(data, 'base64'))
writeFileSync('/tmp/trees/out/impostors.png', Buffer.from(atlas.split(',')[1], 'base64'))
writeFileSync('/tmp/shots/trees.png', Buffer.from(preview.split(',')[1], 'base64'))
console.log(JSON.stringify(report))
