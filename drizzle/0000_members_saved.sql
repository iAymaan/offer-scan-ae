CREATE TABLE IF NOT EXISTS member_saved (
  owner_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  item_json TEXT NOT NULL,
  added_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, item_key)
);
