// Vector plates drawn in local coordinates around the reactor.
export const art = {};
function plate(key, c, d, body, w = 500, h = 440) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">
<defs><linearGradient id="m" x2=".2" y2="1"><stop stop-color="${c}"/><stop offset=".3" stop-color="${d}"/><stop offset=".55" stop-color="#0a0b24"/><stop offset=".83" stop-color="${d}"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="r"><stop stop-color="white"/><stop offset=".22" stop-color="${c}"/><stop offset=".55" stop-color="${d}"/><stop offset="1" stop-color="#090821"/></radialGradient></defs>
<g fill="url(#m)" stroke="${c}" stroke-width="2" stroke-linejoin="round">${body}</g></svg>`;
  art[key] = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const path = (d) => '<path d="' + d + '"/>';
const orb = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#r)"/>`;
const colors = [
  "#ff8131",
  "#6cfaff",
  "#ffdf72",
  "#ff4545",
  "#bb74ff",
  "#fff2be",
];
colors.forEach((c, i) => {
  const d = ["#922000", "#1379ba", "#916321", "#b21430", "#6026c1", "#ba532c"][
    i
  ];
  plate(
    "planet" + i,
    c,
    d,
    orb(0, 0, 270) +
      '<g transform="rotate(-25)" fill="none">' +
      repeat(
        22,
        (j) =>
          `<ellipse cy="${j * 19 - 195}" rx="${Math.sqrt(270 ** 2 - (j * 19 - 195) ** 2)}" ry="${8 + (j % 6)}" stroke-opacity=".13" stroke-width="5"/>`,
      ) +
      '<ellipse rx="434" ry="80" stroke-width="14" stroke-opacity=".45"/><ellipse rx="469" ry="91"/></g>',
    960,
    610,
  );
  plate(
    "sky" + i,
    c,
    d,
    repeat(
      16,
      (j) =>
        `<g transform="translate(${j * 108 - 800} ${350 - 80 * Math.sin(j * 4)}) scale(.7 ${0.5 + (j % 4) * 0.25})">${path(["M-120 70L0 -182 16 -83 52 -110 120 90Z", "M-60 20L-20 -220 20 -280 50 -50 0 50Z", "M-36 70V-220H-55V-254H55V-220H36V70Z"][i % 3])}</g>`,
    ),
    1650,
    756,
  );
});
