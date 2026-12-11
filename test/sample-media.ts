/**
 * A placeholder photo: a gradient landscape drawn in SVG, as a data URL, so
 * stories and tests need no image files or network access.
 */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#e8eeea"/><stop offset="1" stop-color="#9fb3a6"/></linearGradient></defs>
<rect width="1200" height="800" fill="url(#sky)"/>
<circle cx="900" cy="230" r="90" fill="#d9772b"/>
<path d="M0 560 L260 380 L470 520 L720 300 L1000 500 L1200 400 V800 H0 Z" fill="#4e6658"/>
<path d="M0 680 L300 560 L620 660 L900 560 L1200 640 V800 H0 Z" fill="#3d4541"/>
</svg>`;

export const SAMPLE_IMAGE = `data:image/svg+xml,${encodeURIComponent(svg)}`;
export const SAMPLE_IMAGE_ALT = 'Illustrated hills under an orange sun';
