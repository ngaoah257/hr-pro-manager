
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Employee, Certificate } from '../types';
import { DEPARTMENTS, POSITIONS, QUALIFICATIONS } from '../constants';

interface EmployeeFormProps {
  employee: Employee | null;
  allEmployees: Employee[];
  onClose: () => void;
  onSubmit: (data: Employee) => void;
}

const ImageEditor: React.FC<{
  src: string;
  onSave: (editedSrc: string) => void;
  onCancel: () => void;
}> = ({ src, onSave, onCancel }) => {
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = src;
    img.onload = () => setImageObj(img);
  }, [src]);

  const drawImage = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageObj) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Tính toán kích thước canvas dựa trên góc xoay
    const isVertical = rotation % 180 !== 0;
    canvas.width = isVertical ? imageObj.height : imageObj.width;
    canvas.height = isVertical ? imageObj.width : imageObj.height;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(imageObj, -imageObj.width / 2, -imageObj.height / 2);
    ctx.restore();
  };

  useEffect(() => {
    drawImage();
  }, [imageObj, rotation, brightness, contrast]);

  const handleSave = () => {
    if (canvasRef.current) {
      onSave(canvasRef.current.toDataURL('image/jpeg', 0.9));
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
          <h4 className="font-bold text-slate-800">Chỉnh sửa hình ảnh</h4>
          <button onClick={onCancel} className="p-2 hover:bg-slate-200 rounded-full">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="flex-1 bg-slate-200 overflow-hidden flex items-center justify-center p-8">
          <canvas ref={canvasRef} className="max-w-full max-h-full shadow-lg rounded-lg bg-white object-contain" />
        </div>

        <div className="p-6 space-y-6 bg-white border-t">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                <span>Độ sáng</span>
                <span>{brightness}%</span>
              </div>
              <input type="range" min="50" max="200" value={brightness} onChange={(e) => setBrightness(parseInt(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                <span>Độ tương phản</span>
                <span>{contrast}%</span>
              </div>
              <input type="range" min="50" max="200" value={contrast} onChange={(e) => setContrast(parseInt(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <button onClick={() => setRotation(r => (r - 90) % 360)} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition-colors" title="Xoay trái">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              </button>
              <button onClick={() => setRotation(r => (r + 90) % 360)} className="p-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition-colors" title="Xoay phải">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
              </button>
            </div>
            <div className="flex gap-3">
              <button onClick={onCancel} className="px-6 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-slate-100">Hủy</button>
              <button onClick={handleSave} className="px-8 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all">Áp dụng</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmployeeForm: React.FC<EmployeeFormProps> = ({ employee, allEmployees, onClose, onSubmit }) => {
  const [formData, setFormData] = useState<Employee>(employee || {
    id: crypto.randomUUID(),
    fullName: '',
    employeeId: '',
    gender: 'Nam',
    dob: '',
    cccd: '',
    phone: '',
    position: POSITIONS[0],
    jobTitle: '',
    qualification: QUALIFICATIONS[4],
    department: DEPARTMENTS[0],
    photo: '',
    certificates: []
  });

  const [editingImage, setEditingImage] = useState<{ src: string, field: 'photo' | 'cert', certId?: string } | null>(null);

  // Fix: Explicitly type duplicateCccdEmp as Employee | null to resolve property access issues.
  const duplicateCccdEmp = useMemo<Employee | null>(() => {
    const val = String(formData.cccd || '').trim().toLowerCase();
    if (!val || val === 'trống' || val === 'n/a') return null;
    // Chỉ kiểm tra trùng với các nhân viên khác (không phải chính mình khi đang sửa)
    return allEmployees.find(e => e.id !== formData.id && String(e.cccd || '').trim().toLowerCase() === val) || null;
  }, [formData.cccd, allEmployees, formData.id]);

  // Fix: Explicitly type duplicateCertsMap for proper inference.
  const duplicateCertsMap = useMemo<Record<string, Employee | null>>(() => {
    const map: Record<string, Employee | null> = {};
    formData.certificates.forEach(c => {
      const code = String(c.certificateCode || '').trim().toLowerCase();
      if (!code || code === 'trống' || code === 'n/a') {
        map[c.id] = null;
        return;
      }
      const found = allEmployees.find(e => e.id !== formData.id && e.certificates.some(ec => String(ec.certificateCode || '').trim().toLowerCase() === code));
      map[c.id] = found || null;
    });
    return map;
  }, [formData.certificates, allEmployees, formData.id]);

  // Fix: Move dupCertEntries to component scope using useMemo to ensure availability in both handleSubmit and render.
  const dupCertEntries = useMemo(() => 
    Object.entries(duplicateCertsMap).filter((entry): entry is [string, Employee] => entry[1] !== null)
  , [duplicateCertsMap]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'photo' | 'certificatePhoto', certId?: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditingImage({ 
          src: reader.result as string, 
          field: field === 'photo' ? 'photo' : 'cert',
          certId 
        });
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    }
  };

  const applyEditedImage = (editedSrc: string) => {
    if (!editingImage) return;
    if (editingImage.field === 'photo') {
      setFormData(prev => ({ ...prev, photo: editedSrc }));
    } else if (editingImage.certId) {
      setFormData(prev => ({
        ...prev,
        certificates: prev.certificates.map(c => 
          c.id === editingImage.certId ? { ...c, photo: editedSrc } : c
        )
      }));
    }
    setEditingImage(null);
  };

  const addCertificate = () => {
    const newCert: Certificate = {
      id: crypto.randomUUID(),
      name: '',
      serviceCode: '',
      certificateCode: '',
      trainingMode: 'Chính quy',
      issueDate: '',
      issuingPlace: '',
      trainingFrom: '',
      trainingTo: '',
      trainingHours: '',
      photo: '',
      scope: ''
    };
    setFormData(prev => ({
      ...prev,
      certificates: [...prev.certificates, newCert]
    }));
  };

  const removeCertificate = (id: string) => {
    setFormData(prev => ({
      ...prev,
      certificates: prev.certificates.filter(c => c.id !== id)
    }));
  };

  const updateCertificate = (id: string, field: keyof Certificate, value: string) => {
    setFormData(prev => ({
      ...prev,
      certificates: prev.certificates.map(c => 
        c.id === id ? { ...c, [field]: value } : c
      )
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // 1. Kiểm tra các trường bắt buộc cơ bản
    if (!formData.fullName || !formData.employeeId) {
      alert('Lỗi: Họ tên và Mã nhân viên là thông tin bắt buộc!');
      return;
    }

    // 2. Kiểm tra trùng CCCD (Chặn lưu)
    if (duplicateCccdEmp) {
      alert(`Không thể lưu hồ sơ! \nSố CCCD "${formData.cccd}" đã tồn tại trong hệ thống.\nTrùng với nhân viên: ${duplicateCccdEmp.fullName} (Mã NV: ${duplicateCccdEmp.employeeId})`);
      return;
    }

    // 3. Kiểm tra trùng CCHN (Chặn lưu)
    if (dupCertEntries.length > 0) {
      const [certId, dupEmp] = dupCertEntries[0];
      const cert = formData.certificates.find(c => c.id === certId);
      alert(`Không thể lưu hồ sơ! \nSố CCHN "${cert?.certificateCode}" đã tồn tại trong hệ thống.\nTrùng với nhân viên: ${dupEmp.fullName} (Mã NV: ${dupEmp.employeeId})`);
      return;
    }

    // 4. Nếu mọi thứ hợp lệ mới tiến hành submit
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      {editingImage && (
        <ImageEditor 
          src={editingImage.src} 
          onSave={applyEditedImage} 
          onCancel={() => setEditingImage(null)} 
        />
      )}

      <div className="bg-white w-full max-w-5xl max-h-[95vh] overflow-auto rounded-3xl shadow-2xl animate-in fade-in zoom-in duration-200 custom-scrollbar">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-20">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
            </div>
            <h3 className="text-xl font-bold text-slate-800">
              {employee ? 'Cập nhật hồ sơ nhân sự' : 'Hồ sơ nhân sự mới'}
            </h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-10">
          {/* Employee Basic Info */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1 flex flex-col items-center">
              <div className="relative group w-40 h-40">
                <div className="w-full h-full rounded-3xl overflow-hidden bg-slate-100 border-4 border-white shadow-xl">
                  {formData.photo ? (
                    <img src={formData.photo} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </div>
                  )}
                </div>
                <div className="absolute bottom-2 right-2 flex gap-1">
                  {formData.photo && (
                    <button 
                      type="button" 
                      onClick={() => setEditingImage({ src: formData.photo!, field: 'photo' })}
                      className="p-2 bg-slate-800 text-white rounded-xl shadow-lg hover:scale-110 transition-all"
                      title="Sửa ảnh"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                  )}
                  <label className="p-2 bg-blue-600 text-white rounded-xl shadow-lg hover:scale-110 transition-all cursor-pointer" title="Tải ảnh mới">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'photo')} />
                  </label>
                </div>
              </div>
              <p className="mt-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ảnh chân dung</p>
            </div>

            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Họ và tên *</label>
                <input name="fullName" value={formData.fullName} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Mã nhân viên *</label>
                <input name="employeeId" value={formData.employeeId} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Khoa/Phòng</label>
                <select name="department" value={formData.department} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="space-y-1 relative">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center justify-between">
                  CCCD
                  {duplicateCccdEmp && (
                    <span className="text-[9px] text-red-500 font-black animate-pulse">LỖI: TRÙNG LẶP</span>
                  )}
                </label>
                <div className="relative">
                  <input 
                    name="cccd" 
                    value={formData.cccd} 
                    onChange={handleChange} 
                    className={`w-full p-2.5 border rounded-xl outline-none transition-all ${duplicateCccdEmp ? 'border-red-500 bg-red-50 ring-2 ring-red-100' : 'border-slate-200 focus:ring-2 focus:ring-blue-500'}`} 
                  />
                  {duplicateCccdEmp && (
                    <div className="absolute top-full left-0 mt-1 z-10 p-2 bg-red-600 text-white text-[9px] rounded-lg shadow-lg">
                      Không thể lưu: Đã cấp cho {duplicateCccdEmp.fullName}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Số điện thoại</label>
                <input name="phone" value={formData.phone} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Giới tính</label>
                <select name="gender" value={formData.gender} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  <option>Nam</option>
                  <option>Nữ</option>
                  <option>Khác</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Ngày sinh</label>
                <input name="dob" type="date" value={formData.dob} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Trình độ</label>
                <select name="qualification" value={formData.qualification} onChange={handleChange} className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all">
                  {QUALIFICATIONS.map(q => <option key={q} value={q}>{q}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Detailed Certificates Section */}
          <div className="space-y-6 pt-10 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                </div>
                <h4 className="text-lg font-bold text-slate-800">Danh sách Chứng chỉ chi tiết</h4>
              </div>
              <button 
                type="button"
                onClick={addCertificate}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 active:scale-95"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Thêm chứng chỉ mới
              </button>
            </div>

            {formData.certificates.length === 0 ? (
              <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-3xl text-slate-400 bg-slate-50/30">
                <p className="text-sm">Nhân viên này chưa có thông tin chứng chỉ nào.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8">
                {formData.certificates.map((cert, index) => {
                  const dupEmp = duplicateCertsMap[cert.id];
                  return (
                    <div key={cert.id} className={`bg-white p-6 rounded-3xl border shadow-sm relative group hover:border-blue-200 transition-all ${dupEmp ? 'border-red-200 ring-1 ring-red-50' : 'border-slate-200'}`}>
                      <button 
                        type="button"
                        onClick={() => removeCertificate(cert.id)}
                        className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                      
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-900 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider mb-6">
                        Chứng chỉ #{index + 1}
                        {dupEmp && <span className="ml-2 text-red-400">• LỖI TRÙNG LẶP (KHÔNG THỂ LƯU)</span>}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Tên chứng chỉ</label>
                          <input value={cert.name} onChange={(e) => updateCertificate(cert.id, 'name', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: CCHN Khám chữa bệnh" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-between">
                            Mã chứng chỉ (Số)
                            {dupEmp && <span className="text-[8px] text-red-500 font-black">XUẤT HIỆN Ở: {dupEmp.fullName}</span>}
                          </label>
                          <input 
                            value={cert.certificateCode} 
                            onChange={(e) => updateCertificate(cert.id, 'certificateCode', e.target.value)} 
                            className={`w-full p-2 border rounded-lg text-sm font-mono outline-none ${dupEmp ? 'border-red-400 bg-red-50' : 'border-slate-200 focus:ring-2 focus:ring-blue-500'}`} 
                            placeholder="VD: 012345/BYT-CCHN" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Mã dịch vụ</label>
                          <input value={cert.serviceCode} onChange={(e) => updateCertificate(cert.id, 'serviceCode', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Hình thức đào tạo</label>
                          <input value={cert.trainingMode} onChange={(e) => updateCertificate(cert.id, 'trainingMode', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Ngày cấp</label>
                          <input type="date" value={cert.issueDate} onChange={(e) => updateCertificate(cert.id, 'issueDate', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Nơi cấp</label>
                          <input value={cert.issuingPlace} onChange={(e) => updateCertificate(cert.id, 'issuingPlace', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Đào tạo từ</label>
                          <input type="date" value={cert.trainingFrom} onChange={(e) => updateCertificate(cert.id, 'trainingFrom', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Đào tạo đến</label>
                          <input type="date" value={cert.trainingTo} onChange={(e) => updateCertificate(cert.id, 'trainingTo', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Số tiết đào tạo</label>
                          <input type="number" value={cert.trainingHours} onChange={(e) => updateCertificate(cert.id, 'trainingHours', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="md:col-span-2 lg:col-span-1 space-y-1">
                           <label className="text-[10px] font-bold text-slate-400 uppercase">Phạm vi chuyên môn</label>
                           <textarea value={cert.scope} onChange={(e) => updateCertificate(cert.id, 'scope', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none h-10 min-h-[40px] resize-none" />
                        </div>
                        
                        {/* Photo upload for cert */}
                        <div className="md:col-span-1 space-y-1">
                           <label className="text-[10px] font-bold text-slate-400 uppercase">Ảnh chứng chỉ</label>
                           <div className="flex items-center gap-3">
                              {cert.photo ? (
                                <div className="relative w-full h-10 rounded-lg overflow-hidden border border-slate-200 group/img">
                                  <img src={cert.photo} className="w-full h-full object-cover" alt="" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 flex items-center justify-center gap-2 transition-all">
                                    <button 
                                      type="button" 
                                      onClick={() => setEditingImage({ src: cert.photo!, field: 'cert', certId: cert.id })}
                                      className="p-1.5 bg-blue-600 text-white rounded-lg hover:scale-110"
                                    >
                                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                    </button>
                                    <button type="button" onClick={() => updateCertificate(cert.id, 'photo', '')} className="p-1.5 bg-red-600 text-white rounded-lg hover:scale-110">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <label className="w-full h-10 border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-50 transition-colors">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                                  <span className="text-[10px] font-bold text-slate-400">TẢI ẢNH</span>
                                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'certificatePhoto', cert.id)} />
                                </label>
                              )}
                           </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 sticky bottom-0 bg-white py-4 border-t border-slate-100 z-10">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors">
              Đóng
            </button>
            <button type="submit" className={`px-10 py-2.5 rounded-xl text-white font-bold shadow-lg transition-all active:scale-95 ${ (duplicateCccdEmp || dupCertEntries.length > 0) ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30' }`}>
              Lưu hồ sơ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EmployeeForm;
