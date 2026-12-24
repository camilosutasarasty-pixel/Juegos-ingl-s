// Dibujos de todo el sitio. Se insertan una sola vez al comienzo de <body>; se usan con icono(id).
// Motivos inspirados en las pinturas rupestres del Guaviare.
export const DIBUJOS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<defs>
<symbol id="i-casa" viewBox="0 0 24 24"><path fill="currentColor" d="M11 3.4 2.6 11a1.2 1.2 0 0 0 .8 2.1H5v6.4C5 20.3 5.7 21 6.5 21H10v-5.5h4V21h3.5c.8 0 1.5-.7 1.5-1.5v-6.4h1.6a1.2 1.2 0 0 0 .8-2.1L13 3.4a1.5 1.5 0 0 0-2 0Z"/></symbol>
<symbol id="i-oir" viewBox="0 0 24 24"><path fill="currentColor" d="M3 9.5v5c0 .6.4 1 1 1h3.2l4.7 4c.6.5 1.6.1 1.6-.8V5.3c0-.9-1-1.3-1.6-.8l-4.7 4H4c-.6 0-1 .4-1 1Z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M16.5 9c1.3 1.7 1.3 4.3 0 6M19.2 6.3c2.7 3.2 2.7 8.2 0 11.4"/></symbol>
<symbol id="i-vida" viewBox="0 0 24 24"><path d="M12 20.5C5 15.8 2.5 12.5 2.5 8.8 2.5 5.9 4.7 4 7.2 4c2 0 3.7 1.1 4.8 3 1.1-1.9 2.8-3 4.8-3 2.5 0 4.7 1.9 4.7 4.8 0 3.7-2.5 7-9.5 11.7Z"/></symbol>
<symbol id="i-estrella" viewBox="0 0 24 24"><path stroke-linejoin="round" d="m12 2.4 2.8 6.2 6.8.7-5.1 4.5 1.5 6.7L12 17l-6 3.5 1.5-6.7-5.1-4.5 6.8-.7Z"/></symbol>
<symbol id="i-si" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.8 5 5L19.5 7"/></symbol>
<symbol id="i-no" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" d="m6 6 12 12M18 6 6 18"/></symbol>
<symbol id="i-atras" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="m14.5 5-7 7 7 7"/></symbol>
<symbol id="i-sigue" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="m9.5 5 7 7-7 7"/></symbol>
<symbol id="delfin" viewBox="0 0 128 84">
<path fill="var(--delfin)" d="M20 58C28 36 44 17 68 14c17-2 30 4 36 15 6 1 14 5 20 10 2 2 1 5-2 5-8 0-16-1-22-3-8 5-18 5-28 5-15 0-27 7-36 19 2 6 1 12-4 17-4-4-6-8-7-11-6 1-13 0-19-5 5-3 9-5 14-8Z"/>
<path fill="var(--delfin-claro)" d="M100 41c-8 5-18 5-28 5-13 0-24 5-32 14 4-12 16-22 33-22 10 0 18 2 27 3Z"/>
<path fill="var(--delfin-sombra)" d="M58 16c2-5 7-8 13-9-1 3 0 5 2 7ZM76 43c1 9-3 17-11 21-3-7-3-14 1-21Z"/>
<circle cx="95" cy="28" r="2.8" fill="var(--tinta)"/>
<path fill="none" stroke="var(--delfin-sombra)" stroke-width="1.8" stroke-linecap="round" d="M120 41c-8 0-15-2-20-5"/>
</symbol>
<g id="venado" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h34l10-14 9 3M12 40l-3 22M19 41l2 21M36 41l-3 21M42 40l5 21M52 26l-4-14M52 26l6-15M48 17l-8-4M57 17l8-3M8 40l-5-6"/></g>
<g id="mano" fill="currentColor"><path d="M14 58c-6-8-11-14-13-20-1-4 4-6 7-2l6 8-4-28c0-5 6-5 7 0l4 21 1-28c0-5 7-5 7 0l1 28 5-23c1-5 7-4 7 1l-4 26 6-10c3-4 8-2 6 3-4 11-7 17-10 24-4 8-20 9-26 0Z"/></g>
<g id="gente" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="8" r="5"/><path d="M24 14v24M6 12l4 10h28l4-10M14 60l3-14 7-8 7 8 3 14"/></g>
<g id="sol" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M30 30c0-4 6-4 6 1 0 8-13 8-13-1 0-13 20-13 20 1 0 17-27 17-27-1M30 3v5M52 12l-4 4M57 33h-5M8 12l4 4M3 33h5M12 53l4-4M48 53l-4-4M30 60v-5"/></g>
<g id="pez" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8l14 12c14-16 34-14 44 0-10 14-30 16-44 0L4 32M36 12v16M46 13v14"/></g>
<g id="zigzag" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="m2 14 12-10 12 10L38 4l12 10L62 4l12 10M2 28l12-10 12 10 12-10 12 10 12-10 12 10"/></g>
<pattern id="pared" color="var(--rio)" width="400" height="430" patternUnits="userSpaceOnUse">
<use href="#venado" transform="translate(24 22)"/><use href="#sol" transform="translate(168 8)"/><use href="#gente" transform="translate(310 40)"/>
<use href="#zigzag" transform="translate(40 146)"/><use href="#mano" transform="translate(210 122)"/><use href="#pez" transform="translate(308 170)"/>
<use href="#gente" transform="translate(54 240)"/><use href="#pez" transform="translate(150 256)"/><use href="#venado" transform="translate(284 262)"/>
<use href="#mano" transform="translate(26 350)"/><use href="#sol" transform="translate(140 348)"/><use href="#zigzag" transform="translate(284 372)"/>
</pattern>
</defs>
</svg>`;

// Paisaje de la portada: tepuy pintado, sabana, moriches y río. Necesita DIBUJOS en la página. El cielo lo pone .poster en estilo.css.
export const PORTADA = `<svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs>
<linearGradient id="p-agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--cielo)"/><stop offset=".5" stop-color="var(--rio)"/><stop offset="1" stop-color="var(--hondo)"/></linearGradient>
<g id="p-moriche"><path fill="var(--tinta)" d="M-4 0c2-40 1-80-1-112h9c0 34 0 74 4 112Z"/><g fill="var(--hoja-sombra)"><path d="M0-112c-14-22-34-30-54-22 20 2 34 12 54 22ZM0-112c14-22 34-30 54-22-20 2-34 12-54 22ZM0-112c-24-6-46 2-56 20 18-10 36-14 56-20ZM0-112c24-6 46 2 56 20-18-10-36-14-56-20Z"/></g><g fill="var(--hoja)"><path d="M0-112c-8-24-4-44 8-56 0 20 2 36-8 56ZM0-112c-20 6-32 20-32 38 10-16 20-26 32-38ZM0-112c20 6 32 20 32 38-10-16-20-26-32-38Z"/></g></g>
</defs>
<circle cx="556" cy="236" r="84" fill="var(--blanco)" opacity=".45"/><circle cx="556" cy="236" r="52" fill="var(--sol)"/>
<g fill="var(--blanco)"><path opacity=".85" d="M676 142c4-16 24-20 34-10 8-18 38-16 42 4 16-4 28 4 30 14H660c0-6 8-10 16-8Z"/><path opacity=".7" d="M330 196c4-12 20-14 28-6 8-14 30-12 34 4 12-2 20 4 22 10H316c2-6 8-8 14-8Z"/></g>
<path fill="var(--loma)" d="M0 252c60-40 120-46 190-40l24-52c70-14 146-10 200 4l28 58c120-12 210 14 300 26 160-6 320-34 458-20v110H0Z"/>
<path fill="var(--loma-cerca)" d="M0 288c110-34 230-30 330-10 90-14 170 4 260 10 210 0 400-46 610-22v70H0Z"/>
<path fill="var(--roca)" d="M610 330c4-46 10-76 26-96 12-32 40-46 92-50 50-6 118-4 158 8 34 10 48 32 54 60 12 20 16 50 18 78Z"/>
<path fill="var(--roca-sombra)" d="M850 187c58 4 84 26 90 65 12 20 16 50 18 78H862c10-50 8-98-12-143Z"/>
<path fill="var(--alba)" opacity=".75" d="M636 234c12-32 40-46 92-50 38-4 86-4 122 3-70 2-160 4-214 47Z"/>
<g color="var(--pintura)"><use href="#venado" transform="translate(664 232) scale(.82)"/><use href="#gente" transform="translate(732 230) scale(.78)"/><use href="#sol" transform="translate(780 206) scale(.62)"/><use href="#mano" transform="translate(818 238) scale(.62)"/><use href="#zigzag" transform="translate(766 262) scale(.6)"/></g>
<path fill="var(--hoja)" d="M0 304c150-22 300-18 420 0 180 20 420 10 780-14v70H0Z"/>
<g class="lejos"><use href="#p-moriche" transform="translate(452 318) scale(.86)"/><use href="#p-moriche" transform="translate(500 322) scale(1.05)"/><use href="#p-moriche" transform="translate(150 318) scale(1.1)"/><use href="#p-moriche" transform="translate(230 316) scale(.8)"/></g>
<use href="#p-moriche" transform="translate(1010 320) scale(1.2)"/><use href="#p-moriche" transform="translate(1080 316) scale(.9)"/>
<path fill="var(--hoja-sombra)" d="M0 318c200-10 420 8 620 8s400-14 580-14v40H0Z"/>
<rect y="334" width="1200" height="86" fill="url(#p-agua)"/>
<g fill="none" stroke="var(--espuma)" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M430 352h54M700 346h90M640 398h40M812 384h64M960 360h70M250 366h80M90 384h60"/></g>
<clipPath id="p-aire"><path d="M0-400h1200v774H0Z"/></clipPath>
<g fill="var(--espuma)"><g class="gotas sale"><circle cx="452" cy="346" r="8"/><circle cx="476" cy="318" r="6"/><circle cx="500" cy="338" r="9"/><circle cx="522" cy="310" r="5"/><circle cx="434" cy="322" r="5"/></g>
<g class="gotas"><circle cx="782" cy="342" r="9"/><circle cx="808" cy="312" r="6"/><circle cx="832" cy="336" r="8"/><circle cx="762" cy="318" r="5"/><circle cx="852" cy="314" r="5"/></g></g>
<g clip-path="url(#p-aire)"><g class="salto"><use href="#delfin" x="560" y="280" width="150" height="98"/></g></g>
<path fill="var(--rio)" d="M536 372c22-12 46-10 62-2 24-8 44-6 58 4-40 10-84 10-120-2Z"/>
<path fill="none" stroke="var(--blanco)" stroke-width="4" stroke-linecap="round" d="M546 366c14-8 32-8 48-1M556 350l-7-9M572 346v-10"/>
<path fill="var(--hondo)" opacity=".6" d="M0 396c100-16 200-16 300 0s200 16 300 0 200-16 300 0 200 16 300 0v24H0Z"/>
</svg>`;
