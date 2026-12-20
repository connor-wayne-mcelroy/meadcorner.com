-- squawk-ignore-file prefer-bigint-over-int
-- MCP usage log (docs/plans/mcp-server.md, "Usage log"). Additive only: one
-- brand-new table, plus one defaulted column on fermentation_readings.
--
-- The FK is inlined in CREATE TABLE so squawk's `adding-foreign-key-constraint`
-- / `constraint-missing-not-valid` rules don't fire — those target ALTER TABLE
-- ADD CONSTRAINT on populated tables. batch_id and duration_ms are `integer` to
-- match existing ids, so prefer-bigint-over-int is silenced for the file.
CREATE TABLE "mcp_tool_calls" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "mcp_tool_calls_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"called_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" text NOT NULL,
	"oauth_client_id" text NOT NULL,
	"tool" text NOT NULL,
	"batch_id" integer,
	"outcome" text NOT NULL,
	"error" text,
	"duration_ms" integer NOT NULL,
	CONSTRAINT "mcp_tool_calls_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "mcp_tool_calls_outcome_check" CHECK ("mcp_tool_calls"."outcome" IN ('ok', 'error')),
	CONSTRAINT "mcp_tool_calls_oauth_client_id_length_check" CHECK (length("mcp_tool_calls"."oauth_client_id") <= 500),
	CONSTRAINT "mcp_tool_calls_tool_length_check" CHECK (length("mcp_tool_calls"."tool") <= 100),
	CONSTRAINT "mcp_tool_calls_error_length_check" CHECK (length("mcp_tool_calls"."error") <= 1000)
);
--> statement-breakpoint
-- The index is on a brand-new empty table — CONCURRENTLY would require running
-- outside a transaction (which drizzle migrate doesn't do) and isn't needed
-- when there are no rows to index.
-- squawk-ignore require-concurrent-index-creation
CREATE INDEX "ix_mcp_tool_calls_user_called" ON "mcp_tool_calls" USING btree ("user_id","called_at");
--> statement-breakpoint
-- Which final reading completed its batch, so deleting it reopens only that completion
-- (docs/plans/mcp-server.md, decision log). A constant default: no table rewrite.
ALTER TABLE "fermentation_readings" ADD COLUMN "completed_batch" boolean DEFAULT false NOT NULL;