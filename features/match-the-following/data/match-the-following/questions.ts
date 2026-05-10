import type { MatchQuestion } from "../../types/match-the-following.types";

export const matchTheFollowingQuestions: MatchQuestion[] = [
  {
    id: 1,
    title: "Fundamental Rights & Articles",
    items: [
      { id: "A", label: "A", text: "Right to Equality" },
      { id: "B", label: "B", text: "Right to Freedom of Religion" },
      { id: "C", label: "C", text: "Right against Exploitation" },
      { id: "D", label: "D", text: "Right to Constitutional Remedies" },
    ],
    options: [
      { id: "1", text: "Articles 25–28" },
      { id: "2", text: "Article 32" },
      { id: "3", text: "Articles 14–18" },
      { id: "4", text: "Articles 23–24" },
    ],
    correct: { A: "3", B: "1", C: "4", D: "2" },
  },
  {
    id: 2,
    title: "Five Year Plans & Focus Areas",
    items: [
      { id: "A", label: "A", text: "First Five Year Plan" },
      { id: "B", label: "B", text: "Second Five Year Plan" },
      { id: "C", label: "C", text: "Eighth Five Year Plan" },
      { id: "D", label: "D", text: "Eleventh Five Year Plan" },
    ],
    options: [
      { id: "1", text: "Rapid Industrialisation (Mahalanobis)" },
      { id: "2", text: "Human Development & Inclusive Growth" },
      { id: "3", text: "Agriculture & Rehabilitation" },
      { id: "4", text: "Human Resource Development" },
    ],
    correct: { A: "3", B: "1", C: "4", D: "2" },
  },
  {
    id: 3,
    title: "Geographical Features & States",
    items: [
      { id: "A", label: "A", text: "Chilika Lake" },
      { id: "B", label: "B", text: "Loktak Lake" },
      { id: "C", label: "C", text: "Wular Lake" },
      { id: "D", label: "D", text: "Sambhar Lake" },
    ],
    options: [
      { id: "1", text: "Rajasthan" },
      { id: "2", text: "Jammu & Kashmir" },
      { id: "3", text: "Odisha" },
      { id: "4", text: "Manipur" },
    ],
    correct: { A: "3", B: "4", C: "2", D: "1" },
  },
];
