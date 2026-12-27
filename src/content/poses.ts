/** Poses people can copy at the camera. The pictures are public/poses/<id>-1.webp, <id>-2.webp and so on. */
export type PoseSet = { id: string; name: string; count: number; who: "solo" | "two" | "silly"; /** who made the pictures, when they are signed */ by?: string };

export const POSE_TABS = [["solo", "Just me"], ["two", "Two of us"], ["silly", "Cute and silly"]] as const;

export const POSES: PoseSet[] = [
  { id: "hearts", name: "Winks and hearts", count: 4, who: "solo" },
  { id: "dreamy", name: "Soft and dreamy", count: 4, who: "solo", by: "@cool.cps" },
  { id: "hands", name: "Hands on your face", count: 6, who: "solo" },
  { id: "easy", name: "Easy and relaxed", count: 9, who: "solo", by: "fotomate" },
  { id: "shades", name: "Cool with sunglasses", count: 9, who: "solo", by: "@vuivuivuivuivuivui" },
  { id: "classic", name: "Quiet and classic", count: 3, who: "solo" },
  { id: "giggles", name: "Giggles", count: 3, who: "two" },
  { id: "partners", name: "Partners in crime", count: 4, who: "two" },
  { id: "oldbooth", name: "Best friends", count: 4, who: "two" },
  { id: "curtain", name: "Hold on tight", count: 4, who: "two", by: "@chewybuby" },
  { id: "date", name: "Date day", count: 4, who: "two", by: "@chewybuby" },
  { id: "cats", name: "Funny animals", count: 4, who: "silly", by: "@chewybuby" },
  { id: "sea", name: "Silly best friends", count: 4, who: "silly", by: "@chewybuby" },
  { id: "bears", name: "Three friends", count: 4, who: "silly", by: "@chewybuby" },
];

export const poseUrl = (set: PoseSet, i: number) => `/poses/${set.id}-${(i % set.count) + 1}.webp`;
