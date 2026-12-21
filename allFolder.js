const fs = require('fs');
const path = require('path');

const ROOT_FOLDER = __dirname;
const OUTPUT_FOLDER = 'All';
const TOTAL_EXPECTED = 272;

const FOLDER_ORDER = [
    'Christian', 'Indic', 'Buddhist', 'Iranian', 'Islamic', 'Syncretic',
    'Judaic', 'New Age', 'Esoteric', 'Folk', 'Occult', 'Parodic'
];

function main() {
    const rootPath = path.resolve(ROOT_FOLDER);
    const outputPath = path.join(rootPath, OUTPUT_FOLDER);

    if (!fs.existsSync(outputPath)) {
        fs.mkdirSync(outputPath, { recursive: true });
        console.log(`Created output folder: ${outputPath}`);
    }

    const allFiles = [];

    for (const folderName of FOLDER_ORDER) {
        const sourceFolder = path.join(rootPath, folderName);

        if (!fs.existsSync(sourceFolder)) {
            console.warn(`⚠️  Folder not found: ${folderName}`);
            continue;
        }

        const pngFiles = fs.readdirSync(sourceFolder)
            .filter(file => {
                const fullPath = path.join(sourceFolder, file);
                let stat;
                try { stat = fs.statSync(fullPath); } catch { return false; }
                return stat.isFile() &&
                       path.extname(file).trim().toLowerCase() === '.png';
            })
            .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

        console.log(`📁 ${folderName}: ${pngFiles.length} PNG file(s)`);

        for (const file of pngFiles) {
            allFiles.push({
                sourcePath: path.join(sourceFolder, file),
                folderName,
                fileName: file
            });
        }
    }

    console.log(`\nTotal PNG files found: ${allFiles.length}`);
    if (allFiles.length !== TOTAL_EXPECTED) {
        console.warn(`⚠️  Expected ${TOTAL_EXPECTED}, found ${allFiles.length}.`);
    }

    if (allFiles.length === 0) {
        console.error('❌ No PNG files found. Aborting.');
        process.exit(1);
    }

    let index = 1;
    for (const item of allFiles) {
        const padded = String(index).padStart(3, '0');
        const newName = `${padded} ${item.fileName}`;
        const newPath = path.join(outputPath, newName);

        if (fs.existsSync(newPath)) {
            console.warn(`⚠️  Destination exists, skipping: ${newName}`);
            index++;
            continue;
        }

        // COPY, not move — originals stay in their subfolders
        fs.copyFileSync(item.sourcePath, newPath);
        console.log(`  ${item.folderName}/${item.fileName}  →  ${newName}`);
        index++;
    }

    console.log(`\n✅ Done. ${index - 1} file(s) copied into "${OUTPUT_FOLDER}".`);
    console.log('   Originals in the 12 subfolders were left untouched.');
}

try {
    main();
} catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
}