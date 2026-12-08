const fs = require("fs")
const path = require("path")
const os = require("os")
const { execFileSync } = require("child_process")
const sharp = require("sharp")
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "religions.json"), "utf8"))
const inkscape = "C:/Program Files/Inkscape/bin/inkscape.exe"
const scale = 4
const size = 384
const replaceExisting = false
async function main() {
    let converted = 0
    let skipped = 0
    let index = 0
    for (const [group, { religions }] of Object.entries(data)) {
        const folder = path.join(__dirname, group)
        for (const religion of religions) {
            const svgFile = path.join(folder, `${religion}.svg`)
            const pngFile = path.join(folder, `${religion}.png`)
            const tempFile = path.join(os.tmpdir(), `religion-${process.pid}-${index++}.png`)
            if (!fs.existsSync(svgFile) || (!replaceExisting && fs.existsSync(pngFile))) {
                skipped++
                continue
            }
            try {
                console.log(`Converting ${religion} to PNG`)
                execFileSync(inkscape, [
                    svgFile,
                    `--export-filename=${tempFile}`,
                    `--export-width=${size * scale}`,
                    `--export-height=${size * scale}`
                ], { stdio: "ignore" })
                await sharp(tempFile)
                    .resize(size, size, { kernel: "lanczos3" })
                    .png()
                    .toFile(pngFile)
                converted++
            } finally {
                if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile)
            }
        }
    }
    console.log(`${converted} PNG files generated. ${skipped} files skipped.`)
}
main().catch(console.error)