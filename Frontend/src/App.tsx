import { useSyncExternalStore } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Wizard } from "./components/wizard/Wizard";
import { TrackingPage } from "./components/tracking/TrackingPage";
import { OrdersPage } from "./components/orders/OrdersPage";
import { DriverLoginPage } from "./components/driver/DriverLoginPage";
import { DriverOrdersPage } from "./components/driver/DriverOrdersPage";
import { OpsLoginPage } from "./components/ops/OpsLoginPage";
import { OpsPage } from "./components/ops/OpsPage";
import { LoginPage } from "./components/auth/LoginPage";
import { RegisterPage } from "./components/auth/RegisterPage";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { clearSession, getSession, SESSION_EVENT } from "./lib/session";
import { clearDriverSession, getDriverSession } from "./lib/driverSession";
import { clearOpsSession, getOpsSession } from "./lib/opsSession";
import { OPS_ROLES } from "./types/ops";

type Role = "guest" | "customer" | "driver" | "ops";

interface MenuItem {
  to: string;
  label: string;
}

// Menu theo từng vai trò — chỉ hiện tác vụ của vai đang đăng nhập
const MENU: Record<Role, MenuItem[]> = {
  guest: [{ to: "/tracking", label: "Tra cứu" }],
  customer: [
    { to: "/new", label: "Tạo đơn" },
    { to: "/orders", label: "Đơn của tôi" },
    { to: "/tracking", label: "Tra cứu" },
  ],
  driver: [{ to: "/driver", label: "Đơn của tôi" }],
  ops: [{ to: "/ops", label: "Vận hành" }],
};

const LOGIN_PATH: Record<Role, string> = {
  guest: "/login",
  customer: "/login",
  driver: "/driver/login",
  ops: "/ops/login",
};

function subscribeSession(cb: () => void) {
  window.addEventListener(SESSION_EVENT, cb);
  window.addEventListener("storage", cb); // đăng nhập/xuất ở tab khác
  return () => {
    window.removeEventListener(SESSION_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// Snapshot phải là giá trị nguyên thủy (string) để useSyncExternalStore so sánh ổn định.
// Gộp token của cả ba phiên để menu đổi ngay khi bất kỳ phiên nào đăng nhập/đăng xuất.
const sessionSnapshot = () =>
  [
    getSession()?.accessToken ?? "",
    getDriverSession()?.accessToken ?? "",
    getOpsSession()?.accessToken ?? "",
  ].join("|");

// Một trình duyệt có thể còn giữ nhiều phiên cùng lúc (khách, tài xế, vận hành).
// Ưu tiên vai khớp với trang đang mở; nếu không khớp thì lấy theo thứ tự khách → tài xế → vận hành.
function resolveRole(pathname: string): { role: Role; name: string; email: string } {
  const customer = getSession();
  const driver = getDriverSession();
  const opsRaw = getOpsSession();
  const ops = opsRaw && OPS_ROLES.includes(opsRaw.user.role) ? opsRaw : null;

  if (pathname.startsWith("/ops") && ops) return { role: "ops", name: ops.user.fullName, email: ops.user.email };
  if (pathname.startsWith("/driver") && driver)
    return { role: "driver", name: driver.user.fullName, email: driver.user.email };
  if (customer) return { role: "customer", name: customer.user.fullName, email: customer.user.email };
  if (driver) return { role: "driver", name: driver.user.fullName, email: driver.user.email };
  if (ops) return { role: "ops", name: ops.user.fullName, email: ops.user.email };
  return { role: "guest", name: "", email: "" };
}

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useSyncExternalStore(subscribeSession, sessionSnapshot);
  const current = resolveRole(pathname);
  const cls = ({ isActive }: { isActive: boolean }) => (isActive ? "active" : "");

  function handleLogout() {
    if (current.role === "customer") clearSession();
    else if (current.role === "driver") clearDriverSession();
    else if (current.role === "ops") clearOpsSession();
    navigate(LOGIN_PATH[current.role], { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          Cloud<span>Ship</span>
        </div>
        <nav className="app-nav">
          {MENU[current.role].map((item) => (
            <NavLink key={item.to} to={item.to} className={cls}>
              {item.label}
            </NavLink>
          ))}
          {current.role === "guest" ? (
            <NavLink to="/login" className={cls}>
              Đăng nhập
            </NavLink>
          ) : (
            <a
              href="#logout"
              onClick={(e) => {
                e.preventDefault();
                handleLogout();
              }}
              title={current.email}
            >
              Đăng xuất ({current.name})
            </a>
          )}
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to="/new" replace />} />
        <Route
          path="/new"
          element={
            <ProtectedRoute>
              <Wizard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/tracking" element={<TrackingPage />} />
        <Route path="/tracking/:code" element={<TrackingPage />} />
        <Route path="/driver/login" element={<DriverLoginPage />} />
        <Route path="/driver" element={<DriverOrdersPage />} />
        <Route path="/ops/login" element={<OpsLoginPage />} />
        <Route path="/ops" element={<OpsPage />} />
      </Routes>
    </div>
  );
}