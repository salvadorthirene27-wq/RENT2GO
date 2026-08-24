export const BUSINESS = {
  name: "VSME Travel & Tours",
  productName: "Rent2Go",
  address: "Amorsolo St., Vel-Amor Subdivision, Legazpi City, Albay 4500",
  phone: "+63 917 192 6089",
  bookingPhones: ["0968 888 1300", "0926 013 7104"],
  email: "vsmetravelandtours@gmail.com",
  facebook: "https://www.facebook.com/VSMETravelandTours",
  serviceArea: "Bicol Region and partner routes to Metro Manila",
} as const;

export type CatalogVehicle = {
  id: string;
  name: string;
  brand: string;
  year: number;
  category: string;
  rateCents: number;
  capacity: number;
  image: string;
  features: string[];
  badge?: string;
};

export const FEATURED_VEHICLES: CatalogVehicle[] = [
  {
    id: "gl-grandia-2017",
    name: "GL Grandia",
    brand: "Toyota",
    year: 2017,
    category: "Van",
    rateCents: 350000,
    capacity: 12,
    image: "/fleet_gl_grandia.jpg",
    features: ["Full air-conditioning", "Diesel", "Dual airbags"],
    badge: "Premium group travel",
  },
  {
    id: "hiace-deluxe-2021",
    name: "Hiace Deluxe",
    brand: "Toyota",
    year: 2021,
    category: "Van",
    rateCents: 450000,
    capacity: 10,
    image: "/fleet_hiace_deluxe.jpg",
    features: ["Captain seats", "Power doors", "Leather interior"],
    badge: "Guest favorite",
  },
  {
    id: "urvan-premium-2018",
    name: "Urvan Premium",
    brand: "Nissan",
    year: 2018,
    category: "Van",
    rateCents: 320000,
    capacity: 15,
    image: "/fleet_nissan_urvan.jpg",
    features: ["Smooth suspension", "Diesel", "Large group capacity"],
  },
  {
    id: "fortuner-2022",
    name: "Fortuner 4x2 G",
    brand: "Toyota",
    year: 2022,
    category: "SUV",
    rateCents: 450000,
    capacity: 7,
    image: "/fleet_toyota_fortuner.png",
    features: ["Reverse camera", "Diesel", "Road-trip ready"],
  },
  {
    id: "vios-2023",
    name: "Vios 1.3 E",
    brand: "Toyota",
    year: 2023,
    category: "Sedan",
    rateCents: 200000,
    capacity: 5,
    image: "/fleet_toyota_vios.png",
    features: ["Fuel efficient", "Bluetooth audio", "City friendly"],
  },
  {
    id: "almera-2022",
    name: "Almera 1.0 VL",
    brand: "Nissan",
    year: 2022,
    category: "Sedan",
    rateCents: 190000,
    capacity: 5,
    image: "/fleet_nissan_almera.png",
    features: ["Turbo engine", "Apple CarPlay", "Spacious trunk"],
  },
  {
    id: "commuter-deluxe-2023",
    name: "Commuter Deluxe",
    brand: "Toyota",
    year: 2023,
    category: "Van",
    rateCents: 420000,
    capacity: 15,
    image: "/fleet_hiace_commuter.png",
    features: ["High roof", "Rear air-conditioning", "Fuel efficient"],
  },
  {
    id: "foton-traveller-2022",
    name: "Traveller",
    brand: "Foton",
    year: 2022,
    category: "Van",
    rateCents: 300000,
    capacity: 16,
    image: "/fleet_foton_traveller.png",
    features: ["Wide body", "16 seats", "Value group option"],
  },
  {
    id: "grand-starex-2021",
    name: "Grand Starex",
    brand: "Hyundai",
    year: 2021,
    category: "Van",
    rateCents: 400000,
    capacity: 10,
    image: "/fleet_hyundai_starex.png",
    features: ["Luxury interior", "Swivel seats", "Turbo diesel"],
  },
];

export type CatalogTour = {
  id: string;
  slug: string;
  name: string;
  location: string;
  priceCents: number;
  duration: string;
  image: string;
  description: string;
  inclusions: string[];
  seasonal?: string;
};

export const FEATURED_TOURS: CatalogTour[] = [
  {
    id: "mayon-atv",
    slug: "majestic-mayon-atv",
    name: "Majestic Mayon ATV",
    location: "Cagsawa, Daraga, Albay",
    priceCents: 150000,
    duration: "Full day",
    image: "/tour_atv.jpg",
    description: "Ride through volcanic trails and take in an unobstructed view of Mayon with an accredited local guide.",
    inclusions: ["ATV ride", "Safety equipment", "Accredited guide", "Private transport option"],
  },
  {
    id: "albay-heritage",
    slug: "albay-heritage-tour",
    name: "Albay Heritage Trail",
    location: "Legazpi · Daraga · Camalig",
    priceCents: 250000,
    duration: "Full day",
    image: "/tour_cagsawa.jpg",
    description: "A curated route through the Cagsawa Ruins, Sumlang Lake, local food stops, and the best Mayon viewpoints.",
    inclusions: ["Van transport", "Local guide", "Planned itinerary", "Photo stops"],
  },
  {
    id: "donsol-whale-shark",
    slug: "donsol-whale-shark",
    name: "Donsol Whale Shark Encounter",
    location: "Donsol, Sorsogon",
    priceCents: 350000,
    duration: "Full day",
    image: "/tour_donsol.jpg",
    description: "A responsible seasonal encounter supported by local boat crews, snorkeling equipment, and door-to-door transport.",
    inclusions: ["Boat coordination", "Snorkeling equipment", "Lunch", "Round-trip transport"],
    seasonal: "Seasonal availability",
  },
];

export function formatPeso(cents: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}
