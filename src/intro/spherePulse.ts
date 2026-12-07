// Shared literal for both bundled WebViews. Hermes bytecode cannot serialize a
// function's source for execution in WebKit. Return extra phase time in ms.
export const SPHERE_PULSE_SOURCE = `function extraSphereTime(ageMs) {
  const t = Math.max(0, Math.min(ageMs, 2500));
  const rise = Math.min(t, 250);
  const hold = Math.max(0, Math.min(t - 250, 400));
  const fall = Math.max(0, t - 650);
  return 0.65 * (rise * rise / 500 + hold + fall - fall * fall / 3700);
}`;
