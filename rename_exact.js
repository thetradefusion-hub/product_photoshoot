const fs = require('fs');

const files = [
  './src/index.css',
  './src/pages/Home.tsx',
  './src/services/aiService.ts',
  './src/components/SocialMediaCard.tsx',
  './src/components/CategorySection.tsx',
  './src/components/ResultGrid.tsx',
  './src/components/UploadBox.tsx',
  './src/components/VirtualSpinViewer.tsx'
];

const replacements = {
  // Brand
  'JewelSnap': 'Pixora AI',
  'Jewellery Marketing': 'Product Marketing',
  'jewellery': 'product',
  'Jewellery': 'Product',
  
  // Theme Variables mapping in CSS
  '#D4AF37': '#7C3AED',
  '#E8CC6B': '#A78BFA',
  '#A88920': '#5B21B6',
  'rgba(212,175,55': 'rgba(124,58,237',
  '#FDFCFB': '#F8FAFC',
  '#F0EDE8': '#F1F5F9',
  '#0F0E0D': '#020617',
  '#2A2825': '#1E293B',
  '#F8F6F3': '#FFFFFF',
  '#0A0908': '#0F172A',
  'rgba(15,14,13': 'rgba(2,6,23',
  '#C9A227': '#8B5CF6',
  '#F0D060': '#C4B5FD',

  // Variable classes renaming
  'luxury-gold-light': 'pixora-primary-light',
  'luxury-gold-dark': 'pixora-primary-dark',
  'luxury-gold': 'pixora-primary',
  'luxury-cream': 'pixora-light',
  'luxury-ink-soft': 'pixora-dark-soft',
  'luxury-ink': 'pixora-dark',
  'luxury-paper': 'pixora-surface',
  'luxury-mist': 'pixora-surface-light',
  'luxury-obsidian': 'pixora-deep',
  'text-gradient-gold': 'text-gradient-pixora-primary',
  'glow-card': 'glow-card-pixora'
};

files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    // Ordered replacements to avoid conflicts
    for (const [search, replace] of Object.entries(replacements)) {
      // Escape special characters for string replacement
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedSearch, 'g');
      content = content.replace(regex, replace);
    }

    if (content !== original) {
      fs.writeFileSync(file, content, 'utf8');
      console.log(`Updated ${file}`);
    }
  } else {
    console.log(`Not found: ${file}`);
  }
});
console.log('Done replacing theme and brand names.');
