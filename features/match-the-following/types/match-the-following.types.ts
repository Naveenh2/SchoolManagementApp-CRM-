export type MatchItem = {
  id: string;
  label: string;
  text: string;
};

export type MatchOption = {
  id: string;
  text: string;
};

export type MatchQuestion = {
  id: number;
  title: string;
  items: MatchItem[];
  options: MatchOption[];
  correct: Record<string, string>;
};
