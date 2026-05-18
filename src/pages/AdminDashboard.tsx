import React, { useEffect, useState } from "react";
import { collection, query, orderBy, onSnapshot, doc, setDoc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Project, PROJECT_ITEMS_LIST } from "../constants";
import { Plus, Search, Building2, User } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";

export default function AdminDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
      setProjects(projs);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredProjects = projects.filter(p => 
    p.clientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.unitNumber.includes(searchTerm)
  );

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">لوحة التحكم</h2>
          <p className="text-gray-500">إدارة مشاريع العملاء ({projects.length})</p>
        </div>
        <button 
          onClick={() => setShowNewProjectModal(true)}
          className="bg-brand-burgundy hover:bg-brand-burgundy/90 text-white px-6 py-3 rounded-xl flex items-center justify-center space-x-2 space-x-reverse shadow-lg transition-transform active:scale-95"
        >
          <Plus size={20} />
          <span>مشروع جديد</span>
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="ابحث عن عميل أو رقم وحدة..."
          className="w-full bg-white border border-gray-200 rounded-xl py-4 pr-12 pl-4 focus:outline-none focus:ring-2 focus:ring-brand-navy shadow-sm transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-2xl h-48 animate-pulse shadow-sm" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredProjects.map((project) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => navigate(`/admin/project/${project.id}`)}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:border-brand-navy/30 hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-brand-navy/5 p-3 rounded-xl group-hover:bg-brand-navy group-hover:text-white transition-colors">
                    <Building2 size={24} />
                  </div>
                  <span className="text-xs font-bold text-brand-burgundy bg-brand-burgundy/10 px-3 py-1 rounded-full uppercase tracking-wider">
                    {project.packageType || 'افتراضي'}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 group-hover:text-brand-navy transition-colors">
                  {project.clientName}
                </h3>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center text-sm text-gray-500">
                    <Building2 size={16} className="ml-2" />
                    <span>عمارة {project.buildingNumber} - وحدة {project.unitNumber}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <User size={16} className="ml-2" />
                    <span>{project.clientEmail}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* New Project Modal (Simplified for placeholder) */}
      {showNewProjectModal && (
        <NewProjectModal 
          onClose={() => setShowNewProjectModal(false)} 
        />
      )}
    </Layout>
  );
}

function NewProjectModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    clientName: "",
    clientEmail: "",
    buildingNumber: "",
    unitNumber: "",
    area: "",
    packageType: "الفضية الجديدة"
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const projectRef = doc(collection(db, "projects"));
      const projectId = projectRef.id;
      
      await setDoc(projectRef, {
        ...formData,
        id: projectId,
        createdAt: Timestamp.now()
      });

      // Initialize the 13 items
      const batch: Promise<void>[] = [];
      PROJECT_ITEMS_LIST.forEach((name, index) => {
        const itemRef = doc(db, "projects", projectId, "items", `item_${index}`);
        batch.push(setDoc(itemRef, {
          name,
          status: "لم يتم البدأ بعد",
          expectedEndDate: "",
          actualEndDate: "",
          photos: [],
          order: index
        }));
      });
      
      await Promise.all(batch);

      // Also create a client user if needed (in a real app you might invite them)
      // For this applet, the client will auto-register on login if their email matches.
      
      navigate(`/admin/project/${projectId}`);
      onClose();
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء إنشاء المشروع");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 rtl">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl p-8 max-w-xl w-full shadow-2xl relative overflow-hidden"
      >
        <button onClick={onClose} className="absolute left-6 top-6 text-gray-400 hover:text-gray-600">
          <Plus className="rotate-45" size={24} />
        </button>
        <h3 className="text-2xl font-bold mb-6">إضافة مشروع جديد</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">اسم العميل</label>
              <input required value={formData.clientName} onChange={e => setFormData({...formData, clientName: e.target.value})} className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
              <input required type="email" value={formData.clientEmail} onChange={e => setFormData({...formData, clientEmail: e.target.value})} className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">رقم العمارة</label>
              <input required value={formData.buildingNumber} onChange={e => setFormData({...formData, buildingNumber: e.target.value})} className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">رقم الوحدة</label>
              <input required value={formData.unitNumber} onChange={e => setFormData({...formData, unitNumber: e.target.value})} className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">المساحة</label>
              <input value={formData.area} onChange={e => setFormData({...formData, area: e.target.value})} className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-brand-navy outline-none" placeholder="مثلاً 90م" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">الباقة</label>
              <select value={formData.packageType} onChange={e => setFormData({...formData, packageType: e.target.value})} className="w-full border rounded-xl p-3 focus:ring-2 focus:ring-brand-navy outline-none bg-white">
                <option>الفضية</option>
                <option>الفضية الجديدة</option>
                <option>باقة مخصصة</option>
              </select>
            </div>
          </div>
          <div className="pt-4">
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-brand-navy text-white font-bold py-4 rounded-xl hover:bg-brand-navy/90 transition-all disabled:opacity-50"
            >
              {loading ? "جاري الإنشاء..." : "بدء المشروع"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
