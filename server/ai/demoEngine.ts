import {
  DebateTurn,
  ElfId,
  GiftRecommendation,
  RecipientProfile,
  SantaDecisionResult,
  getBudgetMeta,
  isPriceWithinBudget,
} from '../../src/types/council.ts';

function pickPrimaryInterest(profile: RecipientProfile): string {
  const all = [
    ...profile.interests,
    ...profile.customInterests
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  return all[0] || 'cozy moments and hobbies';
}

function pickSecondaryInterest(profile: RecipientProfile): string {
  const all = [
    ...profile.interests,
    ...profile.customInterests
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  return all[1] || all[0] || 'everyday creativity';
}

function pickTargetPrice(tier: RecipientProfile['budgetTier'], offsetIndex: number): number {
  switch (tier) {
    case 'under-500':
      return [399, 450, 480][offsetIndex] ?? 425;
    case '500-1000':
      return [799, 899, 950][offsetIndex] ?? 850;
    case '1000-2000':
      return [1499, 1650, 1850][offsetIndex] ?? 1599;
    case '2000-5000':
      return [3299, 3850, 4200][offsetIndex] ?? 3499;
    case 'above-5000':
      return [6499, 7200, 8500][offsetIndex] ?? 6999;
  }
}

export function generateDemoGifts(profile: RecipientProfile): GiftRecommendation[] {
  const primary = pickPrimaryInterest(profile);
  const secondary = pickSecondaryInterest(profile);
  const budget = getBudgetMeta(profile.budgetTier);
  const name = profile.name.trim() || 'your recipient';
  const rel = profile.relationship.toLowerCase();
  const primaryLower = primary.toLowerCase();

  // Tailor practical, sentimental, and chaotic concepts to budget & interests
  const priceOliver = pickTargetPrice(profile.budgetTier, 0);
  const priceBella = pickTargetPrice(profile.budgetTier, 1);
  const priceZippy = pickTargetPrice(profile.budgetTier, 2);

  const oliverGiftByTier: Record<RecipientProfile['budgetTier'], { name: string; desc: string }> = {
    'under-500': {
      name: `Ergonomic Brass & Bamboo Desk Organizer for ${primary}`,
      desc: `A compact, multi-slot organizer crafted from sustainable bamboo with a dedicated slot for ${primaryLower} accessories and daily essentials.`,
    },
    '500-1000': {
      name: `Insulated Stainless Steel Travel Tumbler & ${primary} Utility Kit`,
      desc: `A double-wall vacuum-insulated tumbler paired with a durable canvas pouch designed to keep ${name}'s ${primaryLower} gear neat on the go.`,
    },
    '1000-2000': {
      name: `Smart Rechargeable Desk Lamp with Pen & ${primary} Dock`,
      desc: `A warm-dimming LED task lamp with three color temperatures, USB-C fast charging, and a weighted organizer tray built for years of daily use.`,
    },
    '2000-5000': {
      name: `Artisan Leather & Brass Everyday Carry Folio for ${primary}`,
      desc: `A full-grain stitched organizer folio with modular pockets, brass hardware, and weather-resistant lining tailored to ${name}'s routine.`,
    },
    'above-5000': {
      name: `Premium Noise-Isolating Studio Companion & ${primary} Workstation Bundle`,
      desc: `High-end daily gear combining long-lasting build quality, tactile precision, and effortless comfort tailored to ${name}'s ${primaryLower} sessions.`,
    },
  };

  const bellaGiftByTier: Record<RecipientProfile['budgetTier'], { name: string; desc: string }> = {
    'under-500': {
      name: `Handwritten "12 Moments of Us" Keepsake Jar & Wax-Sealed Letter`,
      desc: `A frosted glass memory jar filled with twelve rolled parchment notes celebrating ${name}'s ${primaryLower} spirit, sealed with crimson wax.`,
    },
    '500-1000': {
      name: `Custom Engraved Wooden Photo & ${primary} Story Frame`,
      desc: `A warm walnut frame engraved with ${name}'s name and ${profile.occasion.toLowerCase()} date, paired with a personal dedication card.`,
    },
    '1000-2000': {
      name: `Personalized Star-Map & Memory Chronicle Book for ${name}`,
      desc: `A linen-bound keepsake featuring the night sky from a meaningful date in ${name}'s life alongside custom notes on ${primaryLower} and ${secondary.toLowerCase()}.`,
    },
    '2000-5000': {
      name: `Bespoke Illustrated Portrait & Hand-Poured Cedar Candle Gift Box`,
      desc: `A framed custom illustration capturing ${name} in their element with ${primaryLower}, nestled beside a warm spiced-pine candle and velvet ribbon.`,
    },
    'above-5000': {
      name: `Heirloom Engraved Brass Music Box & Custom Memory Treasure Chest`,
      desc: `An heirloom wooden keepsake chest with brass inlay, custom engraved plaque for ${name}, and curated photo-and-letter compartments.`,
    },
  };

  const zippyGiftByTier: Record<RecipientProfile['budgetTier'], { name: string; desc: string }> = {
    'under-500': {
      name: `Mystery Confetti Pop-Box with Giant Reindeer Socks & ${primary} Dare Cards`,
      desc: `A spring-loaded festive surprise box that bursts with snow-confetti when opened, revealing ultra-cozy novelty socks and custom challenge cards.`,
    },
    '500-1000': {
      name: `LED Dancing Penguin Speaker & Secret ${primary} Treasure Tin`,
      desc: `A pocket-sized glowing penguin that grooves to music while guarding a hidden compartment stuffed with ${name}'s favorite quirky treats.`,
    },
    '1000-2000': {
      name: `Custom Bobblehead-Style ${primary} Trophy & Musical Gift Vault`,
      desc: `A hilarious sculpted mini-statue celebrating ${name} as the undisputed champion of ${primaryLower}, locked inside a jingle-bell puzzle box.`,
    },
    '2000-5000': {
      name: `Interactive North Pole Escape-Box Adventure & ${primary} Mystery Crate`,
      desc: `A multi-stage locked wooden puzzle crate where every clue relates to ${name}'s quirks, leading to a grand ${primaryLower} surprise inside.`,
    },
    'above-5000': {
      name: `VIP "Golden Ticket" Surprise Experience Box with Theatrical Countdown`,
      desc: `An over-the-top gilded reveal kit packed with playful props, custom clues, and a spontaneous adventure voucher centered around ${primaryLower}.`,
    },
  };

  const oliverChoice = oliverGiftByTier[profile.budgetTier];
  const bellaChoice = bellaGiftByTier[profile.budgetTier];
  const zippyChoice = zippyGiftByTier[profile.budgetTier];

  const recommendations: GiftRecommendation[] = [
    {
      elfId: 'oliver',
      elfName: 'Oliver',
      elfRole: 'The Practical Elf',
      giftName: oliverChoice.name,
      description: oliverChoice.desc,
      estimatedPriceInr: priceOliver,
      withinBudget: isPriceWithinBudget(priceOliver, profile.budgetTier),
      budgetNote: `Checked against ${budget.label}`,
      whySuitable: `Built for a ${profile.age}-year-old ${rel} who appreciates reliable, clutter-free quality for ${profile.occasion}.`,
      interestMatch: `Directly supports ${name}'s interest in ${primary} with durable everyday utility.`,
      budgetFitReason: `At ₹${priceOliver.toLocaleString('en-IN')}, it sits comfortably inside ${budget.label} with maximum daily cost-per-use value.`,
      elfVoicePitch: `Listen, ${name} won't toss this in a drawer on December 26th. It solves a real everyday need, looks sharp, and leaves zero buyer's remorse in the ${budget.label} ledger!`,
    },
    {
      elfId: 'bella',
      elfName: 'Bella',
      elfRole: 'The Sentimental Elf',
      giftName: bellaChoice.name,
      description: bellaChoice.desc,
      estimatedPriceInr: priceBella,
      withinBudget: isPriceWithinBudget(priceBella, profile.budgetTier),
      budgetNote: `Checked against ${budget.label}`,
      whySuitable: `Honors the emotional bond with your ${rel} and turns ${profile.occasion} into a lifelong memory.`,
      interestMatch: `Weaves ${name}'s love for ${primary} and ${secondary} into a deeply personal story.`,
      budgetFitReason: `Priced around ₹${priceBella.toLocaleString('en-IN')}, every rupee goes into craftsmanship and heartfelt meaning within ${budget.label}.`,
      elfVoicePitch: `When ${name} opens this, their eyes will light up! Gadgets wear out, but knowing someone truly noticed who they are? That warmth stays forever.`,
    },
    {
      elfId: 'zippy',
      elfName: 'Zippy',
      elfRole: 'The Chaotic Elf',
      giftName: zippyChoice.name,
      description: zippyChoice.desc,
      estimatedPriceInr: priceZippy,
      withinBudget: isPriceWithinBudget(priceZippy, profile.budgetTier),
      budgetNote: `Checked against ${budget.label}`,
      whySuitable: `Injects pure electricity into ${profile.occasion}—ideal for making a ${profile.age}-year-old ${rel} laugh out loud.`,
      interestMatch: `Flips ${name}'s passion for ${primary} into an unforgettable theatrical reveal!`,
      budgetFitReason: `At ₹${priceZippy.toLocaleString('en-IN')}, it maximizes smiles-per-rupee while staying strictly inside ${budget.label}!`,
      elfVoicePitch: `BOOM! Forget polite smiles—we want dramatic gasps and instant joy! ${name} will talk about unwrapping this for the next five winters!`,
    },
  ];

  return recommendations;
}

export function generateDemoDebate(
  profile: RecipientProfile,
  gifts: GiftRecommendation[]
): DebateTurn[] {
  const oliverGift = gifts.find((g) => g.elfId === 'oliver')?.giftName ?? 'practical gear';
  const bellaGift = gifts.find((g) => g.elfId === 'bella')?.giftName ?? 'a heartfelt keepsake';
  const zippyGift = gifts.find((g) => g.elfId === 'zippy')?.giftName ?? 'a wild surprise';
  const name = profile.name.trim() || 'our recipient';
  const primary = pickPrimaryInterest(profile);
  const budget = getBudgetMeta(profile.budgetTier).label;

  return [
    {
      turnNumber: 1,
      speaker: 'oliver',
      message: `Santa, let's look at the numbers! For ${name}'s ${profile.occasion}, "${oliverGift}" delivers real daily utility inside ${budget}. Why buy something that gathers dust?`,
      reaction: 'proud',
    },
    {
      turnNumber: 2,
      speaker: 'bella',
      message: `Oliver, you're treating ${name} like a spreadsheet! A ${profile.relationship.toLowerCase()} deserves warmth. "${bellaGift}" captures their love for ${primary} and stays in their heart forever.`,
      reaction: 'heartfelt',
      targetElf: 'oliver',
    },
    {
      turnNumber: 3,
      speaker: 'zippy',
      message: `BEEP BOOP! Both of you are way too calm! Wait until ${name} unwraps "${zippyGift}"! Confetti! Giggles! Pure festive chaos!`,
      reaction: 'cheer',
    },
    {
      turnNumber: 4,
      speaker: 'oliver',
      message: `Zippy, a spring-loaded surprise at the dinner table is NOT practical! What if ${name} wants something refined and lasting for ${primary}?`,
      reaction: 'eyeroll',
      targetElf: 'zippy',
    },
    {
      turnNumber: 5,
      speaker: 'zippy',
      message: `Refined?! ${name} is ${profile.age}, not a museum statue! Besides, my pick still fits ${budget} AND turns unwrapping into a spectacle!`,
      reaction: 'laugh',
      targetElf: 'oliver',
    },
    {
      turnNumber: 6,
      speaker: 'bella',
      message: `Okay, I admit Zippy's surprise would get a huge smile... and Oliver's pick is genuinely thoughtful for ${primary}. Can't we focus on what truly makes ${name} feel cherished?`,
      reaction: 'gasp',
    },
    {
      turnNumber: 7,
      speaker: 'oliver',
      message: `Fine—heartfelt matters, Bella. Just promise me whichever gift Santa crowns respects ${budget} and actually connects to ${name}'s real life.`,
      reaction: 'proud',
      targetElf: 'bella',
    },
    {
      turnNumber: 8,
      speaker: 'zippy',
      message: `Deal! Wait—Santa is reaching for the Golden Quill! Hold onto your candy canes, everybody!`,
      reaction: 'scheming',
    },
  ];
}

export function generateDemoSantaDecision(
  profile: RecipientProfile,
  gifts: GiftRecommendation[]
): SantaDecisionResult {
  const personalities = profile.personalities.map((p) => p.toLowerCase());
  const rel = profile.relationship.toLowerCase();
  const occasion = profile.occasion.toLowerCase();

  let winningElf: ElfId = 'bella';
  if (
    personalities.some((p) => ['funny', 'adventurous', 'playful', 'energetic'].includes(p)) &&
    !['mother', 'father', 'colleague'].includes(rel)
  ) {
    winningElf = 'zippy';
  } else if (
    personalities.some((p) => ['practical', 'calm', 'minimalist', 'analytical'].includes(p)) ||
    rel === 'colleague'
  ) {
    winningElf = 'oliver';
  } else if (
    personalities.some((p) => ['emotional', 'creative', 'romantic', 'thoughtful'].includes(p)) ||
    ['anniversary', 'mother', 'father', 'partner'].some((k) => occasion.includes(k) || rel.includes(k))
  ) {
    winningElf = 'bella';
  }

  const chosen = gifts.find((g) => g.elfId === winningElf) ?? gifts[1] ?? gifts[0];
  const primary = pickPrimaryInterest(profile);
  const name = profile.name.trim() || 'your special person';

  const scoreByElf: Record<ElfId, SantaDecisionResult['evaluationScores']> = {
    oliver: { practical: 10, emotional: 7, creativity: 8, interestAlignment: 9, budgetFit: 10 },
    bella: { practical: 8, emotional: 10, creativity: 9, interestAlignment: 9, budgetFit: 9 },
    zippy: { practical: 7, emotional: 9, creativity: 10, interestAlignment: 9, budgetFit: 9 },
  };

  const reasons: Record<ElfId, string> = {
    oliver: `Oliver's recommendation stood out for its thoughtful balance of daily usefulness, enduring build quality, and sharp value inside ${getBudgetMeta(profile.budgetTier).label}. For ${name}'s personality, a reliable companion for ${primary} delivers joy long after the wrapping paper settles.`,
    bella: `Bella listened most closely to the heart of this ${profile.occasion}. By weaving ${name}'s love for ${primary} into a personal keepsake within ${getBudgetMeta(profile.budgetTier).label}, she created a gift that deepens your bond as ${profile.relationship.toLowerCase()}.`,
    zippy: `Zippy reminded the Council that joy is half the magic! Given ${name}'s lively spirit and ${profile.occasion}, this clever surprise delivers an unforgettable unboxing moment while still honoring ${primary} and ${getBudgetMeta(profile.budgetTier).label}.`,
  };

  const reactions: Record<ElfId, Record<ElfId, string>> = {
    oliver: {
      oliver: 'YES! Logic, craftsmanship, and zero wasted rupees win the Golden Seal!',
      bella: 'A truly worthy choice, Oliver—I can see how much ${name} will use it every day!',
      zippy: 'Okay, okay, fine—at least wrap it in extra sparkly paper, Oliver!',
    },
    bella: {
      oliver: 'Well played, Bella. Even my ledger agrees that kind of warmth is priceless.',
      bella: 'Oh, thank you Santa! I know ${name} is going to treasure this forever!',
      zippy: 'Aww! Even I teared up a tiny bit! Can I still sneak confetti into the box?',
    },
    zippy: {
      oliver: 'By my brass ruler... Santa actually picked the chaos option! Fair play, Zippy.',
      bella: 'Honestly, seeing ${name} laugh like that will be its own sweet memory!',
      zippy: 'WOOHOO!! I TOLD YOU!! NEVER DOUBT THE JINGLE BELL GENIUS!!',
    },
  };

  const r = reactions[winningElf];

  return {
    winningElf,
    winningGiftName: chosen.giftName,
    estimatedPriceInr: chosen.estimatedPriceInr,
    whySantaChose: reasons[winningElf],
    whyItSuitsRecipient: `Crafted specifically for ${name} (age ${profile.age}, your ${profile.relationship.toLowerCase()}) who enjoys ${primary} and brings a ${profile.personalities.join(', ') || 'wonderful'} energy to every room.`,
    heartfeltMessage: `Ho, ho, ho! May this gift bring warmth, laughter, and a quiet moment of wonder to ${name} this ${profile.occasion}. Remember—the finest magic in any box is the thought you placed inside it.`,
    evaluationScores: scoreByElf[winningElf],
    elfReactions: {
      oliver: r.oliver.replace('${name}', name),
      bella: r.bella.replace('${name}', name),
      zippy: r.zippy.replace('${name}', name),
    },
  };
}
