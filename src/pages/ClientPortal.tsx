import React, { useEffect, useState } from "react";
import { collection, query, where, getDocs, onSnapshot, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { Project, ProjectItem } from "../constants";
import { LayoutDashboard, Camera, Calendar, CheckCircle2, Clock, PlayCircle, Eye } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Layout from "../components/Layout";
import { cn } from "../lib/utils";

export default function ClientPortal() {
  const { appUser } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (!appUser?.email) return;

    const fetchProject = async () => {
      // Find project where clientEmail matches
      const q = query(collection(db, "projects"), where("clientEmail", "==", appUser.email));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const projDoc = querySnapshot.docs[0];
        const projData = { id: projDoc.id, ...projDoc.data() } as Project;
        setProject(projData);

        // Subscribe to items
        const itemsQuery = query(collection(db, "projects", projDoc.id, "items"), orderBy("order", "asc"));
        const unsubscribe = onSnapshot(itemsQuery, (snapshot) => {
          const fetchedItems = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectItem));
          setItems(fetchedItems);
          setLoading(false);
        });
        return unsubscribe;
      } else {
        setLoading(false);
      }
    };

    let unsubscribe: any;
    fetchProject().then(unsub => unsubscribe = unsub);
    return () => unsubscribe?.();
  }, [appUser]);

  if (loading) return <Layout><div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" /></div></Layout>;

  if (!project) {
    return (
      <Layout>
        <div className="bg-white p-12 rounded-3xl text-center shadow-sm border border-gray-100">
          <LayoutDashboard size={64} className="mx-auto text-gray-200 mb-6" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">لا يوجد مشروع مرتبط بك حالياً</h2>
          <p className="text-gray-500">يرجى التواصل مع إدارة سكن TG لإضافة بيانات شقتك.</p>
        </div>
      </Layout>
    );
  }

  const completionPercent = Math.round((items.filter(i => i.status === "تم بنجاح").length / items.length) * 100) || 0;

  return (
    <Layout>
      {/* Header Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 rtl">
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center gap-8">
          <div className="relative w-32 h-32 flex-shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100" />
              <circle 
                cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                className="text-brand-burgundy transition-all duration-1000 ease-out"
                strokeDasharray={364}
                strokeDashoffset={364 - (364 * completionPercent) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold text-brand-navy">{completionPercent}%</span>
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-brand-navy mb-2">مرحباً، {project.clientName}</h2>
            <p className="text-gray-500 mb-4">نحن نسابق الزمن لتسليم شقتك بأعلى جودة. يمكنك متابعة تقدم البنود بالأسفل.</p>
            <div className="flex flex-wrap gap-3">
              <span className="bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-bold">عمارة {project.buildingNumber}</span>
              <span className="bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-bold">وحدة {project.unitNumber}</span>
              <span className="bg-brand-navy/10 text-brand-navy px-4 py-2 rounded-xl text-sm font-bold">باقة {project.packageType}</span>
            </div>
          </div>
        </div>

        <div className="bg-brand-navy text-white p-8 rounded-3xl shadow-lg border border-white/10 flex flex-col justify-center">
          <h4 className="text-white/60 text-sm font-bold uppercase tracking-widest mb-4">الحالة العامة</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">بنود مكتملة</span>
              <span className="font-bold">{items.filter(i => i.status === "تم بنجاح").length} / {items.length}</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div className="bg-brand-burgundy h-full" style={{ width: `${completionPercent}%` }} />
            </div>
            <p className="text-xs text-white/40 leading-relaxed">
              * التواريخ الموضحة هي تقديرية وقد تتغير حسب ظروف الموقع والموردين.
            </p>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden rtl arabic-text">
        <div className="p-6 border-b border-gray-50">
          <h3 className="text-xl font-bold">جدول تقدم العمل</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-4 font-bold text-gray-500 text-sm">البند</th>
                <th className="px-6 py-4 font-bold text-gray-500 text-sm">حالة التنفيذ</th>
                <th className="px-6 py-4 font-bold text-gray-500 text-sm">التاريخ المتوقع</th>
                <th className="px-6 py-4 font-bold text-gray-500 text-sm">التاريخ الفعلي</th>
                <th className="px-6 py-4 font-bold text-gray-500 text-sm text-center">المعاينة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/30 transition-colors">
                  <td className="px-6 py-6 font-bold text-brand-navy">{item.name}</td>
                  <td className="px-6 py-6">
                    <div className="flex items-center space-x-2 space-x-reverse">
                      {item.status === "تم بنجاح" ? (
                        <div className="flex items-center text-green-600 font-bold text-sm bg-green-50 px-3 py-1 rounded-full">
                          <CheckCircle2 size={16} className="ml-1.5" />
                          <span>مكتمل</span>
                        </div>
                      ) : item.status === "قيد التنفيذ" ? (
                        <div className="flex items-center text-blue-600 font-bold text-sm bg-blue-50 px-3 py-1 rounded-full animate-pulse">
                          <PlayCircle size={16} className="ml-1.5" />
                          <span>قيد التنفيذ</span>
                        </div>
                      ) : (
                        <div className="flex items-center text-gray-400 font-bold text-sm bg-gray-50 px-3 py-1 rounded-full">
                          <Clock size={16} className="ml-1.5" />
                          <span>لم يبدأ</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <span className="text-sm text-gray-500 font-medium">
                      {item.expectedEndDate ? new Date(item.expectedEndDate).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }) : '-'}
                    </span>
                  </td>
                  <td className="px-6 py-6">
                    <span className="text-sm text-brand-burgundy font-bold">
                      {item.actualEndDate ? new Date(item.actualEndDate).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }) : '-'}
                    </span>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex justify-center">
                      {item.photos?.length > 0 ? (
                        <button 
                          onClick={() => setSelectedPhoto(item.photos[0])}
                          className="flex items-center space-x-2 space-x-reverse text-brand-navy hover:text-brand-burgundy font-bold text-sm transition-colors group"
                        >
                          <Eye size={18} className="group-hover:scale-110 transition-transform" />
                          <span>عرض الصور ({item.photos.length})</span>
                        </button>
                      ) : (
                        <span className="text-xs text-gray-300 italic">لا توجد صور</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedPhoto && (
          <div className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4 backdrop-blur-md" onClick={() => setSelectedPhoto(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-4xl w-full max-h-screen relative"
            >
              <img src={selectedPhoto} alt="Preview" className="w-full h-full object-contain rounded-xl" />
              <button 
                onClick={(e) => { e.stopPropagation(); setSelectedPhoto(null); }}
                className="absolute -top-12 right-0 text-white flex items-center space-x-2 space-x-reverse bg-white/10 px-4 py-2 rounded-full hover:bg-white/20 transition-colors"
              >
                <span>إغلاق</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
