export interface IUser {
  _id: string;
  username: string;
  email: string;
  password?: string;
  createdAt: Date;
}

export interface ILink {
  _id: string;
  userId: string;
  url: string;
  title: string;
  description: string;
  category: string; // youtube, github, article, documentation, pdf, twitter, linkedin, website
  tags: string[];
  content: string; // extracted text content
  summary?: string;
  detailedSummary?: string;
  keyTakeaways?: string[];
  isPublic?: boolean;
  createdAt: Date;
}

export interface IEmbedding {
  _id: string;
  linkId: string;
  userId: string;
  chunk: string;
  embedding: number[];
}

export interface IChat {
  _id: string;
  userId: string;
  question: string;
  answer: string;
  citations: Array<{ title: string; url: string }>;
  createdAt: Date;
}
