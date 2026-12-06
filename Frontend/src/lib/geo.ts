// Backend (CreateParcelDto, calculate-fee) yêu cầu toạ độ lat/lng, còn form chỉ
// có "tỉnh/thành". Ta quy đổi tỉnh/thành -> toạ độ trung tâm (đủ cho tính phí
// theo khoảng cách và điều phối tài xế ở mức đồ án; chưa geocode theo số nhà).
export interface LatLng {
  lat: number;
  lng: number;
}

// 34 tỉnh/thành phố hiện hành (sau sắp xếp đơn vị hành chính 2025). Toạ độ là
// trung tâm hành chính. 6 thành phố trực thuộc TW đứng đầu, các tỉnh xếp theo A-Z.
export const PROVINCE_COORDS: Record<string, LatLng> = {
  "TP. Hồ Chí Minh": { lat: 10.7769, lng: 106.7009 },
  "Hà Nội": { lat: 21.0285, lng: 105.8542 },
  "Đà Nẵng": { lat: 16.0544, lng: 108.2022 },
  "Hải Phòng": { lat: 20.8449, lng: 106.6881 },
  "Cần Thơ": { lat: 10.0452, lng: 105.7469 },
  "Huế": { lat: 16.4637, lng: 107.5909 },
  "An Giang": { lat: 10.0125, lng: 105.0809 },
  "Bắc Ninh": { lat: 21.1861, lng: 106.0763 },
  "Cà Mau": { lat: 9.1769, lng: 105.1524 },
  "Cao Bằng": { lat: 22.6657, lng: 106.2522 },
  "Đắk Lắk": { lat: 12.6667, lng: 108.0383 },
  "Điện Biên": { lat: 21.386, lng: 103.023 },
  "Đồng Nai": { lat: 10.9453, lng: 106.8243 },
  "Đồng Tháp": { lat: 10.4602, lng: 105.6333 },
  "Gia Lai": { lat: 13.7765, lng: 109.2237 },
  "Hà Tĩnh": { lat: 18.3428, lng: 105.9057 },
  "Hưng Yên": { lat: 20.6464, lng: 106.0511 },
  "Khánh Hòa": { lat: 12.2388, lng: 109.1967 },
  "Lai Châu": { lat: 22.3964, lng: 103.4584 },
  "Lâm Đồng": { lat: 11.9404, lng: 108.4583 },
  "Lạng Sơn": { lat: 21.8537, lng: 106.7615 },
  "Lào Cai": { lat: 22.4809, lng: 103.9755 },
  "Nghệ An": { lat: 18.6796, lng: 105.6813 },
  "Ninh Bình": { lat: 20.2506, lng: 105.9745 },
  "Phú Thọ": { lat: 21.3227, lng: 105.4019 },
  "Quảng Ngãi": { lat: 15.1205, lng: 108.7923 },
  "Quảng Ninh": { lat: 20.9712, lng: 107.0448 },
  "Quảng Trị": { lat: 17.4689, lng: 106.6223 },
  "Sơn La": { lat: 21.3256, lng: 103.9188 },
  "Tây Ninh": { lat: 11.31, lng: 106.0983 },
  "Thái Nguyên": { lat: 21.5928, lng: 105.8442 },
  "Thanh Hóa": { lat: 19.8067, lng: 105.7852 },
  "Tuyên Quang": { lat: 21.8236, lng: 105.218 },
  "Vĩnh Long": { lat: 10.2538, lng: 105.9722 },
};

export const PROVINCES = Object.keys(PROVINCE_COORDS);

// Tên cũ đã sáp nhập: không còn trong danh sách chọn nhưng vẫn tra được toạ độ
// để các đơn cũ (địa chỉ lưu "..., Bình Dương") không bị lỗi.
const LEGACY_COORDS: Record<string, LatLng> = {
  "Bình Dương": { lat: 10.9804, lng: 106.6519 },
};

export function provinceToLatLng(province: string): LatLng {
  const c = PROVINCE_COORDS[province] ?? LEGACY_COORDS[province];
  if (!c) throw new Error(`Chưa hỗ trợ tỉnh/thành "${province}".`);
  return c;
}

// Haversine (km) — cùng công thức với ParcelsService.calculateDistance ở backend
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function estimateDays(km: number): number {
  if (km <= 50) return 1;
  if (km <= 400) return 2;
  if (km <= 1000) return 3;
  return 4;
}
