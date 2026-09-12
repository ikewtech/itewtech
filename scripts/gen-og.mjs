import sharp from "sharp";

const W = 1200;
const H = 630;

const svg = `
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0D1322"/>
      <stop offset="1" stop-color="#1E293B"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.45" r="0.7">
      <stop offset="0" stop-color="#00A6FF" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#00A6FF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g stroke="#00A6FF" stroke-opacity="0.25" stroke-width="3" fill="none">
    <path d="M60 80 H220 V180 H120 V360"/>
    <path d="M1080 560 H900 V420 H1000 V260"/>
    <path d="M80 540 H260 V440"/>
    <path d="M1100 120 H900 V230"/>
  </g>
  <g fill="#00A6FF" fill-opacity="0.5">
    <circle cx="220" cy="180" r="7"/><circle cx="120" cy="360" r="7"/>
    <circle cx="900" cy="420" r="7"/><circle cx="1000" cy="260" r="7"/>
    <circle cx="260" cy="440" r="7"/><circle cx="900" cy="230" r="7"/>
  </g>
  <g transform="translate(74,120)">
    <rect width="130" height="130" rx="18" fill="#0D1322" stroke="#00A6FF" stroke-width="3"/>
    <g stroke="#00A6FF" stroke-opacity="0.8" stroke-width="4">
      <line x1="40" y1="30" x2="90" y2="30"/><line x1="40" y1="40" x2="90" y2="40"/>
      <line x1="40" y1="55" x2="90" y2="55"/><line x1="40" y1="100" x2="90" y2="100"/>
      <line x1="40" y1="90" x2="90" y2="90"/><line x1="40" y1="75" x2="90" y2="75"/>
    </g>
    <rect x="38" y="38" width="55" height="55" fill="none" stroke="#00A6FF" stroke-width="3"/>
    <circle cx="65" cy="65" r="8" fill="#00A6FF"/>
  </g>
  <text x="250" y="190" font-family="Arial, Helvetica, sans-serif" font-size="116" font-weight="800" fill="#ffffff">IKEW</text>
  <text x="706" y="190" font-family="Arial, Helvetica, sans-serif" font-size="116" font-weight="800" fill="#00A6FF">TECH</text>
  <text x="250" y="300" font-family="Arial, sans-serif" font-size="46" font-weight="600" fill="#E2E8F0">Électronique · Robotique · Domotique</text>
  <text x="250" y="380" font-family="Arial, sans-serif" font-size="32" font-weight="400" fill="#94A3B8">Composants, Arduino, ESP32, impression 3D — Kénitra, Maroc</text>
  <text x="250" y="470" font-family="Arial, sans-serif" font-size="30" font-weight="500" fill="#00A6FF">Livraison rapide partout au Maroc · Paiement à la livraison</text>
</svg>
`;

await sharp(Buffer.from(svg)).png().toFile("public/og-image.png");
console.log("og-image.png written");
