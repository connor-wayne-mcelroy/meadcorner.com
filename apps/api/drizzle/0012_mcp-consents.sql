CREATE TABLE "mcp_consents" (
	"user_id" text NOT NULL,
	"consent_hash" text NOT NULL,
	"first_issued_at" timestamp with time zone NOT NULL,
	CONSTRAINT "mcp_consents_user_id_consent_hash_pk" PRIMARY KEY("user_id","consent_hash"),
	CONSTRAINT "mcp_consents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action
);
