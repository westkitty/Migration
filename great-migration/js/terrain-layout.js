// Pure route-relative terrain placement math; kept separate for regression tests.
export function routeFlankOffset(right, tangent, distance, side, along) {
  const stagger = distance * along;
  return {
    x: right.x * distance * side + tangent.x * stagger,
    y: right.y * distance * side + tangent.y * stagger,
    z: right.z * distance * side + tangent.z * stagger,
  };
}
