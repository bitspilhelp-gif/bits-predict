// Shared category-chip logic for market cards/detail pages. Previously
// duplicated (and slightly inconsistent) across MarketCard and
// MarketDetail — this is the union of both, so no market that either one
// used to label correctly stops being labeled.
export function getCategoryLabel(market: { category: string | null; slug: string }): string | null {
  const { category, slug } = market;

  if (
    category === "President" ||
    category === "General Secretary" ||
    category === "SU Election" ||
    slug.startsWith("su-")
  ) {
    return "SU Election";
  }
  if (category === "Hostel Representative" || slug.startsWith("hrep-")) {
    return "H-Rep";
  }
  if (category === "Day Scholar Representative" || slug.startsWith("drep-")) {
    return "D-Rep";
  }
  if (category === "Mess Representative" || slug.startsWith("mrep-")) {
    return "M-Rep";
  }
  if (
    category === "Hostel Sports" ||
    category === "Hostel Sports Representative" ||
    slug.startsWith("hsr-")
  ) {
    return "HSR";
  }
  return category;
}
