type Option = {
  id: string;
  text: string;
};

export type Question = {
  id: string;
  question: string;
  marks: number;
  hint?: string;
  options: Option[];
  correctOptionId: string;
};
