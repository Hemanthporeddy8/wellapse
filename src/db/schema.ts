import {
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const profile = pgTable("profile", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().default("Friend"),
  weightKg: real("weight_kg").notNull().default(70),
  heightCm: real("height_cm").notNull().default(170),
  age: integer("age").notNull().default(28),
  sex: text("sex").notNull().default("male"),
  dailyCalorieGoal: integer("daily_calorie_goal").notNull().default(2000),
  stepGoal: integer("step_goal").notNull().default(8000),
});

export const bodyPhotos = pgTable(
  "body_photos",
  {
    id: serial("id").primaryKey(),
    date: text("date").notNull(),
    image: text("image").notNull(),
    weightKg: real("weight_kg"),
    note: text("note"),
    report: jsonb("report"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("body_photos_date_idx").on(t.date)],
);

export const foodLogs = pgTable("food_logs", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  meal: text("meal").notNull().default("snack"),
  name: text("name").notNull(),
  emoji: text("emoji"),
  calories: integer("calories").notNull(),
  protein: real("protein").notNull().default(0),
  carbs: real("carbs").notNull().default(0),
  fat: real("fat").notNull().default(0),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  type: text("type").notNull(), // walk | cardio | strength
  name: text("name").notNull(),
  durationSec: integer("duration_sec").notNull().default(0),
  steps: integer("steps").notNull().default(0),
  distanceM: real("distance_m").notNull().default(0),
  calories: integer("calories").notNull().default(0),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const meditationSessions = pgTable("meditation_sessions", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  durationSec: integer("duration_sec").notNull().default(0),
  poses: integer("poses").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
