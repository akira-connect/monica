// Ordered column-first (top→bottom, left→right) for 5-col grid - 40 items (8 rows × 5 cols)
export const VIBES = [
  // Row 1
  { id: 'art-deco', label: 'Art Deco' },
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'futuristic', label: 'Futuristic' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'retro', label: 'Retro' },
  // Row 2
  { id: 'bohemian', label: 'Bohemian' },
  { id: 'dark-academia', label: 'Dark Academia' },
  { id: 'glam', label: 'Glam' },
  { id: 'modern', label: 'Modern' },
  { id: 'rustic', label: 'Rustic' },
  // Row 3
  { id: 'baroque', label: 'Baroque' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'gothic', label: 'Gothic' },
  { id: 'natural', label: 'Natural' },
  { id: 'scandinavian', label: 'Scandinavian' },
  // Row 4
  { id: 'brutalist', label: 'Brutalist' },
  { id: 'ethereal', label: 'Ethereal' },
  { id: 'grunge', label: 'Grunge' },
  { id: 'neon', label: 'Neon' },
  { id: 'streetwear', label: 'Streetwear' },
  // Row 5
  { id: 'clean', label: 'Clean' },
  { id: 'farmhouse', label: 'Farmhouse' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'noir', label: 'Noir' },
  { id: 'tropical', label: 'Tropical' },
  // Row 6
  { id: 'cottagecore', label: 'Cottagecore' },
  { id: 'flat-lay', label: 'Flat Lay' },
  { id: 'japandi', label: 'Japandi' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'vaporwave', label: 'Vaporwave' },
  // Row 7
  { id: 'coastal', label: 'Coastal' },
  { id: 'french-chic', label: 'French Chic' },
  { id: 'luxe', label: 'Luxe' },
  { id: 'preppy', label: 'Preppy' },
  { id: 'vintage', label: 'Vintage' },
  // Row 8
  { id: 'cozy', label: 'Cozy' },
  { id: 'frontier', label: 'Frontier' },
  { id: 'maximalist', label: 'Maximalist' },
  { id: 'pop-art', label: 'Pop Art' },
  { id: 'zen', label: 'Zen' },
] as const;

// Ordered column-first (top→bottom, left→right) for 5-col grid - 30 items (6 rows × 5 cols)
export const MOODS = [
  // Row 1
  { id: 'bold', label: 'Bold' },
  { id: 'dark', label: 'Dark' },
  { id: 'intense', label: 'Intense' },
  { id: 'nostalgic', label: 'Nostalgic' },
  { id: 'serene', label: 'Serene' },
  // Row 2
  { id: 'calm', label: 'Calm' },
  { id: 'dramatic', label: 'Dramatic' },
  { id: 'intimate', label: 'Intimate' },
  { id: 'optimistic', label: 'Optimistic' },
  { id: 'soft', label: 'Soft' },
  // Row 3
  { id: 'cheerful', label: 'Cheerful' },
  { id: 'dreamy', label: 'Dreamy' },
  { id: 'luxurious', label: 'Luxurious' },
  { id: 'peaceful', label: 'Peaceful' },
  { id: 'sultry', label: 'Sultry' },
  // Row 4
  { id: 'confident', label: 'Confident' },
  { id: 'elegant', label: 'Elegant' },
  { id: 'melancholy', label: 'Melancholy' },
  { id: 'playful', label: 'Playful' },
  { id: 'vibrant', label: 'Vibrant' },
  // Row 5
  { id: 'cool', label: 'Cool' },
  { id: 'energetic', label: 'Energetic' },
  { id: 'moody', label: 'Moody' },
  { id: 'raw', label: 'Raw' },
  { id: 'warm', label: 'Warm' },
  // Row 6
  { id: 'curious', label: 'Curious' },
  { id: 'fresh', label: 'Fresh' },
  { id: 'mysterious', label: 'Mysterious' },
  { id: 'romantic', label: 'Romantic' },
  { id: 'whimsical', label: 'Whimsical' },
] as const;

// Ordered column-first (top→bottom, left→right) for 5-col grid - 20 items (4 rows × 5 cols)
export const PURPOSES = [
  // Row 1
  { id: 'brand-awareness', label: 'Brand Awareness' },
  { id: 'event-promo', label: 'Event Promo' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'product-launch', label: 'Product Launch' },
  { id: 'social-content', label: 'Social Content' },
  // Row 2
  { id: 'campaign', label: 'Campaign' },
  { id: 'flash-sale', label: 'Flash Sale' },
  { id: 'newsletter', label: 'Newsletter' },
  { id: 'rebranding', label: 'Rebranding' },
  { id: 'testimonial', label: 'Testimonial' },
  // Row 3
  { id: 'collaboration', label: 'Collaboration' },
  { id: 'giveaway', label: 'Giveaway' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'seasonal-sale', label: 'Seasonal Sale' },
  { id: 'trend-content', label: 'Trend Content' },
  // Row 4
  { id: 'editorial', label: 'Editorial' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'press-kit', label: 'Press Kit' },
  { id: 'showcase', label: 'Showcase' },
  { id: 'unboxing', label: 'Unboxing' },
] as const;

// Re-export sizes so existing imports keep working
export { ALL_SIZES as TEMPLATES, type SizeId as TemplateId } from '../sizes';

export type VibeId = (typeof VIBES)[number]['id'];
export type MoodId = (typeof MOODS)[number]['id'];
export type PurposeId = (typeof PURPOSES)[number]['id'];
