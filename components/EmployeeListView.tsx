
import React, { useState, useMemo, useRef } from 'react';
import { Employee, Certificate } from '../types';
import { Icons, DEPARTMENTS } from '../constants';
import EmployeeForm from './EmployeeForm';
declare var XLSX: any;

interface EmployeeListViewProps {
  employees: Employee[];
  onDelete: (id: string) => void;
  onUpdate: (emp: Employee) => void;
  onAdd: (emp: Employee) => void;
  onDeduplicate: () => void;
  onGoToCertificates: (empId?: string) => void;
  onImport: (data: Employee[]) => void;
}

const EmployeeListView: React.FC<EmployeeListViewProps> = ({ 
  employees, onDelete, onUpdate, onAdd, onDeduplicate, onGoToCertificates, onImport
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('All');
  const [showOnlyDuplicates, setShowOnlyDuplicates] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // duplicates logic chỉ áp dụng cho active employees
  const duplicates = useMemo(() => {
    const empIdMap = new Map<string, string[]>();
    const cccdMap = new Map<string, string[]>();
    const certCodeMap = new Map<string, string[]>();

    employees.forEach(emp => {
      const eid = String(emp.employeeId || '').trim().toLowerCase();
      const cccd = String(emp.cccd || '').trim().toLowerCase();
      
      if (eid && eid !== 'n/a') {
        if (!empIdMap.has(eid)) empIdMap.set(eid, []);
        empIdMap.get(eid)!.push(emp.id);
      }
      if (cccd && cccd !== 'n/a') {
        if (!cccdMap.has(cccd)) cccdMap.set(cccd, []);
        cccdMap.get(cccd)!.push(emp.id);
      }
      
      (emp.certificates || []).forEach(cert => {
        const code = String(cert.certificateCode || '').trim().toLowerCase();
        if (code && code !== 'n/a') {
          if (!certCodeMap.has(code)) certCodeMap.set(code, []);
          certCodeMap.get(code)!.push(emp.id);
        }
      });
    });

    const result: Record<string, { types: string[], details: string[] }> = {};
    const checkAndAdd = (id: string, type: string, value: string) => {
      if (!result[id]) result[id] = { types: [], details: [] };
      if (!result[id].types.includes(type)) {
        result[id].types.push(type);
        result[id].details.push(`${type}: ${value}`);
      }
    };

    empIdMap.forEach((ids, val) => { if (ids.length > 1) ids.forEach(id => checkAndAdd(id, 'Mã NV', val.toUpperCase())); });
    cccdMap.forEach((ids, val) => { if (ids.length > 1) ids.forEach(id => checkAndAdd(id, 'CCCD', val.toUpperCase())); });
    certCodeMap.forEach((ids, val) => { if (ids.length > 1) ids.forEach(id => checkAndAdd(id, 'CCHN', val.toUpperCase())); });

    return result;
  }, [employees]);

  const filtered = employees.filter(e => {
    const searchLower = searchTerm.toLowerCase();
    const nameMatch = String(e.fullName || '').toLowerCase().includes(searchLower);
    const idMatch = String(e.employeeId || '').toLowerCase().includes(searchLower);
    const matchesSearch = nameMatch || idMatch;
    const matchesDept = filterDept === 'All' || e.department === filterDept;
    const matchesDuplicate = showOnlyDuplicates ? !!duplicates[e.id] : true;
    return matchesSearch && matchesDept && matchesDuplicate;
  });

  const handleExport = () => {
    if (employees.length === 0) { alert("Không có dữ liệu để xuất."); return; }
    const data = employees.map(e => ({
      'Họ và tên': e.fullName,
      'Mã NV': e.employeeId,
      'Giới tính': e.gender,
      'Ngày sinh': e.dob,
      'CCCD': e.cccd,
      'Số điện thoại': e.phone,
      'Chức danh': e.jobTitle,
      'Chức vụ': e.position,
      'Trình độ': e.qualification,
      'Khoa/Phòng': e.department,
      'Số CCHN': (e.certificates || []).map(c => c.certificateCode).filter(Boolean).join(' | '),
      'Phạm vi': (e.certificates || []).map(c => c.scope).filter(Boolean).join(' | ')
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "NhanVien");
    XLSX.writeFile(workbook, `HR_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
        const imported: Employee[] = jsonData.map((row: any) => {
          const norm: any = {};
          Object.keys(row).forEach(k => norm[k.trim().toLowerCase().replace(/\s+/g, '')] = row[k]);
          const rawCchn = String(norm['cchn'] || norm['danhsáchsốcchn'] || '').trim();
          const rawScope = String(norm['phạmvi'] || norm['phạmvihànhnghề'] || '').trim();
          return {
            id: crypto.randomUUID(),
            fullName: String(norm['hovaten'] || norm['họvàtên'] || 'Không rõ').trim(),
            employeeId: String(norm['manv'] || norm['mãnv'] || '').trim(),
            gender: String(norm['gioitinh'] || norm['giớitính'] || '').includes('Nữ') ? 'Nữ' : 'Nam',
            dob: norm['ngaysinh'] || norm['ngàysinh'] || '',
            cccd: String(norm['cccd'] || '').trim(),
            phone: String(norm['sđt'] || norm['sốđiệnthoại'] || '').trim(),
            position: norm['chucvu'] || norm['chứcvụ'] || '',
            jobTitle: norm['chucdanh'] || norm['chứcdanh'] || '',
            qualification: norm['trinhdo'] || norm['trìnhđộ'] || '',
            department: norm['khoaphong'] || norm['khoa/phòng'] || '',
            certificates: rawCchn ? rawCchn.split('|').map(c => ({
              id: crypto.randomUUID(), name: 'Chứng chỉ từ Excel', serviceCode: '', certificateCode: c.trim(), trainingMode: '', issueDate: '', issuingPlace: '', trainingFrom: '', trainingTo: '', trainingHours: '', scope: rawScope, photo: ''
            })) : []
          };
        });
        onImport(imported);
        alert(`Đã nhập thành công ${imported.length} nhân viên. Hãy nhấn nút "Phát hiện trùng" để xử lý.`);
      } catch (err) { alert("Lỗi khi đọc file Excel."); }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  const handleEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setIsFormOpen(true);
  };

  const handleAddNew = () => {
    setEditingEmployee(null);
    setIsFormOpen(true);
  };

  const duplicateCount = Object.keys(duplicates).length;

  return (
    <div className="space-y-4">
      {duplicateCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-3xl flex items-center justify-between animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
            </div>
            <div>
              <h4 className="text-sm font-black text-amber-800 uppercase tracking-tighter">Phát hiện dữ liệu trùng lặp</h4>
              <p className="text-xs text-amber-600">Có {duplicateCount} hồ sơ có dấu hiệu trùng Mã NV, CCCD hoặc Chứng chỉ.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowOnlyDuplicates(!showOnlyDuplicates)} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${showOnlyDuplicates ? 'bg-amber-600 text-white' : 'bg-white text-amber-600 border border-amber-200'}`}>
              {showOnlyDuplicates ? 'Hiện tất cả' : 'Lọc trùng'}
            </button>
            <button onClick={onDeduplicate} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all">
              Bắt đầu Gộp
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
        <div className="flex items-center gap-4 flex-1 min-w-[300px]">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </span>
            <input type="text" placeholder="Tìm theo tên hoặc mã nhân viên..." className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <select className="px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none bg-white" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="All">Tất cả khoa phòng</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        
        <div className="flex items-center gap-2">
          <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx,.xls" onChange={handleFileChange} />
          <button onClick={() => fileInputRef.current?.click()} className="bg-white text-slate-700 hover:bg-slate-50 px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 border border-slate-200 transition-colors">
            <Icons.Upload /> Nhập Excel
          </button>
          <button onClick={handleExport} className="bg-white text-slate-700 hover:bg-slate-50 px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 border border-slate-200 transition-colors">
            <Icons.Download /> Xuất Excel
          </button>
          <button onClick={handleAddNew} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all shadow-xl shadow-blue-200 active:scale-95">
            <Icons.Plus /> Thêm mới
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Hồ sơ nhân sự</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Mã định danh</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Đơn vị công tác</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(emp => {
                const isDup = duplicates[emp.id];
                return (
                  <tr key={emp.id} className={`hover:bg-blue-50/30 transition-colors group cursor-pointer ${isDup ? 'bg-amber-50/40' : ''}`} onClick={() => onGoToCertificates(emp.employeeId)}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <img src={emp.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.fullName)}&background=random`} className={`w-12 h-12 rounded-2xl object-cover border-2 ${isDup ? 'border-amber-400' : 'border-white shadow-sm'}`} alt="" />
                          {isDup && (
                            <div className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white rounded-full p-1 shadow-sm" title={`Trùng lặp: ${isDup.details.join(', ')}`}>
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-800 leading-tight">{emp.fullName}</div>
                          <div className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">{emp.gender} • {emp.dob}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`text-xs font-bold ${isDup?.types.includes('Mã NV') ? 'text-amber-600' : 'text-slate-700'}`}>{emp.employeeId || 'CHƯA CÓ MÃ'}</div>
                      <div className={`text-[10px] font-medium mt-0.5 ${isDup?.types.includes('CCCD') ? 'text-amber-500' : 'text-slate-400'}`}>{emp.cccd || 'Trống CCCD'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-slate-800 font-bold">{emp.department}</div>
                      <div className="text-[10px] font-medium text-slate-400 mt-0.5 uppercase">{emp.position}</div>
                    </td>
                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleEdit(emp)} className="p-2.5 text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button onClick={() => onDelete(emp.id)} className="p-2.5 text-red-500 hover:bg-red-50 rounded-xl transition-all">
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isFormOpen && (
        <EmployeeForm 
          employee={editingEmployee} 
          allEmployees={employees}
          onClose={() => setIsFormOpen(false)} 
          onSubmit={(data) => { if (editingEmployee) onUpdate(data); else onAdd(data); setIsFormOpen(false); }} 
        />
      )}
    </div>
  );
};

export default EmployeeListView;
