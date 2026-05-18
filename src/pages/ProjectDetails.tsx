import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, onSnapshot, updateDoc, collection, query, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Project, ProjectItem, ProjectStatus } from "../constants";
import { ChevronLeft, Camera, Calendar, CheckCircle2, Clock, PlayCircle } from "lucide-react";
import { motion } from "motion/react";
import Layout from "../components/Layout";
import { cn } from "../lib/utils";

export default function ProjectDetails() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;

    const projUnsubscribe = onSnapshot(doc(db, "projects", id), (doc) => {
      if (doc.exists()) {
        setProject({ id: doc.id, ...doc.data() } as Project);
      } else {
        navigate("/admin/projects");
      }
    });

    const itemsQuery = query(collection(db, "projects", id, "items"), orderBy("order", "asc"));
    const itemsUnsubscribe = onSnapshot(itemsQuery, (snapshot) => {
      const fetchedItems = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProjectItem));
      setItems(fetchedItems);
      setLoading(false);
    });

    return () => {
      projUnsubscribe();
      itemsUnsubscribe();
    };
  }, [id, navigate]);

  const handleUpdateStatus = async (itemId: string, newStatus: ProjectStatus) => {
    if (!id) return;
    const itemRef = doc(db, "projects", id, "items", itemId);
    await updateDoc(itemRef, { status: newStatus });
  };

  const handleUpdateDate = async (itemId: string, field: "expectedEndDate" | "actualEndDate", value: string) => {
    if (!id) return;
    const itemRef = doc(db, "projects", id, "items", itemId);
    await updateDoc(itemRef, { [field]: value });
  };

  const handleAddPhoto = async (itemId: string) => {
    // In a real app, this would use Firebase Storage.
    // For this applet, we'll use a placeholder URL.
    const url = prompt("أدخل رابط الصورة (URL):");
    if (!url || !id) return;
    
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    const itemRef = doc(db, "projects", id, "items", itemId);
    await updateDoc(itemRef, { 
      photos: [...(item.photos || []), url] 
    });
  };

  if (loading) return <Layout><div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-brand-navy border-t-transparent rounded-full animate-spin" /></div></Layout>;
  if (!project) return null;

  return (
    <Layout>
      <div className="mb-6 flex items-center space-x-4 space-x-reverse">
        <button onClick={() => navigate("/admin/projects")} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <ChevronLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-bold">{project.clientName}</h2>
          <p className="text-gray-500">عمارة {project.buildingNumber} - وحدة {project.unitNumber}</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden rtl arabic-text">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-4 font-bold text-gray-700">البند</th>
                <th className="px-6 py-4 font-bold text-gray-700">الحالة</th>
                <th className="px-6 py-4 font-bold text-gray-700">التاريخ المتوقع</th>
                <th className="px-6 py-4 font-bold text-gray-700">التاريخ الفعلي</th>
                <th className="px-6 py-4 font-bold text-gray-700 text-center">صور</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{item.name}</td>
                  <td className="px-6 py-4">
                    <select 
                      value={item.status}
                      onChange={(e) => handleUpdateStatus(item.id, e.target.value as ProjectStatus)}
                      className={cn(
                        "text-sm font-semibold px-3 py-1.5 rounded-full border-none focus:ring-2 outline-none cursor-pointer",
                        item.status === "تم بنجاح" ? "bg-green-100 text-green-700" :
                        item.status === "قيد التنفيذ" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-600"
                      )}
                    >
                      <option value="لم يتم البدأ بعد">لم يتم البدأ بعد</option>
                      <option value="قيد التنفيذ">قيد التنفيذ</option>
                      <option value="تم بنجاح">تم بنجاح</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 space-x-reverse text-sm">
                      <Calendar size={14} className="text-gray-400" />
                      <input 
                        type="date" 
                        value={item.expectedEndDate || ""} 
                        onChange={(e) => handleUpdateDate(item.id, "expectedEndDate", e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 text-gray-600 w-32"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 space-x-reverse text-sm">
                      <Calendar size={14} className="text-gray-400" />
                      <input 
                        type="date" 
                        value={item.actualEndDate || ""} 
                        onChange={(e) => handleUpdateDate(item.id, "actualEndDate", e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 text-gray-600 w-32"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center items-center space-x-2 space-x-reverse">
                      <button 
                        onClick={() => handleAddPhoto(item.id)}
                        className="p-2 bg-brand-navy/5 text-brand-navy rounded-lg hover:bg-brand-navy/10 transition-colors"
                        title="إضافة صورة"
                      >
                        <Camera size={18} />
                      </button>
                      {item.photos?.length > 0 && (
                        <div className="flex -space-x-2 space-x-reverse">
                          {item.photos.slice(0, 3).map((p, i) => (
                            <img key={i} src={p} alt="" className="w-8 h-8 rounded-full border-2 border-white object-cover" />
                          ))}
                          {item.photos.length > 3 && (
                            <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-gray-500">
                              +{item.photos.length - 3}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
