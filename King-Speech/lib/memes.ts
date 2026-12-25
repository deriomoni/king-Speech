// Crown memes (owner's art, Dec 2026). assets/memes:
//   proud-crying.jpg    — after the rank door: «Безумно горжусь тобой»
//   avatar-default.jpg  — avatar until the player sets a photo
//   tuxedo.png          — over the «all topics need a subscription» lock
//   thinking.png        — «nothing found» in the topic catalog
// Transparent PNGs had their white background cut (flood fill from the edges).
import type { ImageSourcePropType } from "react-native";

export const MEMES = {
  proudCrying: require("@/assets/memes/proud-crying.jpg") as ImageSourcePropType,
  avatarDefault: require("@/assets/memes/avatar-default.jpg") as ImageSourcePropType,
  tuxedo: require("@/assets/memes/tuxedo.png") as ImageSourcePropType,
  thinking: require("@/assets/memes/thinking.png") as ImageSourcePropType,
};

/** width / height of each cut-out sticker, so it can be sized without layout jumps */
export const MEME_ASPECT = {
  tuxedo: 774 / 623,
  thinking: 574 / 623,
};
