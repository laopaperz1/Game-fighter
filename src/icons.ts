const paths: Record<string, string> = {
  play: '<path fill="currentColor" d="M5 3L21 12 5 21Z"/>',
  hangar: '<path d="M12 2 3 20l9-4 9 4Z M12 9v7M2 9l3 2m17-2-3 2M10 20h4"/>',
  guide: '<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  gear: '<path d="M10 2h4l.8 2.5 2 .9 2.5-1 2.1 3.5-1.9 2 .1 3.6 1.8 2.3-2 3.6-2.6-.7-2 1L14 22h-4l-.8-2.3-2-1-2.6.7-2-3.6 1.8-2.3v-3.6l-1.8-2 2.1-3.5 2.5 1 2-.9Z"/><circle cx="12" cy="12" r="3.5"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  gold: '<circle cx="12" cy="12" r="10" fill="#dd8d21" stroke="#ffe389"/><path d="M16 8h-7l-2 4 2 4h7" stroke="#fff0ad" stroke-width="2.5"/>',
  core: '<path d="M12 1 22 7v10l-10 6-10-6V7Z" fill="#0c7aba" stroke="#52dafa"/><path fill="#b0fbff" stroke="none" d="M12 4l6 8-6 8-6-8Z"/>',
  parts:
    '<path d="M13 2 3 13l5 9 9-10ZM16 3l5 5-2 4Z" fill="#a266f1" stroke="#ddb1ff"/><path d="M13 4 8 20l-4-7Z" fill="#efdfff" stroke="none"/>',
};
export const wing =
  '<svg viewBox="0 0 72 50" fill="#ecfaff"><path d="M0 6h26l5 7H12Zm72 0H46l-5 7h19ZM10 17h17l-5 6Zm52 0H45l5 6ZM36 5 15 40l21-10 21 10-21-35Zm0 13 7 12-7-4-7 4Z" fill-rule="evenodd"/><path fill="#47e1ff" d="m36 34-7 3 7 10 7-10Z"/></svg>';
export const icon = (k: string) =>
  '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none">' +
  paths[k] +
  "</svg>";
export const powers = [
  "M12 2C18 9 23 13 18 19Q12 25 6 19T7 7L9 12Z M12 14 10 18 12 20 14 18Z",
  "M2 9L5 5 8 9M5 5V20M9 6 12 2 15 6M12 3V20M16 9 19 5 22 9M19 6V20",
  "M3 4 10 12 3 20M10 4 17 12 10 20M17 7 21 12 17 17",
  "M7 13Q11 3 21 3 21 13 11 17ZM8 10H4L2 15 7 13M14 16V20L9 22 11 17M6 17 3 21M15 8H16",
  "M2 8 10 11V13L2 16ZM11 12H22M17 5 15 9M17 19 15 15M21 8 19 10M21 16 19 14",
  "M12 2 21 6Q21 18 12 22 3 18 3 6ZM12 6V18",
  "M9 3H15V9H21V15H15V21H9V15H3V9H9Z",
  "M3 6 10 9 12 14 14 9 21 6 18 16 12 19 6 16ZM10 5H14",
  "M12 5A8 8 0 1 0 12.1 5M12 9V13L16 15M9 2H15M18 6 20 4",
  "M9 7A7 7 0 1 0 15 9L17 6 13 4ZM16 5 19 2M20 6H22M14 2V1",
  "M3 3V13A9 9 0 0 0 21 13V3H15V13A3 3 0 0 1 9 13V3ZM3 8H9M15 8H21",
  "M12 2 22 12 12 22 2 12ZM12 7 16 12 12 17 8 12Z",
  "M2 19 12 4 21 17M15 16 21 18 22 12M7 3H17",
  "M13 2 15 8 21 6 18 12 22 17 15 16 12 22 9 16 2 18 6 12 3 6 10 8Z",
  "M6 4V20M12 4V20M2 12H22M17 7 22 12 17 17",
];
