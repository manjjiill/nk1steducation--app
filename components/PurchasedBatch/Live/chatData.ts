export type ChatSender = {
  _id: string;
  name: string;
  photo: string | null;
  role?: string;
};

export type ChatMessage = {
  _id: string;
  text: string;
  sender: ChatSender;
  timestamp: string;
};

export const currentUser: ChatSender = {
  _id: "u1",
  name: "You",
  photo: null,
  role: "student",
};

export const initialMessages: ChatMessage[] = [
  {
    _id: "1",
    text: "Hey everyone! Welcome to the live class.",
    sender: { _id: "host1", name: "Host", photo: null },
    timestamp: "12:00 PM",
  },
  {
    _id: "2",
    text: "Glad to be here! What are we learning today?",
    sender: { _id: "u2", name: "Alex", photo: null },
    timestamp: "12:01 PM",
  },
  {
    _id: "3",
    text: "We will cover live video integration.",
    sender: { _id: "host1", name: "Host", photo: null },
    timestamp: "12:02 PM",
  },
  {
    _id: "4",
    text: "Nice! I'm excited for this session",
    sender: currentUser,
    timestamp: "12:03 PM",
  },
];
