"use server";

/**
 * Server actions for event-based XP (ported from sample app/actions).
 * Core logic lives in {@link "@/lib/gamification/xpEngine"}.
 */

import { getAuthUser } from "@/lib/auth/auth";
import type { ActivityType } from "@/lib/gamification/xp.constants";
import {
  addXpActivity,
  handleWrongMcq,
  updateTopicAccuracy,
  type AddXpResponse,
} from "@/lib/gamification/xpEngine";
import type { UpdateAccuracyParams } from "@/lib/gamification/xp.types";

export async function addXpActivityAction(
  activityType: ActivityType,
  topicId: number,
  referenceId?: number,
  classSubjectId?: number,
): Promise<AddXpResponse | null> {
  const u = await getAuthUser();
  if (!u || u.role !== "student") return null;
  return addXpActivity(
    u.userId,
    activityType,
    topicId,
    referenceId,
    classSubjectId,
  );
}

export async function handleWrongMcqAction(
  topicId: number,
  classSubjectId?: number,
): Promise<void> {
  const u = await getAuthUser();
  if (!u || u.role !== "student") return;
  await handleWrongMcq(u.userId, topicId, classSubjectId);
}

export async function updateTopicAccuracyAction(
  params: Omit<UpdateAccuracyParams, "studentId">,
): Promise<AddXpResponse | null> {
  const u = await getAuthUser();
  if (!u || u.role !== "student") return null;
  return updateTopicAccuracy({
    ...params,
    studentId: u.userId,
  });
}
