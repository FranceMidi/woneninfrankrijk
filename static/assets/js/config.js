// Supabase-instellingen voor accounts en bewaarde woorden.
// Leeg laten = de site werkt gewoon, woorden worden dan alleen op het toestel bewaard.
// Gegevens uit Supabase → Project Settings → API. De publishable key mag publiek staan:
// de tabel saved_words is beschermd met Row Level Security (zie supabase/schema.sql).
window.WIF_CONFIG = {
  supabaseUrl: "https://mcqemnntiyvhpjlrtldf.supabase.co",
  supabaseAnonKey: "sb_publishable_w78dLt3HNxH8J-50a4BpYw_7rvJ8ava",
};
