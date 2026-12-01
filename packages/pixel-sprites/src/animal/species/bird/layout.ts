// Where the parts of a duck and of a chicken stand across the picture, which are the same for both: they are drawn in one way, on the same masks, so a wing, a tail, a leg or a chest
// patch is at one x in either. Heights differ (a duck sits lower), so each species keeps its own.

/** Across, the front and back views share the head and the body, so each stands at one x in both; from the side the head and the body have an x of their own. */
export const FRONT_BODY_X = 2;
export const FRONT_HEAD_X = 3;
export const SIDE_BODY_X = 1;
export const SIDE_HEAD_X = 6;
/** The tail seen from behind. */
export const BACK_TAIL_X = 4;

/** The chest is a patch on the front of the body: from the side the end of it nearest the head, from the front the middle. */
export const SIDE_CHEST_X = 6;
export const FRONT_CHEST_X = 4;

/**
 * A wing that is not folded is turned about the shoulder: the row where it joins the body, and the end of the mask nearest the body (the column next to it, the left edge of the front body
 * from the front, and the shoulder from the side). The right wing from the front is the left one turned round, and stands `FRONT_WING_RIGHT_X` across.
 */
export const WING_ROOT_Y = 6;
export const FRONT_WING_ROOT_X = 1;
export const SIDE_WING_ROOT_X = 4;
export const FRONT_WING_RIGHT_X = FRONT_BODY_X + 8;

/** How far the tail is shaken: a pixel from behind; from the side it is bent about its root, its top moving `SIDE_LEAN` columns. */
export const SHAKE = 1;
export const SIDE_LEAN = 2;

/** How far a scratching foot is lifted off the ground, from the side and from the front. */
export const SCRATCH_LIFT_SIDE = 2;
export const SCRATCH_LIFT_FRONT = 1;

/** The legs, walking or standing: two from the side and from the front (the right one from the front is turned round). */
export const SIDE_LEG_XS = [{ x: 4 }, { x: 6 }];
export const FRONT_LEG_XS = [{ x: 3 }, { x: 7, mirror: true }];
/** Scratching, one leg stands where it was, and the other is lifted and then raked back along the ground. */
export const SIDE_STANDING_LEG_XS = [{ x: 4 }];
export const FRONT_STANDING_LEG_XS = [{ x: 7, mirror: true }];
export const SIDE_LIFTED_LEG_X = 7;
export const SIDE_RAKED_LEG_X = 5;
export const FRONT_LIFTED_LEG_X = 2;
export const FRONT_RAKED_LEG_X = 4;
