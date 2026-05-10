import { Prisma } from "@prisma/client";

export type QuestionWithOptions = Prisma.QuestionGetPayload<{
  include: { options: true };
}> & {
  isFromWrongPool: boolean;
};
