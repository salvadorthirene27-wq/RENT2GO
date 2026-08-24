import type { CatalogTour, CatalogVehicle } from "@/lib/catalog";

export type RecommendationInput = {
  guests: number;
  budgetCents: number;
  tripType: "city" | "road_trip" | "group" | "tour";
  durationDays: number;
};

export type ScoredRecommendation<T> = {
  item: T;
  score: number;
  reasons: string[];
};

export function recommendVehicles(
  input: RecommendationInput,
  vehicles: CatalogVehicle[],
): ScoredRecommendation<CatalogVehicle>[] {
  return vehicles
    .filter((vehicle) => vehicle.capacity >= input.guests)
    .map((vehicle) => {
      let score = 50;
      const reasons: string[] = [`Seats ${vehicle.capacity}, enough for your group of ${input.guests}`];
      const total = vehicle.rateCents * Math.max(1, input.durationDays);

      if (total <= input.budgetCents) {
        score += 25;
        reasons.push("Fits the stated trip budget");
      } else {
        score -= Math.min(30, Math.round(((total - input.budgetCents) / Math.max(1, input.budgetCents)) * 30));
      }

      if (input.tripType === "city" && vehicle.category === "Sedan") {
        score += 20;
        reasons.push("Efficient size for city travel");
      }
      if (input.tripType === "road_trip" && vehicle.category === "SUV") {
        score += 20;
        reasons.push("SUV profile suits longer road travel");
      }
      if ((input.tripType === "group" || input.guests > 7) && vehicle.category === "Van") {
        score += 20;
        reasons.push("Van layout is suited to group transport");
      }

      return { item: vehicle, score, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export function recommendTours(
  input: RecommendationInput,
  tours: CatalogTour[],
): ScoredRecommendation<CatalogTour>[] {
  return tours
    .map((tour) => {
      const total = tour.priceCents * input.guests;
      let score = input.tripType === "tour" ? 70 : 45;
      const reasons = [tour.location];
      if (total <= input.budgetCents) {
        score += 25;
        reasons.push("Fits the stated group budget");
      }
      if (!tour.seasonal) score += 5;
      return { item: tour, score, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
