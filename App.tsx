
import React, { useState, useEffect, useRef } from 'react';
import { Employee, AppSettings, ViewType, Certificate } from './types';
import { Icons } from './constants';
import DashboardView from './components/DashboardView';
import EmployeeListView from './components/EmployeeListView';
import SettingsView from './components/SettingsView';
import CertificateManagementView from './components/CertificateManagementView';
import MergeManagerModal from './components/MergeManagerModal';
import { uploadToDrive, syncToSheets } from './services/googleCloudService';

const App: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem('hr_employees');
    if (!saved) return [];
    try {
      let parsed: Employee[] = JSON.parse(saved);
      return parsed.map(emp => ({ ...emp, certificates: emp.certificates || [] }));
    } catch (e) {
      return [];
    }
  });
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('hr_settings');
    const defaultSettings: AppSettings = {
      photoStoragePath: 'C:\\HR_App\\Photos',
      certStoragePath: 'C:\\HR_App\\Certificates',
      googleClientId: '',
      googleSpreadsheetId: '',
      googlePhotoFolderId: '',
      googleCertFolderId: '',
      isCloudSyncEnabled: false
    };
    if (!saved) return defaultSettings;
    try {
      return { ...defaultSettings, ...JSON.parse(saved) };
    } catch {
      return defaultSettings;
    }
  });

  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [selectedCertEmployeeId, setSelectedCertEmployeeId] = useState<string | null>(null);
  const [processingState, setProcessingState] = useState<{progress: number, message: string} | null>(null);
  const [pendingMergeGroups, setPendingMergeGroups] = useState<Employee[][] | null>(null);
  
  useEffect(() => {
    localStorage.setItem('hr_employees', JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem('hr_settings', JSON.stringify(settings));
  }, [settings]);

  const activeEmployees = employees.filter(e => !e.isDeleted);

  // Logic đồng bộ hóa tự động
  const runCloudSync = async (emp: Employee) => {
    const token = localStorage.getItem('google_access_token');
    if (!settings.isCloudSyncEnabled || !token) return emp;

    let updatedEmp = { ...emp };
    
    // Tải ảnh đại diện lên Drive nếu có base64 và chưa có Drive ID
    if (updatedEmp.photo && updatedEmp.photo.startsWith('data:image') && settings.googlePhotoFolderId) {
      const driveId = await uploadToDrive(updatedEmp.photo, `avatar_${updatedEmp.employeeId}.jpg`, settings.googlePhotoFolderId, token);
      if (driveId) updatedEmp.photoDriveId = driveId;
    }

    // Tải ảnh chứng chỉ
    if (updatedEmp.certificates && updatedEmp.certificates.length > 0) {
      for (let i = 0; i < updatedEmp.certificates.length; i++) {
        const cert = updatedEmp.certificates[i];
        if (cert.photo && cert.photo.startsWith('data:image') && settings.googleCertFolderId) {
           const driveId = await uploadToDrive(cert.photo, `cert_${updatedEmp.employeeId}_${i}.jpg`, settings.googleCertFolderId, token);
           if (driveId) cert.photoDriveId = driveId;
        }
      }
    }

    // Sau khi tải ảnh, cập nhật danh sách vào Sheets
    await syncToSheets([...activeEmployees.filter(e => e.id !== emp.id), updatedEmp], settings.googleSpreadsheetId, token);
    
    return updatedEmp;
  };

  const addEmployee = async (newEmp: Employee) => {
    setProcessingState({ progress: 50, message: "Đang xử lý & Đồng bộ..." });
    const processed = await runCloudSync(newEmp);
    setEmployees(prev => [...prev, processed]);
    setProcessingState(null);
  };

  const updateEmployee = async (updatedEmp: Employee) => {
    setProcessingState({ progress: 50, message: "Đang cập nhật & Đồng bộ..." });
    const processed = await runCloudSync(updatedEmp);
    setEmployees(prev => prev.map(emp => emp.id === processed.id ? processed : emp));
    setProcessingState(null);
  };

  const deleteEmployee = (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) {
      setEmployees(prev => prev.map(emp => emp.id === id ? { ...emp, isDeleted: true } : emp));
    }
  };

  const handleImport = (importedData: Employee[]) => {
    setEmployees(prev => [...prev, ...importedData]);
  };

  const navigateToCertificates = (empId?: string) => {
    setSelectedCertEmployeeId(empId || null);
    setActiveView('certificates');
  };

  const handleDeduplicate = async () => {
    if (activeEmployees.length === 0) return;
    setProcessingState({ progress: 10, message: "Đang tìm kiếm trùng lặp..." });
    
    // Logic tìm trùng lặp (giữ nguyên từ file cũ)
    const adj = new Map<string, Set<string>>();
    const addEdge = (id1: string, id2: string) => {
      if (id1 === id2) return;
      if (!adj.has(id1)) adj.set(id1, new Set());
      if (!adj.has(id2)) adj.set(id2, new Set());
      adj.get(id1)!.add(id2); adj.get(id2)!.add(id1);
    };

    const employeeIdMap = new Map<string, string>();
    const cccdMap = new Map<string, string>();
    activeEmployees.forEach(emp => {
      const eid = String(emp.employeeId || '').trim().toLowerCase();
      const cccd = String(emp.cccd || '').trim().toLowerCase();
      if (eid && eid !== 'n/a') {
        if (employeeIdMap.has(eid)) addEdge(emp.id, employeeIdMap.get(eid)!);
        else employeeIdMap.set(eid, emp.id);
      }
      if (cccd && cccd !== 'n/a') {
        if (cccdMap.has(cccd)) addEdge(emp.id, cccdMap.get(cccd)!);
        else cccdMap.set(cccd, emp.id);
      }
    });

    const visited = new Set<string>();
    const components: string[][] = [];
    activeEmployees.forEach(emp => {
      if (!visited.has(emp.id)) {
        const component: string[] = [];
        const queue = [emp.id];
        visited.add(emp.id);
        while (queue.length > 0) {
          const curr = queue.shift()!;
          component.push(curr);
          adj.get(curr)?.forEach(neighbor => {
            if (!visited.has(neighbor)) { visited.add(neighbor); queue.push(neighbor); }
          });
        }
        if (component.length > 1) components.push(component);
      }
    });

    if (components.length === 0) {
      alert("Không tìm thấy dữ liệu trùng lặp nào.");
    } else {
      const idToEmp = new Map<string, Employee>(activeEmployees.map(e => [e.id, e]));
      setPendingMergeGroups(components.map(ids => ids.map(id => idToEmp.get(id)!)));
    }
    setProcessingState(null);
  };

  const finalizeMerge = (masterId: string, slavesIds: string[]) => {
    setEmployees(prev => {
      const idToEmp = new Map<string, Employee>(prev.map(e => [e.id, { ...e }]));
      const master = idToEmp.get(masterId);
      if (!master) return prev;
      slavesIds.forEach(sid => {
        const slave = idToEmp.get(sid);
        if (slave) {
          slave.isDeleted = true;
          (slave.certificates || []).forEach(c => master.certificates.push(c));
          Object.keys(master).forEach(key => {
            const k = key as keyof Employee;
            if (!master[k] && slave[k]) (master[k] as any) = slave[k];
          });
        }
      });
      return Array.from(idToEmp.values());
    });
    setPendingMergeGroups(prev => {
      if (!prev) return null;
      const filtered = prev.filter(group => !group.some(e => e.id === masterId));
      return filtered.length > 0 ? filtered : null;
    });
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden relative">
      {processingState !== null && (
        <div className="absolute inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white p-8 rounded-3xl shadow-2xl flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="font-bold text-slate-700">{processingState.message}</p>
          </div>
        </div>
      )}

      {pendingMergeGroups && (
        <MergeManagerModal 
          groups={pendingMergeGroups} 
          onClose={() => setPendingMergeGroups(null)} 
          onMerge={finalizeMerge}
        />
      )}

      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <span className="bg-blue-600 p-1.5 rounded-lg"><Icons.Users /></span>
            HR Pro
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-1">
          <NavItem active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} icon={<Icons.Dashboard />} label="Tổng quan" />
          <NavItem active={activeView === 'list'} onClick={() => setActiveView('list')} icon={<Icons.Users />} label="Nhân viên" />
          <NavItem active={activeView === 'certificates'} onClick={() => navigateToCertificates()} icon={<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>} label="Quản lý chứng chỉ" />
          <NavItem active={activeView === 'settings'} onClick={() => setActiveView('settings')} icon={<Icons.Settings />} label="Cài đặt" />
        </nav>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 shrink-0">
          <h2 className="text-lg font-bold text-slate-800">
            {activeView === 'dashboard' && 'Bảng điều khiển'}
            {activeView === 'list' && 'Danh sách nhân sự'}
            {activeView === 'certificates' && 'Quản lý Chứng chỉ hành nghề'}
            {activeView === 'settings' && 'Cấu hình hệ thống'}
          </h2>
          <div className="text-sm text-slate-500">{activeEmployees.length} Nhân viên</div>
        </header>
        <div className="flex-1 overflow-auto p-8 bg-slate-50">
          <div className="max-w-7xl mx-auto w-full">
            {activeView === 'dashboard' && <DashboardView employees={activeEmployees} />}
            {activeView === 'list' && (
              <EmployeeListView 
                employees={activeEmployees} 
                onDelete={deleteEmployee} 
                onUpdate={updateEmployee} 
                onAdd={addEmployee}
                onDeduplicate={handleDeduplicate}
                onGoToCertificates={navigateToCertificates}
                onImport={handleImport}
              />
            )}
            {activeView === 'certificates' && (
              <CertificateManagementView 
                employees={activeEmployees} 
                onUpdate={updateEmployee}
                onGoToEmployees={() => setActiveView('list')}
                initialEmployeeId={selectedCertEmployeeId}
              />
            )}
            {activeView === 'settings' && <SettingsView settings={settings} setSettings={setSettings} />}
          </div>
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${active ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
    {icon}
    {label}
  </button>
);

export default App;
