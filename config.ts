// --- CẤU HÌNH SUPABASE ---

export const SUPABASE_URL = "https://bwfgelageqdgihnurwee.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ3ZmdlbGFnZXFkZ2lobnVyd2VlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5OTQ0NDIsImV4cCI6MjA4MDU3MDQ0Mn0.BarNQcUOhOg5pzvLrHwEzZUlSpCQwtsA0cgP77RU9GQ";

// Kiểm tra xem người dùng đã nhập key chưa
export const isSupabaseConfigured = () => {
  // Logic cũ bị sai vì so sánh giá trị thật với giá trị thật -> luôn trả về false
  // Logic mới: Chỉ cần kiểm tra URL có chứa 'supabase.co' và Key có độ dài hợp lý
  return SUPABASE_URL.includes("supabase.co") && SUPABASE_ANON_KEY.length > 20;
};
