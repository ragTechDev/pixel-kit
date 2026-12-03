import { stampRasters } from "../core/stamp";
import { avatarHands, buildAvatar, type AvatarConfig } from "./buildAvatar";

/**
 * Two avatars shaking hands, as one picture: the first faces right and the second faces left, each with the right arm reached out, set so
 * their hands are in the same place and both stand on the same ground. A gesture in `left` or `right` is replaced by the reach, and a game
 * may tint the picture (a sepia press photograph) as it likes. One pixel of margin is left on the left and on the bottom.
 */
export function buildHandshake(left: AvatarConfig, right: AvatarConfig) {
    const reach = { armPose: "reach", armSide: "right" } as const;
    const a: AvatarConfig = { ...left, ...reach, headOrientation: "right" };
    const b: AvatarConfig = { ...right, ...reach, headOrientation: "left" };
    const pa = buildAvatar(a);
    const pb = buildAvatar(b);
    // The right-hand one is shifted so that his hand lands on the other's.
    const dx = avatarHands(a).right!.x - avatarHands(b).right!.x;
    const width = Math.max(pa.width, dx + pb.width);
    const height = Math.max(pa.height, pb.height);
    return stampRasters(width + 2, height + 1, [
        { raster: pa, x: 1, y: height - pa.height },
        { raster: pb, x: 1 + dx, y: height - pb.height }
    ]);
}
