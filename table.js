
const fs = require("fs")
const path = require("path")
const sharp = require("sharp")
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "religions.json"), "utf8"))
const size = 384
const columns = 18
const entries = []
for (const [group, { religions }] of Object.entries(data)) {
    for (const religion of religions) {
        const file = path.join(__dirname, group, `${religion}.png`)
        if (!fs.existsSync(file)) throw new Error(`Missing image: ${file}`)
        entries.push(file)
    }
}
const rows = Math.ceil(entries.length / columns)
async function main() {
    const composites = entries.map((file, i) => ({
        input: file,
        left: (i % columns) * size,
        top: Math.floor(i / columns) * size
    }))
    await sharp({
        create: {
            width: columns * size,
            height: rows * size,
            channels: 4,
            background: "#ffffff"
        }
    })
        .composite(composites)
        .png()
        .toFile(path.join(__dirname, "Table.png"))
    console.log(`Generated Table.png: ${entries.length} icons, ${columns} columns, ${rows} rows.`)
}
main().catch(console.error)
