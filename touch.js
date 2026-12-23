export const mobile =
  typeof matchMedia === "function" &&
  matchMedia("(pointer:coarse), (hover:none)").matches;
export function controls($, press, release, unlock) {
  const stick = $("#stick"),
    dot = stick.firstElementChild;
  let pointer = null;
  const axis = { x: 0, z: 0 };
  const move = (e) => {
    if (e.pointerId !== pointer) return;
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.x - r.width / 2,
      y = e.clientY - r.y - r.height / 2;
    const d = Math.hypot(x, y),
      size = r.width * 0.37,
      force = Math.min(1, d / size);
    axis.x = force > 0.14 ? (x / d) * force : 0;
    axis.z = force > 0.14 ? (y / d) * force : 0;
    dot.style.transform =
      "translate(" + axis.x * size + "px," + axis.z * size + "px)";
  };
  const clear = () => {
    pointer = null;
    axis.x = axis.z = 0;
    dot.style.transform = "";
  };
  stick.onpointerdown = (e) => {
    if (pointer !== null) return;
    unlock();
    pointer = e.pointerId;
    stick.setPointerCapture(pointer);
    move(e);
  };
  stick.onpointermove = move;
  stick.onlostpointercapture =
    stick.onpointercancel =
    stick.onpointerup =
      (e) => {
        if (e.pointerId === pointer) clear();
      };
  for (const button of document.querySelectorAll("[data-code]")) {
    button.onpointerdown = (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press(button.dataset.code);
      release(button.dataset.code);
    };
  }
  return { axis, clear };
}
