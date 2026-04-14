import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

const SOURCE_DIR = 'C:\\Users\\Jeferson Reinert\\Documents\\Logos';
const TARGET_DIR = 'C:\\Users\\Jeferson Reinert\\Documents\\Logos\\LogosAPI';
const SVGS_OUTPUT_DIR = path.join(TARGET_DIR, 'svgs');

async function ensureDir(dir) {
    if (!existsSync(dir)) {
        await fs.mkdir(dir, { recursive: true });
    }
}

async function scanAndCopy(dirPath, relativePath = '') {
    let icons = [];
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (let entry of entries) {
        // Ignorar a própria pasta da API e o app explorer
        if (entry.name === 'LogosAPI' || entry.name === 'LogosExplorer' || entry.name.startsWith('.')) continue;

        const fullPath = path.join(dirPath, entry.name);
        const currentRelPath = path.join(relativePath, entry.name);

        if (entry.isDirectory()) {
            const subIcons = await scanAndCopy(fullPath, currentRelPath);
            icons = icons.concat(subIcons);
        } else if (entry.name.toLowerCase().endsWith('.svg')) {
            // Verificar se é um SVG real
            try {
                const content = await fs.readFile(fullPath, 'utf8');
                if (content.includes('<svg')) {
                    // Copiar arquivo para a pasta svgs da API (mantendo estrutura simplificada)
                    const targetFileName = currentRelPath.replace(/\\/g, '__'); // Flatten structure for simpler URLs
                    const targetPath = path.join(SVGS_OUTPUT_DIR, targetFileName);
                    
                    await fs.copyFile(fullPath, targetPath);
                    
                    icons.push({
                        id: targetFileName.replace('.svg', ''),
                        name: entry.name.replace('.svg', ''),
                        original_path: currentRelPath.replace(/\\/g, '/'),
                        api_url: `https://jefersonreinert.github.io/LogosAPI/svgs/${targetFileName}`
                    });
                }
            } catch (e) {
                console.error(`Error processing ${entry.name}:`, e.message);
            }
        }
    }
    return icons;
}

async function run() {
    console.log('--- STARTING API GENERATION ---');
    await ensureDir(SVGS_OUTPUT_DIR);
    
    const allIcons = await scanAndCopy(SOURCE_DIR);
    
    const apiData = {
        name: "Jeferson Reinert Global Logos API",
        version: "1.0.0",
        total_icons: allIcons.length,
        description: "Static API for SVG logos search and retrieval by AI agents.",
        base_url: "https://jefersonreinert.github.io/LogosAPI/",
        icons: allIcons
    };

    await fs.writeFile(
        path.join(TARGET_DIR, 'api.json'), 
        JSON.stringify(apiData, null, 2)
    );

    // Criar um README elegante para a API
    const readme = `# Logos API V1\n\nGlobal SVG Logos Database for AI Agents.\n\n- **Total Icons:** ${allIcons.length}\n- **API Entry Point:** [api.json](./api.json)\n\n## Usage\nFetch the \`api.json\` to search for icons. Each icon has a direct CDN link via GitHub Pages.`;
    await fs.writeFile(path.join(TARGET_DIR, 'README.md'), readme);

    console.log(`--- FINISHED! ${allIcons.length} icons indexed ---`);
}

run();
