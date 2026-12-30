// Core entry: pure TypeScript, no React, no DOM. It runs the same in a browser, a test or a server.
export { createLoop, type Loop, type LoopOptions, type LoopResult } from "./loop";
export { actions, createInput, directions, isAction, type Action, type Direction, type Input } from "./input";
export { cameraOrigin, createCamera, type Camera, type Size } from "./camera";
export { createWalker, isWalkable, neighbor, type Walker, type WalkerOptions, type WalkOptions, type WalkResult } from "./walker";
export { createMover, isOpen, overlaps, type Mover, type MoverOptions } from "./mover";
export { legPoseOf, type LegPoseName, type Strider } from "./stride";
export { createCarry, type Carry, type CarryOptions, type CarryPhase, type CarryPose } from "./carry";
export { createPopups, type Anchor, type Popup, type PopupOptions, type Popups, type Rect } from "./popups";
export { createDialogue, type AdvanceResult, type Choice, type Dialogue, type DialogueOptions, type Line } from "./dialogue";
export { createClock, type Clock, type ClockOptions } from "./clock";
export { createScenes, type Scene, type SceneStack } from "./scenes";
export { createGame, type Game, type GameOptions } from "./game";
export { stepToward, type Point, type Step } from "./steer";
export { createWanderer, type Wanderer, type WandererOptions } from "./wander";
export { createTransition, type Transition, type TransitionOptions } from "./transition";
export { createToss, type Flight, type Toss, type TossOptions } from "./toss";
export { fitWindow, TARGET_HEIGHT } from "./fit";
export { scrollToShow, visibleArea, type Span, type ViewportLike, type VisibleArea } from "./keyboard";
