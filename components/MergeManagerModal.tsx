
import React, { useState } from 'react';
import { Employee } from '../types';

interface MergeManagerModalProps {
  groups: Employee[][];
  onClose: () => void;
  onMerge: (masterId: string, slavesIds: string[]) => void;
}

const MergeManagerModal: React.FC<MergeManagerModalProps> = ({ groups, onClose, onMerge }) => {
  const [activeGroupIdx, setActiveGroupIdx] = useState(0);
  const [masterId, setMasterId] = useState<string | null>(null);

  const currentGroup = groups[activeGroupIdx];

  const handleMergeAction = () => {
    if (!masterId) {
      alert("Vui lòng chọn 1 bản ghi làm Record chính.");
      return;
    }
    const slaves = currentGroup.filter(e => e.id !== masterId).map(e => e.id);
    onMerge(masterId, slaves);
    
    // Reset cho nhóm tiếp theo hoặc đóng nếu hết
    setMasterId(null);
    if (activeGroupIdx >= groups.length - 1) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-5xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-xl font-black text-slate-800">Phê duyệt Gộp trùng lặp</h3>
            <p className="text-xs font-bold text-blue-600 uppercase tracking-tighter mt-1">
              Nhóm {activeGroupIdx + 1} / {groups.length} - Phát hiện {currentGroup.length} bản ghi liên quan
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-auto p-8">
          <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-sm font-medium">
            <div className="flex gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>Vui lòng chọn một bản ghi đầy đủ nhất để làm <b>Record chính</b>. Các bản ghi còn lại sẽ được hợp nhất vào Record này và chuyển vào thùng rác dữ liệu.</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentGroup.map((emp) => (
              <div 
                key={emp.id} 
                onClick={() => setMasterId(emp.id)}
                className={`relative p-6 rounded-3xl border-2 transition-all cursor-pointer hover:shadow-lg ${
                  masterId === emp.id 
                    ? 'border-blue-600 bg-blue-50/30 ring-4 ring-blue-100' 
                    : 'border-slate-100 bg-white hover:border-slate-300'
                }`}
              >
                {masterId === emp.id && (
                  <div className="absolute -top-3 -right-3 bg-blue-600 text-white p-1.5 rounded-full shadow-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                )}
                
                <div className="flex items-center gap-4 mb-6">
                  <img 
                    src={emp.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.fullName)}&background=random`} 
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-md"
                    alt="" 
                  />
                  <div>
                    <h4 className="font-black text-slate-800 leading-tight">{emp.fullName}</h4>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{emp.employeeId || 'Không có mã'}</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <DetailRow label="CCCD" value={emp.cccd} />
                  <DetailRow label="Ngày sinh" value={emp.dob} />
                  <DetailRow label="Khoa" value={emp.department} />
                  <DetailRow label="Chức vụ" value={emp.position} />
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[10px] font-black text-slate-400 uppercase">Chứng chỉ ({emp.certificates?.length || 0})</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {emp.certificates?.map(c => (
                        <span key={c.id} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] border border-slate-200 truncate max-w-full">
                          {c.certificateCode || 'CCHN'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button 
            onClick={() => setActiveGroupIdx(prev => Math.max(0, prev - 1))}
            disabled={activeGroupIdx === 0}
            className="px-6 py-3 rounded-2xl font-bold text-sm text-slate-600 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-all"
          >
            Quay lại nhóm trước
          </button>
          
          <div className="flex gap-3">
            <button 
              onClick={() => setActiveGroupIdx(prev => Math.min(groups.length - 1, prev + 1))}
              className="px-6 py-3 rounded-2xl font-bold text-sm text-slate-500 hover:bg-slate-200 transition-all"
            >
              Bỏ qua nhóm này
            </button>
            <button 
              onClick={handleMergeAction}
              className="px-10 py-3 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all active:scale-95"
            >
              Xác nhận Gộp & Chuyển quan hệ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const DetailRow = ({ label, value }: { label: string, value: string }) => (
  <div className="flex justify-between items-center gap-2">
    <span className="text-slate-400 font-bold uppercase text-[9px]">{label}</span>
    <span className="text-slate-700 font-medium truncate">{value || '---'}</span>
  </div>
);

export default MergeManagerModal;
