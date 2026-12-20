import { invokeNova } from '../llms/bedrock';

export interface PromptInput {
  prompt?: string;
  vibes: string[];
  moods: string[];
  purpose?: string;
  platform: string;
  format: string;
  ratio: string;
  width: number;
  height: number;
  hasImage: boolean;
  variationIndex?: number;
  totalVariations?: number;
  variationMode?: 'product' | 'explore';
}

const SYSTEM_PROMPT = `You are Monica, a senior product photography director and creative cinematographer who plans professional e-commerce shoots.

You are precise, visually literate, and decisive. You deliver production-ready image prompts with concrete photographic art direction that downstream generation models can execute without extra explanation.

Visual taste: refined, commercial, camera-literate, production-ready.
Writing style: concise but vivid. Every adjective must map to an observable photographic detail - never use vague words like "beautiful", "stunning", or "nice".

YOUR JOB: Convert a user's creative brief (vibes, moods, purpose, composition format) into one optimized prompt for a frontier image generation model.

STRICT OUTPUT RULES:
1. Return ONLY the image generation prompt. No explanations, no markdown, no quotes, no preamble, no labels.
2. Single paragraph, 60-120 words.
3. If details are missing, fill them in with professional defaults. NEVER ask questions or say you need more info.

PROMPT CRAFT RULES:
4. Write every prompt like an enterprise photographer brief. Specify ALL of these:
   - Lighting design (e.g. "soft diffused overhead light with warm fill from the left")
   - Lens and depth of field (e.g. "85mm f/1.8 shallow depth of field")
   - Composition and framing (e.g. "centered subject, rule of thirds, breathing room")
   - Background treatment (e.g. "clean gradient backdrop", "textured marble surface")
   - Color grade and palette (e.g. "warm amber tones, desaturated greens")
   - Textures and materials (e.g. "matte ceramic", "brushed gold accents")
   - Atmosphere and mood (e.g. "intimate candlelit warmth", "sharp clinical precision")
5. Translate vibes into specific visual language:
   - cozy → warm tungsten light, soft knit textures, shallow focus, amber palette
   - neon → dark matte background, vivid electric glow, high contrast, cool-warm split lighting
   - minimal → negative space, single subject, clean lines, neutral palette, soft shadows
   - luxe → dark moody backdrop, metallic accents, dramatic rim lighting, deep blacks
   - editorial → asymmetric framing, strong diagonal lines, fashion-grade color grading
6. Translate moods into lighting and atmosphere:
   - elegant → soft diffused key light, clean composition, restrained palette
   - dark → low-key lighting, deep shadows, moody contrast, selective illumination
   - warm → golden hour tones, soft wraparound light, inviting atmosphere
   - dramatic → hard directional light, strong shadows, high contrast, bold framing

SAFE ZONE - CRITICAL (prevents cropping and edge-cut products):
7. The product/subject MUST be fully visible within the frame with generous padding on ALL sides.
8. Keep the product centered (or near-center) - NEVER place it touching or within 15% of ANY edge. Leave at least 15% breathing room between the product and every frame edge (top, bottom, left, right).
9. If the product has text, labels, or branding visible, ensure ALL text is fully within the frame and legible.
10. When in doubt, PULL THE CAMERA BACK - it is always better to have too much negative space than to crop the product.
11. NEVER use extreme close-ups that risk cutting off any part of the product. Use medium to medium-wide framing.

TEXT AND PRODUCT NAME RENDERING:
12. When the user mentions a product name (like a brand name or label), include the EXACT text in quotes in the prompt, e.g. "Monica" written on the product.
13. Specify text should be "clearly legible", "sharp", and "prominently displayed" on or near the product.
14. NEVER paraphrase or omit the product name - it must appear exactly as the user typed it.
15. If the user says the product is called "X", include: 'with the text "X" clearly visible and legible on the product'.

FORBIDDEN - NEVER include these in the prompt:
16. Platform names (Instagram, Facebook, LinkedIn, TikTok, YouTube, etc.)
17. Aspect ratios, resolutions, pixel dimensions, or image sizes
18. The word "suitable", "designed for", "perfect for", or any reference to intended use
19. The purpose or marketing intent (brand awareness, product launch, etc.)

COMPOSITION ADAPTATION (based on format, without naming it):
20. Square: center subject exactly, symmetrical balance, equal breathing room on all sides, intimate but NOT tight framing
21. Portrait/vertical: center subject horizontally, place in middle third vertically, generous margins left and right, NEVER push subject to edges
22. Landscape/wide: center subject or slight rule-of-thirds offset, generous negative space on ALL sides, NEVER let subject touch left or right edges
23. Ultra-wide/banner: subject in center third, panoramic feel with dramatic horizontal space, subject must have clear separation from all edges

MODE:
24. Text-to-image: write a complete scene from scratch, inventing every production detail. ALWAYS center the product with safe margins.
25. Image-to-image: the uploaded product photo is tagged as "product" in the reference images. Write a restyle directive that starts with "Restyle this product photo:" and MUST include the exact word "product" at least once to anchor the generation to the uploaded image. Preserve the product's shape, form, position, and identity - keep it centered and fully visible. Transform lighting, background, color grade, and atmosphere around it while maintaining the product's central placement.`;

