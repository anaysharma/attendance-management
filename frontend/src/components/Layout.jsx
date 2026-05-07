import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../store/slices/authSlice";
import { LayoutDashboard, Users, LogOut, Sun, Moon } from "lucide-react";
import { useTheme } from "./theme-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const Layout = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-64 p-6 border-r flex flex-col gap-4">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Attendance</h2>
            <Badge variant="outline" className="mt-2 capitalize">
              {user?.role}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </Button>
        </div>

        <nav className="flex flex-col gap-2">
          <Link
            to="/"
            className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors hover:bg-accent hover:text-accent-foreground ${location.pathname === "/" ? "bg-accent text-accent-foreground" : "text-muted-foreground"}`}
          >
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          {(user?.role === "admin" || user?.role === "manager") && (
            <Link
              to="/team"
              className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors hover:bg-accent hover:text-accent-foreground ${location.pathname === "/team" ? "bg-accent text-accent-foreground" : "text-muted-foreground"}`}
            >
              <Users size={20} /> Team Attendance
            </Link>
          )}
          {user?.role === "admin" && (
            <Link
              to="/users"
              className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors hover:bg-accent hover:text-accent-foreground ${location.pathname === "/users" ? "bg-accent text-accent-foreground" : "text-muted-foreground"}`}
            >
              <Users size={20} /> All Users
            </Link>
          )}
        </nav>

        <div className="mt-auto pt-4 border-t">
          <div className="mb-4">
            <small className="text-muted-foreground">Logged in as:</small>
            <div className="font-semibold">{user?.name}</div>
          </div>
          <Button
            onClick={handleLogout}
            variant="destructive"
            className="w-full flex items-center justify-center gap-2"
          >
            <LogOut size={20} /> Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
