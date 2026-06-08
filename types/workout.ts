import { ImageSourcePropType } from "react-native";

export type WorkoutDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type WorkoutCategory = {
  id: string;
  name: string;
};

export type Participant = {
  id: string;
  avatar: string;
};

export type FeaturedWorkout = {
  id: string;
  name: string;
  duration: number;
  image: ImageSourcePropType;
  difficulty: WorkoutDifficulty;
  categoryId: string;
  participants: Participant[];
  totalParticipants: number;
};
