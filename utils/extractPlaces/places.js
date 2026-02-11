export function extractPlaces(itineraryJson) {
  const places = new Set();

  function walk(value) {
    if (typeof value === "string") {
      value
        .split(/,|\.|\n|-/)
        .map(v => v.trim())
        .filter(v => v.length > 3)
        .forEach(v => {
          if (/^[A-Z]/.test(v)) {
            places.add(v);
          }
        });
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (typeof value === "object" && value !== null) {
      Object.values(value).forEach(walk);
    }
  }

  walk(itineraryJson);
  return Array.from(places).slice(0, 6);
}
