export interface RankingInput {
  id: string;
  createdAt: string;
  reactionsCount: number;
  commentsCount: number;
  authorFollowersCount: number;
  hashtags: string[];
  userInterests: string[];
  isFollowingAuthor: boolean;
  isSpamFlagged: boolean;
  bodyLength: number;
  personalizedEnabled: boolean;
}

export interface RankingOutput {
  score: number;
  reason: string;
}

/**
 * Transparent ranking algorithm:
 * - Never ranks by payment or raw follower count alone.
 * - Balances conversation depth (comments weighted higher than passive reactions),
 *   recency decay, matched user interests, originality (substance length),
 *   and penalizes spam/abuse signals.
 */
export function computeTransparentPostRank(input: RankingInput, nowMs = Date.now()): RankingOutput {
  const ageHours = Math.max(0.25, (nowMs - new Date(input.createdAt).getTime()) / 3_600_000);
  const recencyMultiplier = 1 / Math.pow(ageHours + 2, 0.85);

  const meaningfulEngagement = input.commentsCount * 3.2 + Math.min(input.reactionsCount, 200) * 1.1;
  const substanceBonus = Math.min(2.5, input.bodyLength / 140);
  const spamPenalty = input.isSpamFlagged ? 0.15 : 1;

  let interestBonus = 0;
  let matchedTag = '';
  if (input.personalizedEnabled && input.userInterests.length > 0) {
    const normalizedInterests = new Set(input.userInterests.map((i) => i.toLowerCase()));
    for (const tag of input.hashtags) {
      if (normalizedInterests.has(tag.toLowerCase())) {
        interestBonus += 4.5;
        if (!matchedTag) matchedTag = tag;
      }
    }
  }

  const networkBoost = input.personalizedEnabled && input.isFollowingAuthor ? 3.0 : 0;

  const rawScore = (meaningfulEngagement + substanceBonus + interestBonus + networkBoost + 1.5) * recencyMultiplier * spamPenalty;
  const score = Math.round(rawScore * 100) / 100;

  let reason = 'Recent community conversation';
  if (!input.personalizedEnabled) {
    reason = 'Chronological & engagement-balanced (personalization off)';
  } else if (matchedTag) {
    reason = `Matches your interest in #${matchedTag}`;
  } else if (input.isFollowingAuthor) {
    reason = 'From someone you follow';
  } else if (input.commentsCount >= 2) {
    reason = `Active discussion (${input.commentsCount} replies)`;
  } else if (ageHours < 6) {
    reason = 'Freshly shared on PURLA';
  }

  return { score, reason };
}
