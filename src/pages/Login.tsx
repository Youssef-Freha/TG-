import React, { useState } from "react";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { LogIn } from "lucide-react";

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (!userDoc.exists()) {
        const adminEmail = "yousseffreha232@gmail.com";
        const isRequestedAdmin = user.email === adminEmail;
        const isFirstUser = (await getDoc(doc(db, "system", "setup"))).exists() === false;
        
        if (isRequestedAdmin || isFirstUser) {
          await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: user.email,
            name: user.displayName || (isRequestedAdmin ? "المدير العام" : "Admin"),
            role: "admin",
            createdAt: new Date().toISOString()
          });
          if (isFirstUser) {
            await setDoc(doc(db, "system", "setup"), { initialized: true });
          }
        } else {
          // If not admin, they must be added by admin first or they are a client
          // In a real app, clients would be pre-added by admin.
          // For now, let's check if there's a project with this email.
          // (Simplified logic for the applet)
          setError("هذا الحساب غير مسجل. يرجى التواصل مع إدارة سكن TG.");
          await auth.signOut();
          setLoading(false);
          return;
        }
      }

      navigate("/");
    } catch (err: any) {
      console.error(err);
      setError("فشل تسجيل الدخول. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-navy flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center arabic-text"
      >
        <div className="mb-8">
          <div className="w-20 h-20 bg-brand-navy rounded-2xl mx-auto flex items-center justify-center shadow-lg transform -rotate-6">
            <span className="text-4xl font-bold text-white uppercase italic">TG</span>
          </div>
          <h1 className="text-3xl font-bold mt-6 text-brand-navy">سكن TG</h1>
          <p className="text-gray-500 mt-2">بوابة إدارة مشاريع التشطيبات والديكور</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full bg-brand-navy hover:bg-brand-navy/90 text-white font-bold py-4 px-6 rounded-xl transition-all flex items-center justify-center space-x-3 space-x-reverse disabled:opacity-50 disabled:cursor-not-allowed group"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <LogIn className="group-hover:translate-x-1 transition-transform" size={20} />
              <span>تسجيل الدخول بواسطة جوجل</span>
            </>
          )}
        </button>

        <p className="mt-8 text-xs text-gray-400">
          جميع الحقوق محفوظة لشركة سكن TG &copy; {new Date().getFullYear()}
        </p>
      </motion.div>
    </div>
  );
}
