import React from "react";
import { LogOut, Home, Users, Settings } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { auth } from "../lib/firebase";
import { useNavigate } from "react-router-dom";
import { cn } from "../lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { appUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row rtl arabic-text">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-brand-navy text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-bold text-center tracking-tighter">سكن TG</h1>
          <p className="text-xs text-white/60 text-center mt-1">بوابة العملاء</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {appUser?.role === "admin" && (
            <>
              <button
                onClick={() => navigate("/")}
                className="w-full flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-white/10 transition-colors"
              >
                <Home size={20} />
                <span>الرئيسية</span>
              </button>
              <button
                onClick={() => navigate("/admin/projects")}
                className="w-full flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-white/10 transition-colors"
              >
                <Users size={20} />
                <span>المشاريع</span>
              </button>
            </>
          )}
          {appUser?.role === "client" && (
            <button
              onClick={() => navigate("/")}
              className="w-full flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-white/10 transition-colors"
            >
              <Home size={20} />
              <span>مشروعي</span>
            </button>
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center space-x-3 space-x-reverse mb-4">
            <div className="w-8 h-8 rounded-full bg-brand-burgundy flex items-center justify-center text-sm font-bold">
              {appUser?.name?.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{appUser?.name}</p>
              <p className="text-xs text-white/50 truncate">{appUser?.role === 'admin' ? 'مدير' : 'عميل'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 space-x-reverse p-3 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-colors"
          >
            <LogOut size={20} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
