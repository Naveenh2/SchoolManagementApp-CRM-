import { NextCard } from "@/app/api/flashcard/type";
import { Flashcard, ReviewQuality } from "@prisma/client";
import { logger } from "@/lib/logger";
import { parseJsonSafe } from "@/lib/utils";
import { calculateNextIntervalByRating } from "@/lib/srs";

export class FlashcardScheduler {
  queue: NextCard[] = [];
  learningQueue: NextCard[] = [];
  sessionCardIds: Set<number> = new Set();
  length: number = 0;

  getTotalSessionCards(): number {
    return this.sessionCardIds.size;
  }

  getTotalCardsLength(): number {
    return this.length;
  }

  async init(): Promise<void> {
    this.length = await this.refill();
  }

  async getNextCard(): Promise<NextCard | null> {
    try {
      const now = Date.now();
      let minIndex = -1;
      for (const [index, item] of this.learningQueue.entries()) {
        if (!item.dueAt || item.dueAt > now) continue;

        if (minIndex === -1 || item.dueAt < this.learningQueue[minIndex].dueAt!) {
          minIndex = index;
        }
      }
      
      if (minIndex !== -1) {
        return this.learningQueue.splice(minIndex, 1)[0];
      }

      if (this.queue.length > 0) {
        return this.queue.shift()!;
      }

      // NEW: if review is done -> process learning queue immediately
      if (this.learningQueue.length > 0) {
        const card = this.learningQueue.shift()!;
        return card;
      }

      if (this.learningQueue.length === 0) {
        await this.refill();
      }

      return this.queue.shift() ?? null;
    } catch (error) {
      logger.error({ error }, "getNextCard crashed");
      return null;
    }
  }

  async refill() {
    try {
      const res = await fetch("/api/flashcard/v1/refill", {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      const data = await parseJsonSafe<{ data?: NextCard[]; length?: number }>(res);

      const newCards = data?.data ?? [];
      this.queue = newCards;

      // Track unique cards introduced in this session
      for (const card of newCards) {
        this.sessionCardIds.add(card.flashcard.id);
      }
      return data?.length ?? 0;
    } catch (error) {
      logger.error({ error }, "Refill request crashed");
      return 0;
    }
  }

  async processAnswer(card: NextCard, rating: ReviewQuality) {
    try {
      // ✅ Client-side SRS calculation
      const currentInterval = card.reviewState?.interval_factor ?? 0;
      const { newInterval, nextReviewAt } = calculateNextIntervalByRating(currentInterval, rating);

      const nextReviewMs = nextReviewAt.getTime();
      const ONE_DAY_S = 86400;

      // ✅ REMOVE from existing queues
      const cardId = card.flashcard.id;
      this.removeFromQueues(cardId);

      // Create updated state
      const updatedReviewState = {
        ...(card.reviewState || {
          id: 0,
          student_id: 0,
          flashcard_id: cardId,
          repetition: 0,
          lapses: 0,
          interval_factor: 0,
          last_quality: rating,
          created_at: new Date(),
        }),
        interval_factor: newInterval,
        next_review_at: nextReviewAt,
        repetition: (card.reviewState?.repetition ?? 0) + 1,
        lapses: ["hard", "again"].includes(rating)
          ? (card.reviewState?.lapses ?? 0) + 1
          : (card.reviewState?.lapses ?? 0),
        last_quality: rating,
        last_reviewed_at: new Date(),
        updated_at: new Date(),
      };

      const updatedCard: NextCard = {
        ...card,
        reviewState: updatedReviewState as NextCard["reviewState"],
        dueAt: nextReviewMs,
        isRepeat: true,
      };

      // ✅ If interval >= 1 day: Persist immediately
      if (newInterval >= ONE_DAY_S) {
        const updatePayload = {
          learningQueue: [updatedCard],
        };

        await fetch("/api/flashcard/v1/session", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        }).catch((err) => logger.error({ err, cardId }, "Failed to persist card >= 1 day"));
        
        return;
      }

      // ✅ If interval < 1 day: Keep in learning queue
      this.learningQueue.push(updatedCard);
      logger.debug({ cardId, dueAt: nextReviewMs }, "Card added to learning queue (batch)");

    } catch (error) {
      logger.error({ error }, "processAnswer crashed");
    }
  }

  removeCard(cardId: number) {
    this.sessionCardIds.delete(cardId);
    this.removeFromQueues(cardId);
    if (this.length > 0) this.length--;
  }

  updateCard(updatedCard: Flashcard) {
    const updateInArray = (arr: NextCard[]) =>
      arr.map((c) => (c.flashcard.id === updatedCard.id ? { ...c, flashcard: updatedCard } : c));

    this.queue = updateInArray(this.queue);
    this.learningQueue = updateInArray(this.learningQueue);
  }

  private removeFromQueues(cardId: number) {
    this.learningQueue = this.learningQueue.filter((c) => c.flashcard.id !== cardId);
    this.queue = this.queue.filter((c) => c.flashcard.id !== cardId);
  }

  getSessionData() {
    if (this.learningQueue.length === 0) return null;
    return {
      learningQueue: this.learningQueue,
    };
  }

  async saveSession(): Promise<void> {
    const sessionData = this.getSessionData();
    if (!sessionData) return;

    try {
      await fetch("/api/flashcard/v1/session", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sessionData),
      });
      logger.info(`Session batch saved: ${this.learningQueue.length} items`);
      this.learningQueue = []; // Clear queue after successful save
    } catch (error) {
      logger.error({ error }, "Error saving session batch");
    }
  }
}

