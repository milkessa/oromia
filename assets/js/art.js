/* Small decorative drawings shared by several pages. */
window.OromiaArt = {
  // A generic city skyline, drawn in currentColor.
  skyline: '<svg class="skyline" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="currentColor">' +
    '<rect x="0" y="150" width="800" height="50"/>' +
    '<rect x="30" y="110" width="50" height="90"/><rect x="90" y="80" width="40" height="120"/><rect x="140" y="120" width="60" height="80"/>' +
    '<rect x="210" y="40" width="34" height="160"/><path d="M227 10l10 30h-20z"/><rect x="255" y="95" width="58" height="105"/>' +
    '<path d="M330 200v-70a40 40 0 0 1 80 0v70z"/><rect x="366" y="70" width="8" height="24"/>' +
    '<rect x="425" y="60" width="44" height="140"/><rect x="480" y="100" width="70" height="100"/><rect x="560" y="30" width="38" height="170"/>' +
    '<rect x="610" y="115" width="54" height="85"/><rect x="672" y="85" width="40" height="115"/><rect x="722" y="125" width="60" height="75"/>' +
    '</g></svg>',
  // Small hill-and-lake landscape for other cities.
  hills: '<svg class="skyline" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="currentColor">' +
    '<path d="M0 200V120C120 60 220 140 330 100S560 30 800 110V200Z" opacity=".6"/>' +
    '<path d="M0 200V160C160 130 300 170 460 150S700 120 800 150V200Z"/>' +
    '</g></svg>'
};
