
import React, { useRef } from 'react';
import { Employee, Certificate } from '../types';
import { Icons } from '../constants';
declare var XLSX: any;

interface ImportExportViewProps {
  employees: Employee[];
  onImport: (data: Employee[]) => void;
  onDeduplicate: () => void;
}

const ImportExportView: React.FC<ImportExportViewProps> = ({ employees, onImport, onDeduplicate }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    if (employees.length === 0) {
      alert("Không có dữ liệu để xuất.");
      return;
    }

    const data = employees.map(e => {
      const certNumbers = (e.certificates || []).map(c => c.certificateCode).filter(Boolean).join(' | ');
      const certScopes = (e.certificates || []).map(c => c.scope).filter(Boolean).join(' | ');

      return {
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
        'Danh sách số CCHN': certNumbers,
        'Phạm vi hành nghề (Tất cả)': certScopes
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "NhanVien");
    XLSX.writeFile(workbook, `DanhSachNhanSu_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);

        const importedEmployees: Employee[] = jsonData.map((row: any) => {
          // Chuẩn hóa key của hàng để dễ truy cập (không phân biệt hoa thường/khoảng trắng)
          const normalizedRow: any = {};
          Object.keys(row).forEach(key => {
            const normalizedKey = key.trim().toLowerCase().replace(/\s+/g, '');
            normalizedRow[normalizedKey] = row[key];
          });

          // Các cột có thể chứa mã nhân viên
          const empId = String(normalizedRow['mãnv'] || normalizedRow['manhanvien'] || normalizedRow['id'] || '').trim();
          const fullName = String(normalizedRow['họvàtên'] || normalizedRow['hovaten'] || normalizedRow['tên'] || '').trim();
          
          // Các cột có thể chứa CCHN
          const rawCchn = String(normalizedRow['cchn'] || normalizedRow['sốthẻ'] || normalizedRow['danhsáchsốcchn'] || normalizedRow['mãchứngchỉ'] || '').trim();
          const rawScope = String(normalizedRow['phạmvihànhnghề'] || normalizedRow['phạmvihànhnghề(tấtcả)'] || '').trim();
          
          const cchns = rawCchn.split(/[|;,\n]/).map(s => s.trim()).filter(Boolean);
          const scopes = rawScope.split(/[|;,\n]/).map(s => s.trim()).filter(Boolean);

          const certificates: Certificate[] = cchns.map((num, idx) => ({
             id: crypto.randomUUID(),
             name: 'Chứng chỉ từ Excel',
             serviceCode: '',
             certificateCode: num,
             trainingMode: '',
             issueDate: '',
             issuingPlace: '',
             trainingFrom: '',
             trainingTo: '',
             trainingHours: '',
             scope: scopes[idx] || scopes[0] || '',
             photo: ''
          }));

          return {
            id: crypto.randomUUID(),
            fullName: fullName || 'Chưa rõ tên',
            employeeId: empId,
            gender: (normalizedRow['giớitính'] || '').includes('Nữ') ? 'Nữ' : 'Nam',
            dob: normalizedRow['ngàysinh'] || '',
            cccd: String(normalizedRow['cccd'] || normalizedRow['sốcccd'] || normalizedRow['chứngminhthư'] || '').trim(),
            phone: String(normalizedRow['sốđiệnthoại'] || normalizedRow['sđt'] || '').trim(),
            position: normalizedRow['chứcvụ'] || '',
            jobTitle: normalizedRow['chứcdanh'] || normalizedRow['chứcdanhnghềnghiệp'] || '',
            qualification: normalizedRow['trìnhđộ'] || '',
            department: normalizedRow['khoa/phòng'] || normalizedRow['khoaphòng'] || normalizedRow['phòngban'] || '',
            certificates: certificates
          };
        });

        onImport(importedEmployees);
      } catch (err) {
        console.error("Lỗi khi đọc file Excel:", err);
        alert("Không thể đọc file Excel này. Vui lòng kiểm tra lại định dạng file.");
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center text-center space-y-4 hover:shadow-md transition-all">
          <div className="p-3 bg-green-50 text-green-600 rounded-full">
            <Icons.Upload />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Nhập từ Excel</h3>
            <p className="text-slate-500 text-xs mt-1">Hỗ trợ gộp nhiều CCHN bằng dấu gạch đứng |</p>
          </div>
          <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx,.xls" onChange={handleFileChange} />
          <button onClick={handleImportClick} className="w-full py-2.5 bg-green-600 text-white text-sm font-bold rounded-xl hover:bg-green-700 transition-colors">Chọn tệp tin</button>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center text-center space-y-4 hover:shadow-md transition-all">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
            <Icons.Download />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Xuất ra Excel</h3>
            <p className="text-slate-500 text-xs mt-1">Xuất toàn bộ danh sách chứng chỉ kèm theo</p>
          </div>
          <button onClick={handleExport} className="w-full py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition-colors">Tải xuống báo cáo</button>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center text-center space-y-4 hover:shadow-md transition-all">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-full">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Hợp nhất dữ liệu</h3>
            <p className="text-slate-500 text-xs mt-1">Tìm và gộp các bản ghi trùng lặp thông minh</p>
          </div>
          <button onClick={onDeduplicate} className="w-full py-2.5 bg-amber-600 text-white text-sm font-bold rounded-xl hover:bg-amber-700 transition-colors shadow-lg shadow-amber-200">Chạy gộp trùng</button>
        </div>
      </div>
    </div>
  );
};

export default ImportExportView;
