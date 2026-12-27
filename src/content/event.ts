/**
 * Names, dates and words live here.
 * Leave `date`, `time` or `place` as null and the site simply doesn't mention it.
 */
export const event = {
  name: "bootey photobooth",
  nameKm: "ហាងថតរូបខ្មែរ",
  tagline: "A little moment, a forever memory.",
  date: null as string | null,
  time: null as string | null,
  place: null as string | null,
};

/** Shown in the footer of every page. */
export const contact = { email: "limpotkolbotey@gmail.com", phone: "078 264 554", phoneLink: "+85578264554", location: "Phnom Penh" };
export const social = [
  { name: "Facebook", href: "https://www.facebook.com/share/1FbnRq9NAc/" },
  { name: "Instagram", href: "https://www.instagram.com/lim_potkolbotey" },
  { name: "TikTok", href: "https://www.tiktok.com/@kolboteyy" },
];

/** The printing strip on the home page: the headline above the slot, and the letter on the back. */
export const letter = {
  handle: "bootey_photobooth_bio",
  headline: "A little moment, a forever memory.",
  opening: "Some days deserve more than just a memory. The laughter, the awkward smiles, the unplanned moments — capture them all and keep a little piece of today.",
  title: "Let's Make Memories",
  body: "Just smile, be silly, and let the camera do its thing.",
  quote: "Because ordinary moments become extraordinary memories.",
  sign: "With love, Bootey. ♡",
};

/** Beside the letter while it is being read. */
export const hello = {
  title: "welcome!",
  line: "i'm bootey",
  body: "Thank you for stopping by. Take a silly photo, keep it somewhere safe, and smile when you find it again.",
  sign: "Love always, Bootey ♡",
};

export type Page = { title: string; body: string[]; quote?: string };

export const stories: Page[] = [
  {
    title: "The studio with the painted sky",
    body: [
      "Before phones, you dressed up to have your picture taken. The photographer had one stool, one camera and one enormous painting of a temple.",
      "You stood in front of it and held very still. Everybody who saw the photo knew it was paint. Everybody said how nice Angkor looked that day.",
    ],
    quote: "Chin up. The temple is behind you.",
  },
  {
    title: "The first strip",
    body: [
      "The camera had only one button, so there was only one thing to do. Click! Out slid a strip of paper with four small pictures on it, eyes closed in every one.",
      "“Again,” everybody said, and fixed their hair.",
    ],
    quote: "The blinking ones are always the best ones.",
  },
  {
    title: "The space in the rice field",
    body: [
      "One friend didn't like photos. They said so three times, from behind the sugar palm, with mud up to their knees.",
      "So the others stood in the rice field and left a gap exactly one person wide. It took four minutes and half a num ansom. In the photo, there is no gap.",
    ],
    quote: "Leave a space. Somebody will come and fill it.",
  },
  {
    title: "What the stone faces are smiling at",
    body: [
      "People walk past the Bayon every morning, and every morning the faces are already smiling.",
      "Some say they know a secret. Others say they are just happy to see somebody. Both can be true.",
    ],
    quote: "Smile first. The stones will smile back.",
  },
];

/** Little messages inside the love letter on the home page. */
export const wishes = [
  "Long life, beauty, happiness and strength.",
  "Good luck to you, today and on the road home.",
  "May you be happy, and may your group photo be only slightly blurry.",
  "Smile! Take one silly photo. It's the one you'll keep.",
  "Thank you for standing a little closer to each other.",
];
