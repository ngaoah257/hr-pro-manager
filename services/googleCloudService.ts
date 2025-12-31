
import { Employee } from "../types";

/**
 * Hàm tách ID từ URL Google Sheets hoặc Google Drive
 * Hỗ trợ các định dạng link chia sẻ phổ biến
 */
export const extractIdFromUrl = (url: string): string => {
  if (!url) return "";
  // Regex mạnh mẽ hơn để tìm chuỗi ID của Google (thường là 25-100 ký tự gồm chữ, số, gạch ngang, gạch dưới)
  const matches = url.match(/[-\w]{25,}/);
  return matches ? matches[0] : url.trim();
};

// Chuyển Base64 sang Blob
const base64ToBlob = (base64: string) => {
  try {
    const parts = base64.split(';base64,');
    if (parts.length !== 2) return null;
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);
    for (let i = 0; i < rawLength; ++i) {
      uInt8Array[i] = raw.charCodeAt(i);
    }
    return new Blob([uInt8Array], { type: contentType });
  } catch (e) {
    console.error("Lỗi chuyển đổi ảnh:", e);
    return null;
  }
};

/**
 * Tải một file ảnh lên Google Drive
 */
export const uploadToDrive = async (base64: string, fileName: string, folderId: string, accessToken: string) => {
  const cleanFolderId = extractIdFromUrl(folderId);
  if (!base64 || !accessToken || !cleanFolderId || cleanFolderId.length < 20) {
    console.warn("Dữ liệu tải lên Drive không hợp lệ hoặc thiếu ID thư mục.");
    return null;
  }
  
  try {
    const blob = base64ToBlob(base64);
    if (!blob) return null;

    const metadata = {
      name: fileName,
      parents: [cleanFolderId],
      mimeType: 'image/jpeg'
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', blob);

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Drive API Error:", errorData);
      return null;
    }
    
    const result = await response.json();
    return result.id;
  } catch (error) {
    console.error("Lỗi kết nối Drive:", error);
    return null;
  }
};

/**
 * Đồng bộ danh sách nhân viên vào Google Sheets
 */
export const syncToSheets = async (employees: Employee[], spreadsheetId: string, accessToken: string) => {
  const cleanSheetId = extractIdFromUrl(spreadsheetId);
  
  // Kiểm tra ID hợp lệ trước khi gọi để tránh 404
  if (!cleanSheetId || cleanSheetId.length < 20 || !accessToken) {
    console.warn("Spreadsheet ID không hợp lệ hoặc chưa đăng nhập.");
    return false;
  }

  try {
    const header = ["Mã NV", "Họ Tên", "Giới Tính", "Ngày Sinh", "CCCD", "SĐT", "Chức Vụ", "Khoa Phòng", "ID Ảnh Drive"];
    const rows = employees.map(e => [
      e.employeeId || "", 
      e.fullName || "", 
      e.gender || "", 
      e.dob || "", 
      e.cccd || "", 
      e.phone || "", 
      e.position || "", 
      e.department || "", 
      e.photoDriveId || ""
    ]);

    const values = [header, ...rows];

    // Lưu ý: Chúng ta sử dụng 'Sheet1' làm mặc định. 
    // Nếu gặp 404, thường là do file của khách hàng không có sheet tên 'Sheet1' (ví dụ bản tiếng Việt là 'Trang tính1')
    // Giải pháp: Thử ghi vào dải ô không chỉ định tên sheet cụ thể nếu có thể, hoặc yêu cầu đúng tên.
    const range = "Sheet1!A1:I1000"; 

    // 1. Xóa dữ liệu cũ
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${cleanSheetId}/values/${range}:clear`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    // 2. Ghi dữ liệu mới
    const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${cleanSheetId}/values/${range}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ values })
    });
    
    if (!response.ok) {
      const err = await response.json();
      if (response.status === 404) {
        throw new Error("Không tìm thấy trang tính 'Sheet1'. Vui lòng đảm bảo file Google Sheets của bạn có một trang tính tên là 'Sheet1'.");
      }
      throw new Error(err.error?.message || "Lỗi đồng bộ Sheets");
    }
    
    return true;
  } catch (error: any) {
    console.error("Lỗi Google Sheets:", error.message);
    alert(error.message);
    return false;
  }
};
