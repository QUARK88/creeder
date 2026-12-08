const fs = require("fs")
const path = require("path")
let font
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "religions.json"), "utf8"))
const maxWidth = 352
const maxHeight = 64
const maxSize = 48
const minSize = 16
const step = 1
const dryRun = false
function measure(lines, size) {
    return Math.max(...lines.map(line => font.layout(line).advanceWidth * size / font.unitsPerEm))
}
function getBestLayout(name) {
    const words = name.split(" ")
    const layouts = [[name]]
    for (let i = 1; i < words.length; i++) {
        const lines = [
            words.slice(0, i).join(" "),
            words.slice(i).join(" ")
        ]
        const difference = Math.abs(measure(lines.slice(0, 1), 48) - measure(lines.slice(1), 48))
        layouts.push({ lines, difference })
    }
    for (let size = maxSize; size >= minSize; size -= step) {
        const fitting = layouts
            .filter(layout => {
                const lines = Array.isArray(layout) ? layout : layout.lines
                return lines.length * size * 1.1 <= maxHeight && measure(lines, size) <= maxWidth
            })
        if (fitting.length) {
            fitting.sort((a, b) => {
                if (Array.isArray(a)) return -1
                if (Array.isArray(b)) return 1
                return a.difference - b.difference
            })
            const best = fitting[0]
            return { lines: Array.isArray(best) ? best : best.lines, size }
        }
    }
    return { lines: [name], size: minSize }
}
function escapeXml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}
async function main() {
    const fontkitModule = await import("fontkit")
    const fontkit = fontkitModule.default ?? fontkitModule
    const fontFile = path.join(__dirname, "fonts", "Gobold Bold.otf")
    if (!fs.existsSync(fontFile)) throw new Error("Gobold font file not found.")
    font = fontkit.openSync(fontFile)
    let removed = 0
    let created = 0
    let preserved = 0
    for (const [group, { color, religions }] of Object.entries(data)) {
        const folder = path.join(__dirname, group)
        fs.mkdirSync(folder, { recursive: true })
        const expected = new Set(religions)
        for (const file of fs.readdirSync(folder)) {
            const filePath = path.join(folder, file)
            const extension = path.extname(file).toLowerCase()
            const name = path.parse(file).name
            if (![".svg", ".png"].includes(extension)) continue
            if (!fs.statSync(filePath).isFile()) continue
            if (expected.has(name)) continue
            console.log(`${dryRun ? "[DRY RUN] Would delete:" : "Deleting:"} ${group}/${file}`)
            if (!dryRun) fs.unlinkSync(filePath)
            removed++
        }
        for (const religion of religions) {
            const svgFile = path.join(folder, `${religion}.svg`)
            if (fs.existsSync(svgFile)) {
                preserved++
                continue
            }
            const { lines, size } = getBestLayout(religion)
            const lineHeight = size * 1.1
            const startY = 336 - (lines.length - 1) * lineHeight / 2
            const text = lines.map((line, i) =>
                `<tspan x="192" y="${startY + i * lineHeight}">${escapeXml(line)}</tspan>`
            ).join("\n        ")
            const svg = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 384 384">
    <rect width="384" height="384" fill="#ffffff"/>
    <rect y="288" width="384" height="96" fill="${color}"/>
    <text font-family="Gobold Bold" font-weight="bold" font-size="${size}" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">
        ${text}
    </text>
</svg>`
            fs.writeFileSync(svgFile, svg)
            console.log(`Created: ${group}/${religion}.svg`)
            created++
        }
    }
    console.log(`\nSynchronization ${dryRun ? "preview" : "complete"}.`)
    console.log(`Existing SVGs preserved: ${preserved}`)
    console.log(`New SVGs created: ${created}`)
    console.log(`${dryRun ? "Files that would be deleted" : "Files deleted"}: ${removed}`)
}
main().catch(console.error)