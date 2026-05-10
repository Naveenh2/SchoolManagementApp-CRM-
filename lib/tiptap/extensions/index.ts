/**
 * TipTap extension configurations and custom nodes.
 * Single source of truth for all TipTap extensions across the app.
 *
 * Configured extensions: highlight, read-only
 * Custom nodes: Mcq, FillBlank, MatchTheFollowingNode, TrueOrFalseNode
 */
export { commentMarkExtension } from "./comment-mark";
export { highlightExtension } from "./highlight";
export { getReadOnlyExtensions } from "./read-only";
export { Mcq } from "./mcq";
export { FillBlank } from "./fill-blank";
export { MatchTheFollowingNode } from "./match-the-following-node";
export { TrueOrFalseNode, type TrueOrFalseAttrs } from "./true-or-false-node";
export { CustomHeading, HEADING_CLASSES } from "./heading";
