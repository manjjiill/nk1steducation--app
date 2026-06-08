import type { FeaturedWorkout } from "../types/workout";

export const featuredWorkouts: FeaturedWorkout[] = [
  {
    id: "workout_1",
    name: "Leg Building Power",
    duration: 25,
    difficulty: "Intermediate",
    categoryId: "cat_legs",
    image: require("../assets/images/workouts/1.jpg"),
    participants: [
      { id: "p1", avatar: "https://randomuser.me/api/portraits/women/44.jpg" },
      { id: "p2", avatar: "https://randomuser.me/api/portraits/men/32.jpg" },
      { id: "p3", avatar: "https://randomuser.me/api/portraits/women/68.jpg" },
    ],
    totalParticipants: 40,
  },
  {
    id: "workout_2",
    name: "Upper Body Strength",
    duration: 30,
    difficulty: "Advanced",
    categoryId: "cat_biceps",
    image: require("../assets/images/workouts/1.jpg"),
    participants: [
      { id: "p4", avatar: "https://randomuser.me/api/portraits/men/45.jpg" },
      { id: "p5", avatar: "https://randomuser.me/api/portraits/women/12.jpg" },
      { id: "p6", avatar: "https://randomuser.me/api/portraits/men/76.jpg" },
    ],
    totalParticipants: 52,
  },
  {
    id: "workout_3",
    name: "Full Body Burn",
    duration: 20,
    difficulty: "Beginner",
    categoryId: "cat_full_body",
    image: require("../assets/images/workouts/1.jpg"),
    participants: [
      { id: "p7", avatar: "https://randomuser.me/api/portraits/women/21.jpg" },
      { id: "p8", avatar: "https://randomuser.me/api/portraits/men/54.jpg" },
      { id: "p9", avatar: "https://randomuser.me/api/portraits/women/39.jpg" },
    ],
    totalParticipants: 33,
  },
  {
    id: "workout_4",
    name: "Core & Abs Blast",
    duration: 15,
    difficulty: "Intermediate",
    categoryId: "cat_core",
    image: require("../assets/images/workouts/1.jpg"),
    participants: [
      { id: "p10", avatar: "https://randomuser.me/api/portraits/men/11.jpg" },
      { id: "p11", avatar: "https://randomuser.me/api/portraits/women/55.jpg" },
      { id: "p12", avatar: "https://randomuser.me/api/portraits/men/67.jpg" },
    ],
    totalParticipants: 48,
  },
];
