export type CatalogExperience = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  image: string;
  price: number;
  duration: number;
  featured?: boolean;
  tags: string[];
};

export const experiences: CatalogExperience[] = [
  {
    slug: 'hurghada-scuba-diving-day-trip',
    title: 'Hurghada Scuba Diving Day Trip',
    summary: 'Explore the crystal-clear waters of the Red Sea with TALAGO.',
    description:
      'Experience the underwater world of Hurghada on a guided scuba diving day trip. Suitable for beginners and certified divers.',
    image:
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=85',
    price: 65,
    duration: 4,
    featured: true,
    tags: ['Diving', 'Sea', 'Small group'],
  },
  {
    slug: 'hurghada-glass-bottom-boat-snorkeling',
    title: 'Glass Bottom Boat & Snorkeling Trip',
    summary: "Explore Hurghada's coral reefs without getting wet.",
    description:
      'See vibrant coral reefs through a glass-bottom boat, then enjoy snorkeling at the best spots.',
    image:
      'https://images.unsplash.com/photo-1546500840-ae38253aba9b?auto=format&fit=crop&w=1200&q=85',
    price: 25,
    duration: 3,
    featured: true,
    tags: ['Snorkeling', 'Boat', 'Family friendly'],
  },
  {
    slug: 'hurghada-desert-safari-quad-bike',
    title: 'Desert Safari & Quad Bike Adventure',
    summary: 'Race through the Egyptian desert and experience Bedouin culture.',
    description:
      'Ride quad bikes through golden dunes, watch the sunset, enjoy a Bedouin dinner and traditional entertainment.',
    image:
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=85',
    price: 45,
    duration: 5,
    tags: ['Desert', 'Adventure', 'Culture'],
  },
];

export function getExperience(slug: string) {
  return experiences.find((experience) => experience.slug === slug);
}
