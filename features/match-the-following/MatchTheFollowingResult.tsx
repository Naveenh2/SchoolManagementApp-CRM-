"use client";

import type { MatchQuestion } from "./types/match-the-following.types";
import { matchTheFollowingStyles as styles } from "./styles/match-the-following.styles";

type MatchTheFollowingResultProps = {
  questions: MatchQuestion[];
  allScores: number[];
  onRestart: () => void;
};

export function MatchTheFollowingResult({
  questions,
  allScores,
  onRestart,
}: MatchTheFollowingResultProps) {
  const totalScore = allScores.reduce((a, b) => a + b, 0);
  const maxScore = questions.length * 4;
  const pct = Math.round((totalScore / maxScore) * 100);

  return (
    <div style={styles.page}>
      <div style={styles.resultCard}>
        <div style={styles.stampCircle}>
          <span style={styles.stampPct}>{pct}%</span>
          <span style={styles.stampLabel}>Score</span>
        </div>
        <h2 style={styles.resultTitle}>Examination Complete</h2>
        <p style={styles.resultSub}>
          You scored <strong>{totalScore}</strong> out of <strong>{maxScore}</strong> marks
        </p>
        <div style={styles.breakdown}>
          {questions.map((q, i) => (
            <div key={q.id} style={styles.breakdownRow}>
              <span style={styles.breakdownQ}>Q{i + 1}: {q.title}</span>
              <span
                style={{
                  ...styles.breakdownScore,
                  color:
                    allScores[i] === 4 ? "#2d6a4f" : allScores[i] >= 2 ? "#b5651d" : "#8b0000",
                }}
              >
                {allScores[i]}/4
              </span>
            </div>
          ))}
        </div>
        <button style={styles.restartBtn} onClick={onRestart}>
          Attempt Again
        </button>
      </div>
    </div>
  );
}
