-- Only creates the visitor table; existing tables and data are untouched.
CREATE TABLE IF NOT EXISTS "SiteVisitor" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
