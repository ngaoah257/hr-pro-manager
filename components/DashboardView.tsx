
import React, { useState } from 'react';
import { Employee } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { analyzeHRData } from '../services/geminiService';

interface DashboardViewProps {
  employees: Employee[];
}

const DashboardView: React.FC<DashboardViewProps> = ({ employees }) => {
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartAnalysis = async () => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const summary = await analyzeHRData(employees);
      setAiSummary(summary || 'Không có kết quả.');
    } catch (err) {
      setError('Đã xảy ra lỗi trong quá trình phân tích.');
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Data transformations
  const genderData = [
    { name: 'Nam', value: employees.filter(e => e.gender === 'Nam').length },
    { name: 'Nữ', value: employees.filter(e => e.gender === 'Nữ').length },
    { name: 'Khác', value: employees.filter(e => e.gender === 'Khác').length },
  ].filter(d => d.value > 0);

  const deptStats = employees.reduce((acc: any, curr) => {
    acc[curr.department] = (acc[curr.department] || 0) + 1;
    return acc;
  }, {});

  const deptData = Object.keys(deptStats).map(key => ({
    name: key,
    count: deptStats[key]
  }));

  const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#6366f1'];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title="Tổng nhân sự" value={employees.length.toString()} sub="Nhân viên chính thức" color="blue" />
        <Card title="Phòng ban" value={Object.keys(deptStats).length.toString()} sub="Khoa/Phòng đang hoạt động" color="purple" />
        <Card title="Trình độ cao nhất" value={employees.some(e => e.qualification.includes('Tiến sĩ')) ? 'Tiến sĩ' : 'Thạc sĩ'} sub="Nguồn lực chuyên môn" color="green" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-slate-800 font-semibold mb-6">Cơ cấu giới tính</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={genderData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-slate-800 font-semibold mb-6">Phân bổ theo Khoa/Phòng</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData}>
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Insights - Confirmation Required */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3 text-white">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            </div>
            <div>
              <h3 className="font-black text-lg">AI Insights & Phân tích cơ cấu</h3>
              <p className="text-blue-100 text-xs">Phát triển bởi Google Gemini 3.0</p>
            </div>
          </div>
          {aiSummary && !isAnalyzing && (
            <button 
              onClick={handleStartAnalysis}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/20"
            >
              Phân tích lại
            </button>
          )}
        </div>

        <div className="p-8">
          {!aiSummary && !isAnalyzing ? (
            <div className="flex flex-col items-center text-center space-y-6 py-4">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
              <div className="max-w-md">
                <h4 className="text-slate-800 font-bold text-lg mb-2">Sẵn sàng phân tích dữ liệu</h4>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Hệ thống sẽ gửi dữ liệu tổng quát (không bao gồm thông tin nhạy cảm như CCCD/SĐT) để AI đưa ra nhận xét về cơ cấu nhân sự.
                </p>
              </div>
              <div className="flex flex-col items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg border border-amber-100">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                  <span className="text-[10px] font-black uppercase tracking-tighter">Lưu ý: Thao tác này sẽ tiêu tốn Token của Gemini API</span>
                </div>
                <button 
                  onClick={handleStartAnalysis}
                  className="px-10 py-3.5 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all active:scale-95 flex items-center gap-3"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/></svg>
                  Xác nhận & Bắt đầu phân tích
                </button>
              </div>
            </div>
          ) : isAnalyzing ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-500 font-bold animate-pulse">Gemini đang đọc dữ liệu...</p>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap italic font-medium">
                  "{aiSummary}"
                </p>
              </div>
              <div className="mt-4 flex justify-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  Dữ liệu phân tích dựa trên {employees.length} hồ sơ nhân sự
                </span>
              </div>
            </div>
          )}
          
          {error && (
            <div className="mt-4 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Card = ({ title, value, sub, color }: { title: string, value: string, sub: string, color: string }) => {
  return (
    <div className={`p-6 rounded-3xl border shadow-sm flex flex-col justify-between bg-white border-slate-100`}>
      <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{title}</span>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-black text-slate-800">{value}</span>
      </div>
      <p className="text-xs text-slate-500 mt-1 font-medium">{sub}</p>
    </div>
  );
};

export default DashboardView;
