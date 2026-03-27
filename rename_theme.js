const fs = require('fs');
const path = require('path');

const directoryPath = path.join(__dirname, 'src');

const replacements = {
  // Brand
  'JewelSnap': 'Pixora AI',
  'Jewellery Marketing': 'Product Marketing',
  'jewellery': 'product',
  'Jewellery': 'Product',
  
  // Theme Variables
  'luxury-gold-light': 'pixora-primary-light',
  'luxury-gold-dark': 'pixora-primary-dark',
  'luxury-gold': 'pixora-primary',
  'luxury-cream': 'pixora-light',
  'luxury-ink-soft': 'pixora-dark-soft',
  'luxury-ink': 'pixora-dark',
  'luxury-paper': 'pixora-surface',
  'luxury-mist': 'pixora-surface-light',
  'luxury-obsidian': 'pixora-deep',
  
  // Custom Classes
  'text-gradient-gold': 'text-gradient-primary',
};

function processDirectory(directory) {
  try {
    const files = fs.readdirSync(directory);
    files.forEach(file => {
      const fullPath = path.join(directory, file);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        processDirectory(fullPath);
      } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts') || fullPath.endsWith('.css')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let originalContent = content;

        for (const [search, replace] of Object.entries(replacements)) {
          const regex = new RegExp(search, 'g');
          content = content.replace(regex, replace);
        }

        if (content !== originalContent) {
          fs.writeFileSync(fullPath, content, 'utf8');
          console.log(`Updated: ${fullPath}`);
        }
      }
    });
  } catch (e) {
    console.error("Error at", directory, e);
  }
}

processDirectory(directoryPath);
console.log('Renaming complete.');
