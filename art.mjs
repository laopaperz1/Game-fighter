// Vector plates drawn in local coordinates around the reactor.
export const art = {};
function plate(key, c, d, body, w = 500, h = 440) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">
<defs><linearGradient id="m" x2=".2" y2="1"><stop stop-color="${c}"/><stop offset=".3" stop-color="${d}"/><stop offset=".55" stop-color="#0a0b24"/><stop offset=".83" stop-color="${d}"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="r"><stop stop-color="white"/><stop offset=".22" stop-color="${c}"/><stop offset=".55" stop-color="${d}"/><stop offset="1" stop-color="#090821"/></radialGradient></defs>
<g fill="url(#m)" stroke="${c}" stroke-width="2" stroke-linejoin="round">${body}</g></svg>`;
  art[key] = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const mirror = (s) => s + '<g transform="scale(1 -1)">' + s + "</g>";
const path = (d) => '<path d="' + d + '"/>';
const radial = (n, s) =>
  repeat(
    n,
    (i) => '<g transform="rotate(' + (360 * i) / n + ')">' + s + "</g>",
  );
const orb = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#r)"/>`;
const core =
  orb(0, 0, 48) + radial(12, path("M33 -3L55 0 35 4Z")) + orb(0, 0, 26);
plate(
  "jet5_5",
  "#ffea80",
  "#ef3913",
  mirror(
    repeat(
      3,
      (i) =>
        `<g transform="rotate(${i * 22 - 16} 60 24)">${path("M105 0 Q45 165 -108 180 L-68 141 -156 160 Q-95 130 -71 81 L-135 90 22 5Z")}${repeat(6, (j) => path("M65 20 Q" + (-40 + j * 18) + " 95 " + (-148 + j * 28) + " " + (100 + j * 13) + " L25 36Z"))}</g>`,
    ) +
      path(
        "M-212 22L-35 4 132 15 215 0 108 44 55 32 -34 66Z M-85 78L12 53 -120 104Z",
      ),
  ) +
    path("M-150 0L48 -36 240 0 48 36Z") +
    orb(92, 0, 20) +
    core,
  500,
  520,
);
plate(
  "jet6_5",
  "#d893ff",
  "#5801ba",
  radial(10, path("M112 -27L143 -9 107 28 122 0Z")) +
    mirror(
      path(
        "M-98 0L-154 163 -57 121 25 48 187 23 235 0Z M-140 121L-192 200 6 148 146 63 33 87Z",
      ) +
        repeat(
          3,
          (i) =>
            `<g transform="translate(${i * 121 - 123} ${180 - i * 40})">${path("M-42 0L-13 -15 82 0 -13 15Z") + orb(-15, 0, 11)}</g>`,
        ),
    ) +
    path("M-193 0L-15 -52 197 0 -15 52Z") +
    core,
);
const colors = [
  "#ff8131",
  "#6cfaff",
  "#ffdf72",
  "#ff4545",
  "#bb74ff",
  "#fff2be",
];
const shapes = [
  "M0 0L-202 112 -118 90 -204 186 102 127 174 45Z",
  "M0 0L-185 193 -34 115 0 210 79 83 162 171 124 31Z",
  "M0 0L-182 52 -97 85 -170 161 72 161 201 25Z",
  "M0 0Q-203 30 -173 202L-90 110 -41 189 121 114 209 188 139 15Z",
  "M0 0Q-30 122 -224 130Q149 258 167 0Z",
  "M0 0L-231 175 -52 125 0 212 88 154 221 199 108 0Z",
];
colors.forEach((c, i) => {
  const d = ["#922000", "#1379ba", "#916321", "#b21430", "#6026c1", "#ba532c"][
    i
  ];
  const shell = mirror(
    path(shapes[i]) +
      repeat(
        5,
        (j) =>
          `<g transform="translate(${j * 45 - 90} ${80 + 30 * Math.sin(j + i)})">${path("M-41 0L10 -25 41 0 10 25Z") + orb(0, 0, 10)}</g>`,
      ),
  );
  plate(
    "b" + (5 + i),
    c,
    d,
    shell +
      radial(i + 3, path("M0 0L123 -32 77 0 156 33Z")) +
      orb(0, 0, 76) +
      core,
  );
  plate(
    "scout" + i,
    c,
    d,
    shell + path("M-235 0L101 -67 208 0 101 67Z") + core,
  );
  plate(
    "sky" + i,
    c,
    d,
    orb(320, -80, 270) +
      '<g transform="translate(320 -80) rotate(-25)" fill="none">' +
      repeat(
        22,
        (j) =>
          `<ellipse cy="${j * 19 - 195}" rx="${Math.sqrt(270 ** 2 - (j * 19 - 195) ** 2)}" ry="${8 + (j % 6)}" stroke-opacity=".13" stroke-width="5"/>`,
      ) +
      '<ellipse rx="434" ry="80" stroke-width="14" stroke-opacity=".45"/><ellipse rx="469" ry="91"/></g>' +
      repeat(
        16,
        (j) =>
          `<g transform="translate(${j * 108 - 800} ${350 - 80 * Math.sin(j * 4)}) scale(.7 ${0.5 + (j % 4) * 0.25})">${path(["M-120 70L0 -182 16 -83 52 -110 120 90Z", "M-60 20L-20 -220 20 -280 50 -50 0 50Z", "M-36 70V-220H-55V-254H55V-220H36V70Z"][i % 3])}</g>`,
      ),
    1650,
    756,
  );
});
