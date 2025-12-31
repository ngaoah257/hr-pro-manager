
import React, { useState, useEffect, useRef } from 'react';
import { Employee, Certificate } from '../types';
import EmployeeForm from './EmployeeForm';
declare var XLSX: any;

interface CertificateManagementViewProps {
  employees: Employee[];
  onUpdate: (emp: Employee) => void;
  onGoToEmployees: () => void;
  initialEmployeeId?: string | null;
}

const CertificateManagementView: React.FC<CertificateManagementViewProps> = ({ 
  employees, onUpdate, onGoToEmployees, initialEmployeeId 
}) => {
  const [filterMissing, setFilterMissing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialEmployeeId) {
      setSearchTerm(initialEmployeeId);
      setFilterMissing(false);
    }
  }, [initialEmployeeId]);

  const filtered = employees.filter(e => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      String(e.fullName || '').toLowerCase().includes(searchLower) || 
      String(e.employeeId || '').toLowerCase().includes(searchLower) ||
      String(e.cccd || '').toLowerCase().includes(searchLower);
      
    const isMissing = filterMissing ? (!e.certificates || e.certificates.length === 0) : true;
    return matchesSearch && isMissing;
  });

  // Export Certificates as a Flat List
  const handleExportCerts = () => {
    const flatList: any[] = [];
    employees.forEach(emp => {
      if (emp.certificates && emp.certificates.length > 0) {
        emp.certificates.forEach(cert => {
          flatList.push({
            'Mã NV': emp.employeeId,
            'Họ và tên': emp.fullName,
            'Trình độ': emp.qualification,
            'Chức danh': emp.jobTitle,
            'Khoa-phòng': emp.department,
            'Tên chứng chỉ': cert.name,
            'Mã chứng chỉ': cert.certificateCode,
            'Mã dịch vụ': cert.serviceCode,
            'Hình thức đào tạo': cert.trainingMode,
            'Ngày cấp': cert.issueDate,
            'Nơi cấp': cert.issuingPlace,
            'Đào tạo từ ngày': cert.trainingFrom,
            'Đào tạo đến ngày': cert.trainingTo,
            'Số tiết đào tạo': cert.trainingHours,
            'Phạm vi chuyên môn': cert.scope
          });
        });
      }
    });

    if (flatList.length === 0) {
      alert("Không có chứng chỉ nào để xuất.");
      return;
    }

    const ws = XLSX.utils.json_to_sheet(flatList);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSachChungChi");
    XLSX.writeFile(wb, "Danh_Sach_Chung_Chi_Chi_Tiet.xlsx");
  };

  const handleImportCerts = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet);

      // Create a map to group certificates by employeeId
      const certsByEmpId = new Map<string, Certificate[]>();
      
      jsonData.forEach((row: any) => {
        const empId = String(row['Mã NV'] || '').trim();
        if (!empId) return;

        const newCert: Certificate = {
          id: crypto.randomUUID(),
          name: row['Tên chứng chỉ'] || '',
          certificateCode: String(row['Mã chứng chỉ'] || ''),
          serviceCode: String(row['Mã dịch vụ'] || ''),
          trainingMode: row['Hình thức đào tạo'] || '',
          issueDate: row['Ngày cấp'] || '',
          issuingPlace: row['Nơi cấp'] || '',
          trainingFrom: row['Đào tạo từ ngày'] || '',
          trainingTo: row['Đào tạo đến ngày'] || '',
          trainingHours: row['Số tiết đào tạo'] || '',
          scope: row['Phạm vi chuyên môn'] || '',
          photo: ''
        };

        if (!certsByEmpId.has(empId)) certsByEmpId.set(empId, []);
        certsByEmpId.get(empId)!.push(newCert);
      });

      // Update employees
      let updatedCount = 0;
      employees.forEach(emp => {
        if (certsByEmpId.has(emp.employeeId)) {
          const newCerts = certsByEmpId.get(emp.employeeId)!;
          // Merge logic: avoid duplicate cert codes if already exists
          const existingCodes = new Set(emp.certificates.map(c => c.certificateCode.toLowerCase()));
          const uniqueNew = newCerts.filter(c => !c.certificateCode || !existingCodes.has(c.certificateCode.toLowerCase()));
          
          if (uniqueNew.length > 0) {
             onUpdate({ ...emp, certificates: [...emp.certificates, ...uniqueNew] });
             updatedCount++;
          }
        }
      });

      alert(`Đã cập nhật chứng chỉ cho ${updatedCount} nhân viên.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-3xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-4 flex-1 min-w-[300px]">
          <div className="relative flex-1">
             <input 
              type="text" 
              placeholder="Mã NV, Tên hoặc CCCD..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </span>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-500 cursor-pointer">
            <input 
              type="checkbox" 
              className="w-4 h-4 text-blue-600 rounded border-slate-300"
              checked={filterMissing}
              onChange={(e) => setFilterMissing(e.target.checked)}
            />
            CHƯA CÓ CCHN
          </label>
        </div>
        
        <div className="flex items-center gap-2">
          <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx,.xls" onChange={handleImportCerts} />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="bg-white text-green-600 hover:bg-green-50 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border border-green-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            NHẬP EXCEL CC
          </button>
          <button 
            onClick={handleExportCerts}
            className="bg-white text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border border-blue-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            XUẤT EXCEL CC
          </button>
          <button 
            onClick={onGoToEmployees}
            className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
          >
            VỀ DANH SÁCH NV
          </button>
        </div>
      </div>

      {/* Certificate Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {filtered.map(emp => (
          <div 
            key={emp.id} 
            className={`bg-white rounded-3xl shadow-sm border transition-all overflow-hidden ${
              String(emp.employeeId) === String(initialEmployeeId) ? 'ring-2 ring-blue-500 border-transparent' : 'border-slate-200'
            }`}
          >
            {/* Employee header in card */}
            <div className="bg-slate-50 p-6 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <img 
                  src={emp.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.fullName)}&background=random`} 
                  className="w-14 h-14 rounded-2xl object-cover border border-white shadow-md"
                  alt=""
                />
                <div>
                  <h4 className="font-bold text-slate-900 leading-tight">{emp.fullName}</h4>
                  <p className="text-xs text-slate-500 font-medium">{emp.employeeId} • {emp.department} • {emp.qualification}</p>
                </div>
              </div>
              <button 
                onClick={() => setEditingEmployee(emp)}
                className="p-3 text-blue-600 bg-white hover:bg-blue-600 hover:text-white rounded-2xl shadow-sm border border-slate-100 transition-all"
                title="Quản lý chứng chỉ"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
            </div>

            {/* List of certs */}
            <div className="p-6">
              {!emp.certificates || emp.certificates.length === 0 ? (
                <div className="py-10 text-center text-slate-400 italic text-sm">
                   Chưa có thông tin chứng chỉ cho nhân viên này.
                </div>
              ) : (
                <div className="space-y-4">
                  {emp.certificates.map((cert, idx) => (
                    <div key={cert.id} className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all relative">
                      <div className="flex flex-col md:flex-row gap-6">
                         {cert.photo && (
                           <div className="w-full md:w-32 h-32 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                             <img src={cert.photo} className="w-full h-full object-cover" alt="" />
                           </div>
                         )}
                         <div className="flex-1">
                            <div className="flex justify-between items-start mb-2">
                               <h5 className="font-bold text-blue-700 text-sm">{cert.name || 'Chứng chỉ chưa đặt tên'}</h5>
                               <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px] font-bold">#{idx + 1}</span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-4">
                               <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Mã chứng chỉ</p>
                                  <p className="text-xs font-mono text-slate-700">{cert.certificateCode || 'N/A'}</p>
                               </div>
                               <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Ngày cấp</p>
                                  <p className="text-xs text-slate-700">{cert.issueDate || 'N/A'}</p>
                               </div>
                               <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Nơi cấp</p>
                                  <p className="text-xs text-slate-700">{cert.issuingPlace || 'N/A'}</p>
                               </div>
                               <div className="col-span-2">
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Phạm vi chuyên môn</p>
                                  <p className="text-xs text-slate-700 line-clamp-2">{cert.scope || 'Chưa xác định'}</p>
                               </div>
                               <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Thời gian đào tạo</p>
                                  <p className="text-xs text-slate-700">{cert.trainingFrom && cert.trainingTo ? `${cert.trainingFrom} - ${cert.trainingTo}` : 'N/A'}</p>
                               </div>
                            </div>
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 text-slate-400">
             Không tìm thấy dữ liệu phù hợp.
          </div>
        )}
      </div>

      {editingEmployee && (
        <EmployeeForm 
          employee={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSubmit={(data) => {
            onUpdate(data);
            setEditingEmployee(null);
          }}
        />
      )}
    </div>
  );
};

export default CertificateManagementView;
