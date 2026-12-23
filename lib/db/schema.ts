import {
  pgTable,
  serial,
  text,
  jsonb,
  boolean,
  integer,
  real,
  timestamp,
} from "drizzle-orm/pg-core";

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  tags: text("tags").array().notNull().default([]),
  images: jsonb("images").$type<{ url: string; alt: string }[]>().notNull().default([]),
  externalUrl: text("external_url"),
  featured: boolean("featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type ProjectRow = typeof projects.$inferSelect;
export type NewProjectRow = typeof projects.$inferInsert;

export type SectionKey = "about" | "projects" | "contact";
export type SectionConfig = { key: SectionKey; visible: boolean };

export type FloatingRenderSection = "hero" | "about" | "projects" | "contact";
export type FloatingRenderLayer = "behind" | "front";
export type FloatingRenderConfig = {
  id: string;
  section: FloatingRenderSection;
  imageUrl: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  rotate: number;
  opacity: number;
  layer: FloatingRenderLayer;
  float: boolean;
  mobileVisible: boolean;
  mobileXPct: number;
  mobileYPct: number;
  mobileWidthPct: number;
  mobileRotate: number;
  mobileOpacity: number;
};

export type GlowConfig = {
  id: string;
  section: FloatingRenderSection;
  xPct: number;
  yPct: number;
  sizePct: number;
  blur: number;
  color: string;
  opacity: number;
};

export type MobileContentOffsets = {
  hero: number;
  about: number;
  projects: number;
  contact: number;
};

export const DEFAULT_MOBILE_CONTENT_OFFSETS: MobileContentOffsets = {
  hero: 0,
  about: 0,
  projects: 0,
  contact: -48,
};

export type SiteCopy = {
  navProjects: string;
  navAbout: string;
  navContact: string;
  heroKicker: string;
  heroHeadline: string;
  heroSubtext: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  aboutLabel: string;
  aboutHeadline: string;
  aboutBio: string;
  projectsLabel: string;
  contactLabel: string;
  contactHeadline: string;
  footerName: string;
};

export const DEFAULT_SITE_COPY: SiteCopy = {
  navProjects: "Projects",
  navAbout: "About",
  navContact: "Contact",
  heroKicker: "Bautista",
  heroHeadline: "Product designer & visual identity.",
  heroSubtext:
    "I help brands and teams build clear products and experiences, with a focus on form and detail.",
  heroPrimaryCta: "View projects",
  heroSecondaryCta: "Contact",
  aboutLabel: "About me",
  aboutHeadline:
    "I work at the intersection of product design and brand identity, always chasing simple solutions to complex problems.",
  aboutBio:
    "It started as a kid — rearranging furniture by inches until a room finally felt right, noticing when a chair's proportions were just slightly off. That obsession with form and proportion never really left, it just found better tools. I still chase that same feeling in every product and brand I design today.",
  projectsLabel: "Projects",
  contactLabel: "Contact",
  contactHeadline: "Got a project in mind? Let's pull up a chair.",
  footerName: "Bautista",
};

export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  accentColor: text("accent_color").notNull().default("#ff6044"),
  backgroundColor: text("background_color").notNull().default("#ffffff"),
  darkColor: text("dark_color").notNull().default("#121212"),
  cursorGlowColor: text("cursor_glow_color").notNull().default("#ff6044"),
  cursorGlowSize: integer("cursor_glow_size").notNull().default(380),
  fontFamily: text("font_family").notNull().default("Zalando Sans"),
  sectionOrder: jsonb("section_order")
    .$type<SectionConfig[]>()
    .notNull()
    .default([
      { key: "about", visible: true },
      { key: "projects", visible: true },
      { key: "contact", visible: true },
    ]),
  projectColumns: integer("project_columns").notNull().default(3),
  floatingRenders: jsonb("floating_renders")
    .$type<FloatingRenderConfig[]>()
    .notNull()
    .default([]),
  glows: jsonb("glows").$type<GlowConfig[]>().notNull().default([]),
  mobileContentOffsets: jsonb("mobile_content_offsets")
    .$type<MobileContentOffsets>()
    .notNull()
    .default(DEFAULT_MOBILE_CONTENT_OFFSETS),
  siteCopy: jsonb("site_copy")
    .$type<SiteCopy>()
    .notNull()
    .default({} as SiteCopy),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type SiteSettingsRow = typeof siteSettings.$inferSelect;

// Studios Bauti can contact to offer his services (admin only).
// The table is created on first use by lib/actions/studios.ts.
export const studios = pgTable("studios", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  location: text("location").notNull().default(""),
  language: text("language").notNull().default("en"),
  priority: integer("priority").notNull().default(2),
  services: text("services").notNull().default(""),
  whatTheyDo: text("what_they_do").notNull().default(""),
  offerNote: text("offer_note").notNull().default(""),
  contact: text("contact").notNull().default(""),
  status: text("status").notNull().default("pending"),
  notes: text("notes").notNull().default(""),
  lastContactAt: timestamp("last_contact_at"),
  // CRM: interest detected from their replies (high | medium | low | none)
  interest: text("interest").notNull().default(""),
  interestSummary: text("interest_summary").notNull().default(""),
  interestCheckedAt: timestamp("interest_checked_at"),
  // Meeting date/time the studio proposed in its last reply (ISO), if any.
  proposedMeeting: text("proposed_meeting").notNull().default(""),
  // Follow-up tab: when to recontact a studio that hasn't answered.
  nextFollowUp: timestamp("next_follow_up"),
  // "studio" (design studios) or "brand" (Clientes potenciales tab).
  segment: text("segment").notNull().default("studio"),
  category: text("category").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type StudioRow = typeof studios.$inferSelect;

// Emails exchanged with each studio, synced from Gmail (or logged by hand
// for contact forms). direction: "out" = sent by Bauti, "in" = from the studio.
export const studioMessages = pgTable("studio_messages", {
  id: text("id").primaryKey(),
  studioId: integer("studio_id").notNull(),
  direction: text("direction").notNull(),
  sentAt: timestamp("sent_at").notNull(),
  subject: text("subject").notNull().default(""),
  snippet: text("snippet").notNull().default(""),
  threadId: text("thread_id").notNull().default(""),
  counterpart: text("counterpart").notNull().default(""),
});

export type StudioMessageRow = typeof studioMessages.$inferSelect;

// Meetings scheduled with studios (CRM calendar).
export const meetings = pgTable("meetings", {
  id: serial("id").primaryKey(),
  studioId: integer("studio_id"),
  title: text("title").notNull(),
  startsAt: timestamp("starts_at").notNull(),
  durationMin: integer("duration_min").notNull().default(30),
  link: text("link").notNull().default(""),
  notes: text("notes").notNull().default(""),
  googleEventId: text("google_event_id").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type MeetingRow = typeof meetings.$inferSelect;

// Click tracking: short links put in the mails sent from the CRM.
export const trackedLinks = pgTable("tracked_links", {
  code: text("code").primaryKey(),
  studioId: integer("studio_id").notNull(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const linkClicks = pgTable("link_clicks", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  studioId: integer("studio_id").notNull(),
  url: text("url").notNull(),
  clickedAt: timestamp("clicked_at").notNull().defaultNow(),
  userAgent: text("user_agent").notNull().default(""),
  suspect: boolean("suspect").notNull().default(false), // link scanners / bots
});

export type LinkClickRow = typeof linkClicks.$inferSelect;

// Current clients (Dani and the next ones) and their jobs.
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  studioId: integer("studio_id"),
  contact: text("contact").notNull().default(""),
  hourlyRate: integer("hourly_rate").notNull().default(25),
  notes: text("notes").notNull().default(""),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ClientRow = typeof clients.$inferSelect;

// status: in_progress | delivered | invoiced | paid
export const clientJobs = pgTable("client_jobs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("in_progress"),
  hours: real("hours").notNull().default(0),
  rate: integer("rate").notNull().default(25),
  dueDate: timestamp("due_date"),
  deliveredAt: timestamp("delivered_at"),
  invoicedAt: timestamp("invoiced_at"),
  paidAt: timestamp("paid_at"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ClientJobRow = typeof clientJobs.$inferSelect;

// Small admin key/value store (Gmail connection, CRM goals).
export const adminKv = pgTable("admin_kv", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
