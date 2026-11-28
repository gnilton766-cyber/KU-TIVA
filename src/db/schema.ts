import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface MediaPage {
  heading: string;
  body: string;
  metrics?: string[];
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  role: text('role').notNull().default('visitor'), // 'visitor' | 'developer' | 'admin'
  avatarUrl: text('avatar_url'),
  bio: text('bio'),
  specialization: text('specialization'),
  departmentSlug: text('department_slug'),
  skills: jsonb('skills').$type<string[]>().notNull().default([]),
  education: text('education'),
  experience: text('experience'),
  location: text('location'),
  phone: text('phone'),
  website: text('website'),
  linkedin: text('linkedin'),
  github: text('github'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const departments = pgTable('departments', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  description: text('description').notNull(),
  iconName: text('icon_name').notNull().default('Layers'),
  accentColor: text('accent_color').notNull().default('#A3F45B'),
  coverTheme: text('cover_theme').notNull().default('forest'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  departmentId: integer('department_id')
    .references(() => departments.id)
    .notNull(),
  authorId: integer('author_id')
    .references(() => users.id)
    .notNull(),
  collaborators: jsonb('collaborators').$type<string[]>().notNull().default([]),
  objectives: text('objectives').notNull(),
  methodology: text('methodology').notNull(),
  tools: jsonb('tools').$type<string[]>().notNull().default([]),
  results: text('results').notNull(),
  status: text('status').notNull().default('Em Curso'),
  coverTheme: text('cover_theme').notNull().default('tech'),
  coverImage: text('cover_image'),
  viewsCount: integer('views_count').notNull().default(0),
  featured: boolean('featured').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectMedia = pgTable('project_media', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  mediaType: text('media_type').notNull().default('document_pages'), // 'document_pages' | 'visual_plate' | 'diagram'
  contentPages: jsonb('content_pages').$type<MediaPage[]>().notNull().default([]),
  imageData: text('image_data'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const projectLikes = pgTable(
  'project_likes',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('project_likes_project_user_idx').on(table.projectId, table.userId),
  ]
);

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  parentId: integer('parent_id'),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const developerApplications = pgTable('developer_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  location: text('location').notNull(),
  specialization: text('specialization').notNull(),
  education: text('education').notNull(),
  skills: jsonb('skills').$type<string[]>().notNull().default([]),
  experience: text('experience').notNull(),
  portfolioUrl: text('portfolio_url'),
  motivation: text('motivation').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'interview' | 'practical_test' | 'approved' | 'rejected'
  adminNotes: text('admin_notes'),
  interviewDate: text('interview_date'),
  practicalTestTask: text('practical_test_task'),
  reviewedBy: integer('reviewed_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const consultationRequests = pgTable('consultation_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  clientName: text('client_name').notNull(),
  organization: text('organization'),
  contact: text('contact').notNull(),
  departmentSlug: text('department_slug').notNull(),
  description: text('description').notNull(),
  budget: text('budget'),
  deadline: text('deadline').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'in_review' | 'proposal_sent' | 'completed'
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  target: text('target').notNull(),
  category: text('category').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  likes: many(projectLikes),
  comments: many(comments),
}));

export const departmentsRelations = relations(departments, ({ many }) => ({
  projects: many(projects),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  department: one(departments, {
    fields: [projects.departmentId],
    references: [departments.id],
  }),
  author: one(users, {
    fields: [projects.authorId],
    references: [users.id],
  }),
  media: many(projectMedia),
  likes: many(projectLikes),
  comments: many(comments),
}));

export const projectMediaRelations = relations(projectMedia, ({ one }) => ({
  project: one(projects, {
    fields: [projectMedia.projectId],
    references: [projects.id],
  }),
}));

export const projectLikesRelations = relations(projectLikes, ({ one }) => ({
  project: one(projects, {
    fields: [projectLikes.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectLikes.userId],
    references: [users.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  project: one(projects, {
    fields: [comments.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));