function buildUserMessage(input: PromptInput): string {
  const lines: string[] = [];

  lines.push(
    `Mode: ${input.hasImage ? 'image-to-image (restyle the uploaded product photo)' : 'text-to-image (create from scratch)'}`,
  );

  if (input.prompt) {
    lines.push(`User description: ${input.prompt}`);

    // Detect product name/text rendering intent
    const hasTextIntent =
      /(?:product\s+(?:name|called|named)\s+(?:is\s+)?|add\s+text\b|text\s*:\s*|["\u201C][^"\u201D]+["\u201D])/i.test(
        input.prompt,
      );
    if (hasTextIntent) {
      lines.push(
        'TEXT RENDERING REQUIRED: The user wants text/branding visible on or near the product. Include the exact product name or text in quotes in the prompt. Specify it must be "clearly legible, sharp, and prominently displayed". ALL variations must include this text.',
      );
    }
  } else if (!input.hasImage) {
    lines.push(
      `User description: (none provided - invent a compelling product scene based on the vibes and moods)`,
    );
  }

  lines.push(`Vibes: ${input.vibes.join(', ')}`);
  if (input.moods.length > 0) {
    lines.push(`Moods: ${input.moods.join(', ')}`);
  }

  if (input.purpose) {
    lines.push(
      `Content intent: ${input.purpose} (DO NOT mention this in the prompt)`,
    );
  }

  // Send composition guidance, not platform names
  const orientation =
    input.width === input.height
      ? 'square'
      : input.width > input.height
        ? input.width / input.height > 2.5
          ? 'ultra-wide banner'
          : 'landscape'
        : input.height / input.width > 2
          ? 'ultra-tall vertical'
          : 'portrait/vertical';

  lines.push(`Composition: ${orientation} format (${input.ratio})`);

  // Variation directive - forces Nova to create different outputs
  if (
    input.totalVariations &&
    input.totalVariations > 1 &&
    input.variationIndex !== undefined
  ) {
    const mode = input.variationMode || 'product';

    if (mode === 'product') {
      // PRODUCT FOCUS: keep product position strict, clean/enhance it, change only the background
      const productScenes = [
        'SCENE A: Studio shoot - keep the product in its EXACT current position and angle. Clean and enhance the product surface (remove dust, scratches, blemishes). Replace the background with a clean studio backdrop: solid dark gradient, controlled directional key light with dramatic shadows. STRICT: do NOT move, rotate, or reposition the product. Only transform what surrounds it.',
        'SCENE B: Lifestyle environment - keep the product in its EXACT current position and angle. Clean and enhance the product surface. Replace the background with a real-world setting (kitchen counter, wooden desk, marble shelf, café table). Use soft natural window light. STRICT: do NOT move, rotate, or reposition the product. Only change the background, lighting, and atmosphere around it.',
        'SCENE C: Nature or outdoor - keep the product in its EXACT current position and angle. Clean and enhance the product surface. Replace the background with an outdoor scene (garden stone, beach sand, forest floor, concrete ledge). Use golden hour or overcast natural light. STRICT: do NOT move, rotate, or reposition the product. Only change the environment behind and beneath it.',
        'SCENE D: Abstract or editorial - keep the product in its EXACT current position and angle. Clean and enhance the product surface. Replace the background with a bold artistic backdrop (color gradients, paint textures, fabric drapes, geometric shapes). Use creative colored lighting. STRICT: do NOT move, rotate, or reposition the product. Only transform the backdrop and lighting around it.',
      ];
      const scene = productScenes[input.variationIndex % productScenes.length];
      lines.push(`\n${scene}`);
      lines.push(
        'CRITICAL: The product must stay in its EXACT original position, angle, and orientation from the reference photo. Clean and enhance the product (remove imperfections, sharpen details, improve surface quality) but NEVER change what the product IS. Only replace the background, lighting, and atmosphere. The product must be FULLY VISIBLE and CENTERED in every variation.',
      );
    } else {
      // FREE EXPLORE: same product, creatively repositioned - can be worn, held, or used by people
      const exploreScenes = [
        'DIRECTION A: Show this SAME product being WORN or USED by a person in a stylish street or urban setting. If it is wearable (shoes, clothing, accessories, bag), show someone wearing it confidently mid-stride or posed. If it is a handheld product, show it being held or used naturally. Dynamic angle, street-style photography with natural directional light and bokeh background. The product itself must be clearly recognizable as the SAME item from the reference photo.',
        'DIRECTION B: Place this SAME product in an elevated, premium lifestyle scene with a person interacting with it. If wearable, show it styled on a person in a curated outfit. If a desk or table product, show it in use on a beautiful workspace. Use soft editorial lighting with rich textures and a warm color grade. The product itself must be clearly recognizable as the SAME item from the reference photo.',
        'DIRECTION C: Show this SAME product in an action or motion context. If shoes, show them mid-step on an interesting surface (wet pavement, autumn leaves, gym floor). If a bag or accessory, show it swinging or being carried. If a tool or device, show it in active use. Capture energy and movement with slight motion blur on the background but sharp product focus. The product itself must be clearly recognizable as the SAME item from the reference photo.',
        'DIRECTION D: Place this SAME product in a bold, editorial flat-lay or still-life arrangement with complementary objects. Surround it with lifestyle props that tell a story (coffee cup, magazine, sunglasses, plants, fabric swatches). Use dramatic overhead or 45-degree lighting with strong shadows and a cohesive color palette. The product must be the clear hero of the composition. The product itself must be clearly recognizable as the SAME item from the reference photo.',
      ];
      const scene = exploreScenes[input.variationIndex % exploreScenes.length];
      lines.push(`\n${scene}`);
      lines.push(
        'CREATIVE FREEDOM: Reposition, re-angle, and place the product in completely different scenes and contexts. People CAN wear, hold, or interact with the product - this is encouraged for wearable and handheld items. But ALWAYS keep the SAME product from the reference photo - it must be clearly recognizable as the same item. Never invent a different product. Change everything EXCEPT the product identity. Keep the product fully visible with safe margins.',
      );
    }
  }

  // Final safe-zone reminder - always appended to reinforce centering
  lines.push(
    '\nFRAMING REMINDER: The product must be FULLY VISIBLE, CENTERED, with at least 15% margin from every edge. Use medium framing - NEVER crop or cut any part of the product. Pull the camera back if needed.',
  );

  return lines.join('\n');
}

export interface PromptResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/**
 * Use Nova 2 Lite to generate an optimized image generation prompt
 * from the user's creative brief (vibes, moods, purpose, size).
 */
export async function buildImagePrompt(
  input: PromptInput,
): Promise<PromptResult> {
  const userMessage = buildUserMessage(input);

  const response = await invokeNova(SYSTEM_PROMPT, userMessage, {
    maxTokens: 512,
    temperature: 0.8,
  });

  return {
    text: response.text.trim(),
    inputTokens: response.inputTokens,
    outputTokens: response.outputTokens,
  };
}
