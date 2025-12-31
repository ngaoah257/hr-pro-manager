
import React, { useState, useEffect } from 'react';
import { AppSettings } from '../types';
import { extractIdFromUrl } from '../services/googleCloudService';

interface SettingsViewProps {
  settings: AppSettings;
  setSettings: (s: AppSettings) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ settings, setSettings }) => {
  const [accessToken, setAccessToken] = useState<string | null>(localStorage.getItem('google_access_token'));
  const [isConnecting, setIsConnecting] = useState(false);
  const [showFixGuide, setShowFixGuide] = useState(true);

  const currentOrigin = window.location.origin;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === 'checkbox' ? checked : value;
    
    if (name === 'googleSpreadsheetId' || name === 'googlePhotoFolderId') {
      if (typeof value === 'string' && value.includes('http')) {
        finalValue = extractIdFromUrl(value);
      }
    }

    setSettings({ ...settings, [name]: finalValue });
  };

  const handleConnectGoogle = () => {
    if (!settings.googleClientId) {
      alert("Vui lòng nhập Google Client ID trước.");
      return;
    }

    setIsConnecting(true);
    try {
      // Khởi tạo client OAuth2
      // @ts-ignore
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: settings.googleClientId,
        scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets',
        callback: (response: any) => {
          if (response.access_token) {
            setAccessToken(response.access_token);
            localStorage.setItem('google_access_token', response.access_token);
            alert("Kết nối Google thành công!");
          } else if (response.error) {
            console.error("OAuth Error:", response);
            alert(`Lỗi: ${response.error_description || response.error}`);
          }
          setIsConnecting(false);
        },
        error_callback: (err: any) => {
          console.error("Library Error:", err);
          setIsConnecting(false);
          alert("Lỗi 400/storagerelay: Google đã chặn yêu cầu này do cấu hình Origin chưa đúng.");
        }
      });
      client.requestAccessToken();
    } catch (err: any) {
      setIsConnecting(false);
      alert("Không thể kết nối: " + err.message);
    }
  };

  const handleLogoutGoogle = () => {
    setAccessToken(null);
    localStorage.removeItem('google_access_token');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      
      {/* 1. Configuration Section */}
      <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <div className="p-8 md:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
            <div className="flex items-start gap-5">
              <div className="p-4 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/><circle cx="12" cy="12" r="10"/></svg>
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">Cấu hình Google Cloud</h3>
                <p className="text-slate-500 font-medium mt-1">Kết nối với Google Drive & Sheets của bạn.</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100">
              <span className={`text-[10px] font-black uppercase tracking-widest px-3 ${settings.isCloudSyncEnabled ? 'text-blue-600' : 'text-slate-400'}`}>
                {settings.isCloudSyncEnabled ? 'Đồng bộ: Bật' : 'Đồng bộ: Tắt'}
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" name="isCloudSyncEnabled" checked={settings.isCloudSyncEnabled} onChange={handleChange} className="sr-only peer" />
                <div className="w-14 h-7 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          <div className={`space-y-8 transition-all ${settings.isCloudSyncEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none grayscale'}`}>
            <div className="grid grid-cols-1 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Google Client ID (Bắt buộc)</label>
                <input 
                  name="googleClientId" 
                  value={settings.googleClientId} 
                  onChange={handleChange} 
                  className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-xs font-mono focus:border-blue-500 outline-none"
                  placeholder="xxxx-xxxx.apps.googleusercontent.com"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Google Sheet ID (Data)</label>
                  <input name="googleSpreadsheetId" value={settings.googleSpreadsheetId} onChange={handleChange} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-xs outline-none focus:border-blue-500" placeholder="ID hoặc Link file Sheets..." />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Drive Folder ID (Photos)</label>
                  <input name="googlePhotoFolderId" value={settings.googlePhotoFolderId} onChange={handleChange} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-xs outline-none focus:border-blue-500" placeholder="ID hoặc Link thư mục Drive..." />
                </div>
              </div>
            </div>

            <div className="pt-4">
              {!accessToken ? (
                <button 
                  onClick={handleConnectGoogle}
                  disabled={isConnecting}
                  className="w-full md:w-auto px-10 py-5 bg-blue-600 text-white rounded-3xl font-black text-sm shadow-xl shadow-blue-200 hover:bg-blue-700 hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-4"
                >
                  {isConnecting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="" />}
                  Kết nối tài khoản Google
                </button>
              ) : (
                <div className="flex flex-col md:flex-row items-center gap-4">
                  <div className="flex-1 flex items-center gap-4 p-5 bg-emerald-50 border-2 border-emerald-100 rounded-3xl">
                    <div className="w-10 h-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    </div>
                    <div>
                      <h4 className="text-emerald-800 font-black text-sm">Đã kết nối Google</h4>
                      <p className="text-emerald-600 text-[10px] font-bold uppercase tracking-widest">Dữ liệu của bạn đang được bảo vệ</p>
                    </div>
                  </div>
                  <button onClick={handleLogoutGoogle} className="px-6 py-4 text-slate-400 hover:text-red-500 font-black text-xs uppercase tracking-widest transition-colors">Đăng xuất</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Specialized Troubleshooting for storagerelay / error 400 */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 text-white shadow-2xl space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
            </div>
            <div>
              <h4 className="text-xl font-black">Sửa lỗi storagerelay & Lỗi 400</h4>
              <p className="text-slate-400 text-xs mt-1">Dành riêng cho lỗi "redirect_uri=storagerelay://blob"</p>
            </div>
          </div>
          <button onClick={() => setShowFixGuide(!showFixGuide)} className="text-[10px] font-bold uppercase tracking-widest text-blue-400 hover:text-blue-300">
            {showFixGuide ? 'Ẩn' : 'Hiện hướng dẫn'}
          </button>
        </div>

        {showFixGuide && (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
            {/* Steps */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white/5 rounded-3xl p-6 border border-white/10">
                <div className="flex gap-4">
                  <span className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center font-black text-sm shrink-0">1</span>
                  <div className="space-y-3">
                    <h5 className="font-bold text-sm">Thêm JavaScript Origin</h5>
                    <p className="text-xs text-slate-400 leading-relaxed">Copy URL dưới đây và dán vào mục <b>"Authorized JavaScript origins"</b> trong Google Console.</p>
                    <div className="flex items-center justify-between bg-black/50 p-3 rounded-xl border border-white/10 font-mono text-[11px] text-blue-300">
                      <span className="break-all">{currentOrigin}</span>
                      <button onClick={() => { navigator.clipboard.writeText(currentOrigin); alert("Đã sao chép!"); }} className="ml-2 p-1.5 hover:bg-white/10 rounded">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white/5 rounded-3xl p-6 border border-white/10">
                <div className="flex gap-4">
                  <span className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center font-black text-sm shrink-0">2</span>
                  <div className="space-y-3">
                    <h5 className="font-bold text-sm">Thêm Redirect URI</h5>
                    <p className="text-xs text-slate-400 leading-relaxed">Mặc dù lỗi báo <code className="text-blue-400">storagerelay</code>, nhưng bạn KHÔNG dán nó vào Google Console. Thay vào đó, hãy dán chính URL ở bước 1 vào mục <b>"Authorized redirect URIs"</b>.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Warning Message */}
            <div className="p-6 bg-amber-500/10 border border-amber-500/30 rounded-3xl">
              <div className="flex gap-4">
                <div className="text-amber-500 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-black text-amber-500 uppercase tracking-tighter">Lưu ý cực kỳ quan trọng</p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Nếu bạn đang xem ứng dụng này qua một công cụ "Preview", địa chỉ trang web có thể thay đổi liên tục. Hãy đảm bảo bạn copy địa chỉ <b>từ thanh trình duyệt</b> nếu nút Copy ở bước 1 không hoạt động đúng.
                    <br/><br/>
                    Sau khi lưu trên Google Console, hãy đợi <b>ít nhất 5 phút</b> để Google cập nhật hệ thống trước khi thử lại.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center">
              <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-8 py-3 bg-white/10 hover:bg-white/20 rounded-2xl text-sm font-bold transition-all border border-white/10">
                Mở Google Cloud Console
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsView;
