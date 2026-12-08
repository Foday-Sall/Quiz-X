CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"subject" varchar(50) NOT NULL,
	"topic_id" varchar(100),
	"title" text NOT NULL,
	"mode" varchar(20) NOT NULL,
	"score" integer NOT NULL,
	"total_questions" integer NOT NULL,
	"completed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paper_questions" (
	"id" integer PRIMARY KEY NOT NULL,
	"paper_id" integer NOT NULL,
	"position" integer NOT NULL,
	"number" integer,
	"section" varchar(50) DEFAULT '' NOT NULL,
	"instruction" text DEFAULT '' NOT NULL,
	"question" text NOT NULL,
	"options" jsonb NOT NULL,
	"answer" integer NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"passage" jsonb,
	"image" text
);
--> statement-breakpoint
CREATE TABLE "papers" (
	"id" integer PRIMARY KEY NOT NULL,
	"subject" varchar(50) NOT NULL,
	"year" integer NOT NULL,
	"title" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_progress" (
	"user_id" text PRIMARY KEY NOT NULL,
	"hearts" integer DEFAULT 5 NOT NULL,
	"hearts_refill_from" bigint,
	"xp" integer DEFAULT 0 NOT NULL,
	"streak" integer DEFAULT 0 NOT NULL,
	"last_played" varchar(10),
	"exam_system" varchar(20),
	"completed" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "paper_questions" ADD CONSTRAINT "paper_questions_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_user_completed_idx" ON "attempts" USING btree ("user_id","completed_at");--> statement-breakpoint
CREATE INDEX "paper_questions_paper_idx" ON "paper_questions" USING btree ("paper_id","position");--> statement-breakpoint
CREATE INDEX "papers_subject_year_idx" ON "papers" USING btree ("subject","year");