import mongoose, { Document, Schema } from 'mongoose';

export interface IRoadmapDocument extends Document {
  domainId: string;
  domainName: string;
  branch: 'ECE' | 'CSE' | 'EEE' | 'ME' | 'CE' | 'CHE' | 'MME';
  introduction: string;
  marketDemand: string;
  prerequisites: string[];
  levels: Array<{
    level: 'Beginner' | 'Intermediate' | 'Advanced';
    description: string;
    topics: Array<{
      id: string;
      title: string;
      description: string;
      estimatedHours?: number;
      concepts: string[];
      resources: Array<{
        title: string;
        url: string;
        type: 'article' | 'video' | 'course' | 'doc';
        isFree: boolean;
      }>;
    }>;
    suggestedTools: string[];
    exercises: string[];
    miniProjects: string[];
  }>;
  toolsAndLanguages: string[];
  hardwareTools?: string[];
  majorProjects: Array<{
    title: string;
    description: string;
    techStack: string[];
  }>;
  recommendedBooks: string[];
  recommendedCourses: string[];
  recommendedCertifications: string[];
  interviewTopics: string[];
  govOpportunities: string[];
  privateOpportunities: string[];
  createdAt: Date;
  updatedAt: Date;
}

const RoadmapSchema = new Schema<IRoadmapDocument>(
  {
    domainId: { type: String, required: true, unique: true, index: true },
    domainName: { type: String, required: true, index: true },
    branch: {
      type: String,
      required: true,
      enum: ['ECE', 'CSE', 'EEE', 'ME', 'CE', 'CHE', 'MME'],
      index: true,
    },
    introduction: { type: String, required: true },
    marketDemand: { type: String, required: true },
    prerequisites: { type: [String], default: [] },
    levels: [
      {
        level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
        description: { type: String },
        topics: [
          {
            id: { type: String, required: true },
            title: { type: String, required: true },
            description: { type: String },
            estimatedHours: { type: Number },
            concepts: { type: [String], default: [] },
            resources: [
              {
                title: { type: String, required: true },
                url: { type: String, required: true },
                type: { type: String, enum: ['article', 'video', 'course', 'doc'], default: 'article' },
                isFree: { type: Boolean, default: true },
              },
            ],
          },
        ],
        suggestedTools: { type: [String], default: [] },
        exercises: { type: [String], default: [] },
        miniProjects: { type: [String], default: [] },
      },
    ],
    toolsAndLanguages: { type: [String], default: [] },
    hardwareTools: { type: [String], default: [] },
    majorProjects: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        techStack: { type: [String], default: [] },
      },
    ],
    recommendedBooks: { type: [String], default: [] },
    recommendedCourses: { type: [String], default: [] },
    recommendedCertifications: { type: [String], default: [] },
    interviewTopics: { type: [String], default: [] },
    govOpportunities: { type: [String], default: [] },
    privateOpportunities: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Roadmap = mongoose.model<IRoadmapDocument>('Roadmap', RoadmapSchema);

