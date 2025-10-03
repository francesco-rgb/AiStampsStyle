import type { StampStyle } from './types';

export const STAMP_FACTS: string[] = [
  "The most valuable stamp is the British Guiana 1c Magenta, worth around $8.3 million.",
  "The 'Inverted Jenny' is a famous US stamp with an upside-down airplane; only 100 were ever found.",
  "The first postage stamp, the 'Penny Black,' was issued in Great Britain in 1840 and featured Queen Victoria.",
  "Early stamps didn't have perforations and had to be cut from sheets with scissors.",
  "Some countries have made stamps from unique materials like wood, silk, and even meteorite dust.",
  "The Treskilling Yellow is a Swedish stamp that was supposed to be blue-green, making the yellow version a priceless error.",
  "Stamp collecting is called 'philately' and is known as the 'hobby of kings and the king of hobbies.'",
  "Postmarks, or 'cancels,' can be as important as the stamp itself to collectors, as they tell the story of the letter's journey.",
  "A 'tête-bêche' pair features two attached stamps where one is printed upside down relative to the other.",
  "The Mauritius 'Post Office' stamps were among the first in the British Empire and contained a printing error, making them incredibly rare."
];

export const STAMP_STYLES: StampStyle[] = [
  {
    id: 'royal-blue-circular',
    name: 'Royal Blue Circular',
    thumbnailUrl: '/templates/royal-blue-circular/1.jpg',
    baseImageUrls: [
      '/templates/royal-blue-circular/1.jpg',
      '/templates/royal-blue-circular/2.jpg',
      '/templates/royal-blue-circular/3.jpg',
      '/templates/royal-blue-circular/4.jpg',
      '/templates/royal-blue-circular/5.jpg',
    ],
    prompt: `Combine these two images. Image 1 is a stamp template with a deep blue, intaglio print aesthetic. Image 2 is a user's portrait. Place the user's portrait (head and shoulders) into the center of the stamp template. The portrait's style must be transformed to perfectly match the stamp's aesthetic. CRITICAL: You must preserve the person's distinct facial features and likeness from the original portrait. The final output must be a single, cohesive, realistic-looking postage stamp.`
  },
  {
    id: 'art-nouveau-green',
    name: 'Art Nouveau Green',
    thumbnailUrl: '/templates/art-nouveau-green/1.jpg',
    baseImageUrls: [
      '/templates/art-nouveau-green/1.jpg',
      '/templates/art-nouveau-green/2.jpg',
      '/templates/art-nouveau-green/3.jpg',
      '/templates/art-nouveau-green/4.jpg',
      '/templates/art-nouveau-green/5.jpg',
    ],
    prompt: `Combine these two images. Image 1 is an Art Nouveau stamp template with flowing lines and a deep green intaglio print style. Image 2 is a user's portrait. Place the user's portrait (head and shoulders) into the center of the stamp template. The portrait's style must be transformed to perfectly match the stamp's Art Nouveau aesthetic. CRITICAL: You must preserve the person's distinct facial features and likeness from the original portrait. The final output must be a single, cohesive, realistic-looking postage stamp.`
  },
  {
    id: 'aged-postmarked',
    name: 'Aged & Postmarked',
    thumbnailUrl: '/templates/aged-postmarked/1.jpg',
    baseImageUrls: [
      '/templates/aged-postmarked/1.jpg',
      '/templates/aged-postmarked/2.jpg',
      '/templates/aged-postmarked/3.jpg',
      '/templates/aged-postmarked/4.jpg',
      '/templates/aged-postmarked/5.jpg',
    ],
    prompt: `Combine these two images. Image 1 is an aged, postmarked stamp template with a classic steel engraving style. Image 2 is a user's portrait. Place the user's portrait (head and shoulders) into the center of the stamp template, replacing the ship. The portrait's style must be transformed into a faded, black ink engraving that matches the stamp's vintage aesthetic. CRITICAL: You must preserve the person's distinct facial features and likeness from the original portrait. The final output must be a single, cohesive, realistic-looking postage stamp.`
  },
  {
    id: 'modern-geometric-red',
    name: 'Modern Geometric Red',
    thumbnailUrl: '/templates/modern-geometric-red/1.jpg',
    baseImageUrls: [
      '/templates/modern-geometric-red/1.jpg',
      '/templates/modern-geometric-red/2.jpg',
      '/templates/modern-geometric-red/3.jpg',
      '/templates/modern-geometric-red/4.jpg',
      '/templates/modern-geometric-red/5.jpg',
    ],
    prompt: `Combine these two images. Image 1 is a modern, geometric stamp template with a bold crimson red aesthetic. Image 2 is a user's portrait. Place the user's portrait (head and shoulders) into the center of the stamp template. The portrait's style must be transformed with clean, minimalist lines to match the stamp's modern aesthetic. CRITICAL: You must preserve the person's distinct facial features and likeness from the original portrait. The final output must be a single, cohesive, realistic-looking postage stamp.`
  }
];